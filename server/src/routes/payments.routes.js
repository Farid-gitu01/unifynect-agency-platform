import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paymentBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager'));

router.get('/', paymentsController.list);
router.get('/:id', paymentsController.getById);
router.post('/', validate(paymentBodySchema), paymentsController.create);
router.put('/:id', validate(paymentBodySchema), paymentsController.update);
router.delete('/:id', paymentsController.remove);

export default router;
