import { Router } from 'express'
import {
  createDeveloper,
  getUserById,
  listUsers,
  updateUser,
} from '../controllers/userController.js'
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js'

const router = Router()

router.use(authenticate, authorizeRoles('admin'))

router.get('/', listUsers)
router.get('/:id', getUserById)
router.post('/', createDeveloper)
router.patch('/:id', updateUser)

export default router
