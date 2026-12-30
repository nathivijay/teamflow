import { z } from 'zod'
import Board from '../models/Board.js'
import Workspace from '../models/Workspace.js'
import Task from '../models/Task.js'
import { isMember } from '../utils/access.js'
import { logActivity } from '../utils/logActivity.js'

const createSchema = z.object({
  workspace: z.string(),
  title: z.string().min(1),
  columns: z.array(z.object({ title: z.string().min(1), order: z.number().optional() })).optional(),
})
const renameSchema = z.object({ title: z.string().min(1) })

export const createBoard = async (req, res) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const workspace = await Workspace.findById(parsed.data.workspace)
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' })
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  const columns = parsed.data.columns?.map((c, i) => ({ title: c.title, order: c.order ?? i })) || [
    { title: 'To Do', order: 0 },
    { title: 'In Progress', order: 1 },
    { title: 'Done', order: 2 },
  ]
  const board = await Board.create({ workspace: workspace._id, title: parsed.data.title, columns, createdBy: req.user._id })
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Created board "${board.title}"`, targetType: 'board', targetId: board._id })
  res.status(201).json({ board })
}

export const getBoard = async (req, res) => {
  const board = await Board.findById(req.params.id)
  if (!board) return res.status(404).json({ message: 'Board not found' })
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  const tasks = await Task.find({ board: board._id }).sort({ position: 1 })
  res.json({ board, tasks })
}

export const renameBoard = async (req, res) => {
  const parsed = renameSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const board = await Board.findById(req.params.id)
  if (!board) return res.status(404).json({ message: 'Board not found' })
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  board.title = parsed.data.title
  await board.save()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Renamed board to "${board.title}"`, targetType: 'board', targetId: board._id })
  res.json({ board })
}

export const deleteBoard = async (req, res) => {
  const board = await Board.findById(req.params.id)
  if (!board) return res.status(404).json({ message: 'Board not found' })
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  await Task.deleteMany({ board: board._id })
  await board.deleteOne()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Deleted board "${board.title}"`, targetType: 'board', targetId: board._id })
  res.json({ message: 'Board deleted' })
}