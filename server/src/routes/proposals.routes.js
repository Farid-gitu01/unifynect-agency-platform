import { Router } from 'express';
import { proposalsController } from '../controllers/proposals.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { proposalBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager'));

router.get('/', proposalsController.list);
router.get('/:id', proposalsController.getById);
router.post('/', validate(proposalBodySchema), proposalsController.create);
router.put('/:id', validate(proposalBodySchema), proposalsController.update);
router.delete('/:id', proposalsController.remove);

export default router;
