
import express from 'express';
import { Router } from 'express';
import { createRecord, getRecords, getSoldRecords, recordSold, updateRecord } from '../services/record.services.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const router: Router = express.Router();

router.get('/', authMiddleware, getRecords);
router.get('/sold', authMiddleware, getSoldRecords);
router.post('/create', authMiddleware, createRecord);
router.patch('/:recordId', authMiddleware, updateRecord);
router.patch('/:recordId/sold', authMiddleware, recordSold);

export default router;