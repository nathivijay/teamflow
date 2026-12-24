import mongoose from 'mongoose'

const activitySchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    targetType: { type: String, enum: ['board', 'task', 'comment', 'member'] },
    targetId: mongoose.Schema.Types.ObjectId,
  },
  { timestamps: true }
)

export default mongoose.model('Activity', activitySchema)