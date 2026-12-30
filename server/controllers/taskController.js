import { z } from 'zod'
import Task from '../models/Task.js'
import Board from '../models/Board.js'
import Workspace from '../models/Workspace.js'
import Comment from '../models/Comment.js'
import { isMember } from '../utils/access.js'
import { logActivity } from '../utils/logActivity.js'

const createSchema = z.object({
  board: z.string(),
  column: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignees: z.array(z.string()).optional(),
  labels: z.array(z.string()).optional(),
  dueDate: z.string().optional(),
})
const updateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignees: z.array(z.string()).optional(),
  labels: z.array(z.string()).optional(),
  dueDate: z.string().nullable().optional(),
  checklist: z.array(z.object({ text: z.string(), done: z.boolean().optional() })).optional(),
})
const moveSchema = z.object({ column: z.string(), position: z.number() })

export const createTask = async (req, res) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const board = await Board.findById(parsed.data.board)
  if (!board) return res.status(404).json({ message: 'Board not found' })
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  const count = await Task.countDocuments({ board: board._id, column: parsed.data.column })
  const task = await Task.create({ ...parsed.data, position: count, createdBy: req.user._id })
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Created task "${task.title}"`, targetType: 'task', targetId: task._id })
  res.status(201).json({ task })
}

export const updateTask = async (req, res) => {
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const task = await Task.findById(req.params.id)
  if (!task) return res.status(404).json({ message: 'Task not found' })
  const board = await Board.findById(task.board)
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  Object.assign(task, parsed.data)
  await task.save()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Updated task "${task.title}"`, targetType: 'task', targetId: task._id })
  res.json({ task })
}

export const moveTask = async (req, res) => {
  const parsed = moveSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const task = await Task.findById(req.params.id)
  if (!task) return res.status(404).json({ message: 'Task not found' })
  const board = await Board.findById(task.board)
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  task.column = parsed.data.column
  task.position = parsed.data.position
  await task.save()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Moved task "${task.title}"`, targetType: 'task', targetId: task._id })
  res.json({ task })
}

export const deleteTask = async (req, res) => {
  const task = await Task.findById(req.params.id)
  if (!task) return res.status(404).json({ message: 'Task not found' })
  const board = await Board.findById(task.board)
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  await Comment.deleteMany({ task: task._id })
  await task.deleteOne()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Deleted task "${task.title}"`, targetType: 'task', targetId: task._id })
  res.json({ message: 'Task deleted' })
}

export const listTasks = async (req, res) => {
  const { board, assignee, priority, q } = req.query
  if (!board) return res.status(400).json({ message: 'board query param required' })
  const boardDoc = await Board.findById(board)
  if (!boardDoc) return res.status(404).json({ message: 'Board not found' })
  const workspace = await Workspace.findById(boardDoc.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })

  const page = Math.max(1, parseInt(req.query.page) || 1)
  const limit = Math.min(100, parseInt(req.query.limit) || 20)
  const filter = { board }
  if (assignee) filter.assignees = assignee
  if (priority) filter.priority = priority
  if (q) filter.title = { $regex: q, $options: 'i' }

  const total = await Task.countDocuments(filter)
  const tasks = await Task.find(filter).sort({ position: 1 }).skip((page - 1) * limit).limit(limit)
  res.json({ tasks, page, limit, total, pages: Math.ceil(total / limit) })
}