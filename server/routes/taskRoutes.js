import { Router } from 'express'
import { createTask, updateTask, moveTask, deleteTask, listTasks } from '../controllers/taskController.js'
import { addComment, listComments } from '../controllers/commentController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()
router.use(protect)

router.get('/', listTasks)
router.post('/', createTask)
router.put('/:id', updateTask)
router.put('/:id/move', moveTask)
router.delete('/:id', deleteTask)
router.post('/:id/comments', addComment)
router.get('/:id/comments', listComments)

export default router