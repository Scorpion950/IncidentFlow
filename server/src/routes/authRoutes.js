import { Router } from 'express'
import {
  getCurrentUser,
  login,
  logout,
  register,
  updateCurrentUser,
} from '../controllers/authController.js'
import { authenticate } from '../middleware/authMiddleware.js'
import { authRateLimiter, loginRateLimiter } from '../middleware/rateLimiter.js'

const router = Router()

router.post('/register', authRateLimiter, register)
router.post('/login', loginRateLimiter, login)
router.get('/me', authenticate, getCurrentUser)
router.patch('/me', authenticate, updateCurrentUser)
router.post('/logout', logout)

export default router
