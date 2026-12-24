import { Router } from 'express';
import { leadsController } from '../controllers/leads.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { leadBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager'));

router.get('/', leadsController.list);
router.get('/:id', leadsController.getById);
router.post('/', validate(leadBodySchema), leadsController.create);
router.put('/:id', validate(leadBodySchema), leadsController.update);
router.post('/:id/convert', leadsController.convertToClient);
router.delete('/:id', leadsController.remove);

export default router;
