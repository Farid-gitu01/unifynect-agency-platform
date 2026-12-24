import { Router } from 'express';
import {
  getClientPortalData,
  portalReplySchema,
  postClientPortalMessage,
} from '../controllers/clientPortal.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Client'));

router.get('/', getClientPortalData);
router.post('/conversations/:id/messages', validate(portalReplySchema), postClientPortalMessage);

export default router;
