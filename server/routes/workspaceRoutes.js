import { Router } from 'express'
import { createWorkspace, listMyWorkspaces, inviteMember, removeMember } from '../controllers/workspaceController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()
router.use(protect)

router.post('/', createWorkspace)
router.get('/', listMyWorkspaces)
router.post('/:id/invite', inviteMember)
router.delete('/:id/members/:userId', removeMember)

export default router