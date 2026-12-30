import { z } from 'zod'
import Comment from '../models/Comment.js'
import Task from '../models/Task.js'
import Board from '../models/Board.js'
import Workspace from '../models/Workspace.js'
import { isMember } from '../utils/access.js'
import { logActivity } from '../utils/logActivity.js'

const commentSchema = z.object({ text: z.string().min(1) })

export const addComment = async (req, res) => {
  const parsed = commentSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const task = await Task.findById(req.params.id)
  if (!task) return res.status(404).json({ message: 'Task not found' })
  const board = await Board.findById(task.board)
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  const comment = await Comment.create({ task: task._id, author: req.user._id, text: parsed.data.text })
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Commented on "${task.title}"`, targetType: 'comment', targetId: comment._id })
  res.status(201).json({ comment })
}

export const listComments = async (req, res) => {
  const task = await Task.findById(req.params.id)
  if (!task) return res.status(404).json({ message: 'Task not found' })
  const board = await Board.findById(task.board)
  const workspace = await Workspace.findById(board.workspace)
  if (!isMember(workspace, req.user._id)) return res.status(403).json({ message: 'Not a workspace member' })
  const comments = await Comment.find({ task: task._id }).populate('author', 'name email avatar').sort({ createdAt: 1 })
  res.json({ comments })
}