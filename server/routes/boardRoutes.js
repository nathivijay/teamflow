import { Router } from 'express'
import { createBoard, getBoard, renameBoard, deleteBoard } from '../controllers/boardController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()
router.use(protect)

router.post('/', createBoard)
router.get('/:id', getBoard)
router.put('/:id', renameBoard)
router.delete('/:id', deleteBoard)

export default router