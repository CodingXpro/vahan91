import express from 'express';
import { Router } from 'express';
import { signUp, signIn, sendEmailOtp, verifyEmailOtp, sendPhoneNumberOtp, verifyPhoneNumberOtp } from '../services/auth.services.js';
import { optionalAuthMiddleware } from '../middleware/auth.middleware.js';

const router: Router = express.Router();

router.post('/signup', signUp);
router.post('/signin', signIn);
router.post('/email/otp', sendEmailOtp);
router.post('/email/verify', optionalAuthMiddleware, verifyEmailOtp);
router.post('/phone/otp', sendPhoneNumberOtp);
router.post('/phone/verify', optionalAuthMiddleware, verifyPhoneNumberOtp);
export default router;