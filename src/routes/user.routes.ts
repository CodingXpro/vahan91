import express from 'express';
import { Router } from 'express';
import { isUserExist, onboarding, getMyProfile } from '../services/user.services';
import { authMiddleware } from '../middleware/auth.middleware';

const router: Router = express.Router();

router.post('/exist', isUserExist);
router.post('/onboarding', authMiddleware, onboarding);
router.get('/', authMiddleware, getMyProfile);

export default router;
