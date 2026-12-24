import { Router } from 'express';
import { invoicesController } from '../controllers/invoices.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { invoiceBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager'));

router.get('/', invoicesController.list);
router.get('/:id', invoicesController.getById);
router.post('/', validate(invoiceBodySchema), invoicesController.create);
router.put('/:id', validate(invoiceBodySchema), invoicesController.update);
router.delete('/:id', invoicesController.remove);

export default router;
