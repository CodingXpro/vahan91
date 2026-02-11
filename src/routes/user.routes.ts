import express from 'express';
import { Router } from 'express';
import { isUserExist, onboarding, getMyProfile } from '../services/user.services.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router: Router = express.Router();

router.post('/exist', isUserExist);
router.post('/onboarding', authMiddleware, onboarding);
router.get('/', authMiddleware, getMyProfile);

export default router;
