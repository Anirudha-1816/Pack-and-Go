import express from 'express'
import {
  createOperators,
  getAllOperatorsReq,
  getCurrentOperator,
  getOperatorBookings,
  getOperatorTrips,
  loginOperators,
  logoutOperator,
  updateOperatorRequestStatus,
  getOperatorThemePreference,
  updateOperatorThemePreference,
  updateOperatorProfileImage,
} from '../controllers/operators/operatorsControllers.js'
import { uploadOperatorImage } from '../middlewares/Uploads/operatorUploadMiddleware.js'
import checkForAuth from '../middlewares/Authentication/checkForAuth.js'
import checkForAdmin from '../middlewares/Authentication/checkForAdmin.js'
import checkForOperator from '../middlewares/Authentication/checkForOperator.js'
import { getEventCategoriesForOperator } from '../controllers/components/componentsController.js'

const operatorsRouter = express.Router()

operatorsRouter.post('/register', uploadOperatorImage, createOperators)
operatorsRouter.post('/login', loginOperators)
operatorsRouter.post('/logout', checkForAuth, checkForOperator, logoutOperator)
operatorsRouter.get('/me', checkForAuth, checkForOperator, getCurrentOperator)
operatorsRouter.put('/profile-image', checkForAuth, checkForOperator, uploadOperatorImage, updateOperatorProfileImage)
operatorsRouter.get('/trips', checkForAuth, checkForOperator, getOperatorTrips)
operatorsRouter.get('/bookings', checkForAuth, checkForOperator, getOperatorBookings)
operatorsRouter.get('/all', checkForAuth, checkForAdmin, getAllOperatorsReq)
operatorsRouter.patch(
  '/status/:id',
  checkForAuth,
  checkForAdmin,
  updateOperatorRequestStatus
)
operatorsRouter.get('/theme-preference', checkForAuth, checkForOperator, getOperatorThemePreference)
operatorsRouter.put('/theme-preference', checkForAuth, checkForOperator, updateOperatorThemePreference)
operatorsRouter.get('/event-categories', checkForAuth, checkForOperator, getEventCategoriesForOperator)

export default operatorsRouter