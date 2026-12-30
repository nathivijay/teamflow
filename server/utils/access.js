import Board from '../models/Board.js'
import Task from '../models/Task.js'

export const isMember = (workspace, userId) =>
  !!workspace &&
  (workspace.owner.equals(userId) ||
    workspace.members.some((m) => m.user.equals(userId)))

export const getWorkspaceForBoard = async (board) => {
  const BoardDoc = await Board.findById(board)
  if (!BoardDoc) return null
  return BoardDoc.workspace
}

export const getWorkspaceForTask = async (task) => {
  const BoardDoc = await Board.findById(task.board)
  if (!BoardDoc) return null
  return BoardDoc.workspace
}