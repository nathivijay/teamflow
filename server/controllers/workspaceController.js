import { z } from 'zod'
import Workspace from '../models/Workspace.js'
import User from '../models/User.js'
import { logActivity } from '../utils/logActivity.js'

const createSchema = z.object({ name: z.string().min(2) })
const inviteSchema = z.object({ email: z.email() })

export const createWorkspace = async (req, res) => {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const workspace = await Workspace.create({
    name: parsed.data.name,
    owner: req.user._id,
    members: [{ user: req.user._id, role: 'admin' }],
  })
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Created workspace "${workspace.name}"`, targetType: 'member', targetId: workspace._id })
  res.status(201).json({ workspace })
}

export const listMyWorkspaces = async (req, res) => {
  const workspaces = await Workspace.find({
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  }).sort({ createdAt: -1 })
  res.json({ workspaces })
}

export const inviteMember = async (req, res) => {
  const parsed = inviteSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const workspace = await Workspace.findById(req.params.id)
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' })
  const isAdmin = workspace.owner.equals(req.user._id) ||
    workspace.members.some((m) => m.user.equals(req.user._id) && m.role === 'admin')
  if (!isAdmin) return res.status(403).json({ message: 'Only admins can invite' })
  const user = await User.findOne({ email: parsed.data.email })
  if (!user) return res.status(404).json({ message: 'No user with that email' })
  if (workspace.members.some((m) => m.user.equals(user._id))) {
    return res.status(409).json({ message: 'Already a member' })
  }
  workspace.members.push({ user: user._id, role: 'member' })
  await workspace.save()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: `Invited ${user.email}`, targetType: 'member', targetId: user._id })
  res.json({ workspace })
}

export const removeMember = async (req, res) => {
  const workspace = await Workspace.findById(req.params.id)
  if (!workspace) return res.status(404).json({ message: 'Workspace not found' })
  const isAdmin = workspace.owner.equals(req.user._id) ||
    workspace.members.some((m) => m.user.equals(req.user._id) && m.role === 'admin')
  if (!isAdmin) return res.status(403).json({ message: 'Only admins can remove members' })
  if (workspace.owner.equals(req.params.userId)) {
    return res.status(400).json({ message: 'Cannot remove the owner' })
  }
  workspace.members = workspace.members.filter((m) => !m.user.equals(req.params.userId))
  await workspace.save()
  await logActivity({ workspace: workspace._id, actor: req.user._id, action: 'Removed a member', targetType: 'member', targetId: req.params.userId })
  res.json({ workspace })
}