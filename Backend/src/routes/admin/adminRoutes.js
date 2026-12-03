import express from 'express'
import { createAdmin, loginAdmin, logoutAdmin } from '../../controllers/admin/adminController.js'
import { loginRateLimiter } from '../../middlewares/Limiters/rateLimitersMiddleware.js'
import checkForAuth from '../../middlewares/Authentication/checkForAuth.js'
import checkForAdmin from '../../middlewares/Authentication/checkForAdmin.js'
import {
  getEventCategoriesForAdmin,
  createEventCategory,
  updateEventCategory,
  toggleEventCategory,
  deleteEventCategory,
} from '../../controllers/components/componentsController.js'

const adminRouter = express.Router()

adminRouter.post('/admin-login', loginRateLimiter, loginAdmin)
adminRouter.post('/logout', checkForAuth, logoutAdmin)
adminRouter.post('/create-admin', checkForAuth, checkForAdmin, createAdmin)

// Event categories admin routes
adminRouter.get('/event-categories', checkForAuth, checkForAdmin, getEventCategoriesForAdmin)
adminRouter.post('/event-categories', checkForAuth, checkForAdmin, createEventCategory)
adminRouter.put('/event-categories/:id', checkForAuth, checkForAdmin, updateEventCategory)
adminRouter.patch('/event-categories/:id/toggle', checkForAuth, checkForAdmin, toggleEventCategory)
adminRouter.delete('/event-categories/:id', checkForAuth, checkForAdmin, deleteEventCategory)

// Settings routes (policies, activity logs)

export default adminRouter