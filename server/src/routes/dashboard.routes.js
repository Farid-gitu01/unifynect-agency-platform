import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'), getDashboardSummary);

export default router;
