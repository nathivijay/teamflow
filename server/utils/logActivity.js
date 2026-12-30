import Activity from '../models/Activity.js'

export const logActivity = async ({ workspace, actor, action, targetType, targetId }) => {
  try {
    await Activity.create({ workspace, actor, action, targetType, targetId })
  } catch (err) {
    console.error('Activity log failed:', err.message)
  }
}