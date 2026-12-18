import { Router } from 'express'
import { listActivities } from '../controllers/activityController.js'
import { addComment, listComments } from '../controllers/commentController.js'
import {
  createTicket,
  getSimilarTickets,
  getTicketById,
  getTicketRecommendations,
  listTickets,
  updateTicket,
  updateTicketAssignment,
  updateTicketCategory,
  updateTicketPriority,
  updateTicketStatus,
} from '../controllers/ticketController.js'
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js'

const router = Router()

router.use(authenticate)

router.get('/similar', getSimilarTickets)
router.post('/', createTicket)
router.get('/', listTickets)
router.get('/:id', getTicketById)
router.patch('/:id', updateTicket)

router.get(
  '/:id/recommendations',
  authorizeRoles('admin'),
  getTicketRecommendations,
)
router.patch('/:id/assignment', authorizeRoles('admin'), updateTicketAssignment)
router.patch('/:id/priority', authorizeRoles('admin'), updateTicketPriority)
router.patch('/:id/category', authorizeRoles('admin'), updateTicketCategory)
router.patch('/:id/status', updateTicketStatus)

router.post('/:id/comments', addComment)
router.get('/:id/comments', listComments)
router.get('/:id/activities', listActivities)

export default router
