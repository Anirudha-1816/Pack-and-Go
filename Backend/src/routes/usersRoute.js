import express from 'express';
import checkForAuth from '../middlewares/Authentication/checkForAuth.js';
import { requireVerifiedEmail } from '../middlewares/verifications/requireVerifiedEmail.js';
import { createUser, getCurrentUser, loginUser, logoutUser, getAuthSessions, revokeOtherSession, updatePassword, getThemePreference, updateThemePreference, updateCurrentUserProfileImage } from '../controllers/users/userController.js';
import  { loginRateLimiter, otpRateLimiter } from '../middlewares/Limiters/rateLimitersMiddleware.js';
import { checkHeaders } from '../controllers/check.js';
import { uploadProfileImage } from '../middlewares/Uploads/operatorUploadMiddleware.js';
import statusCode from '../utils/statusCodes.js';

import { validateRequest } from '../middlewares/validations/validateRequest.js';
import { userRegisterSchema } from '../validations/users/user.validation.js';

const userRouter = express.Router()

const requireUserOrAdmin = (req, res, next) => {
  if (req.user?.role === 'user' || req.user?.role === 'admin') {
    return next();
  }

  const error = new Error('User or admin access required.');
  error.status = statusCode.FORBIDDEN;
  return next(error);
};


userRouter.get('/check',checkHeaders)
userRouter.post(
  '/create',
  otpRateLimiter,
  validateRequest(userRegisterSchema),
  requireVerifiedEmail,
  createUser
);
userRouter.post('/login',loginRateLimiter,loginUser)
userRouter.post('/logout',checkForAuth,logoutUser)
userRouter.get('/sessions',checkForAuth,requireUserOrAdmin,getAuthSessions)
userRouter.delete('/sessions/:sessionRecordId',checkForAuth,requireUserOrAdmin,revokeOtherSession)
userRouter.get('/get-current-user',checkForAuth,getCurrentUser)
userRouter.put('/profile-image',checkForAuth,requireUserOrAdmin,uploadProfileImage,updateCurrentUserProfileImage)
userRouter.put('/update-password',checkForAuth,updatePassword)
userRouter.get('/theme-preference', checkForAuth, getThemePreference)
userRouter.put('/theme-preference', checkForAuth, updateThemePreference)

export default userRouter