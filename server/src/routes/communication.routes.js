import { Router } from 'express';
import {
  communicationController,
  createConversationSchema,
  sendMessageSchema,
} from '../controllers/communication.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', communicationController.list);
router.post('/', validate(createConversationSchema), communicationController.createConversation);
router.post('/:id/messages', validate(sendMessageSchema), communicationController.sendMessage);
router.patch('/:id/read', communicationController.markRead);

export default router;
