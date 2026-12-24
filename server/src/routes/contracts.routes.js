import { Router } from 'express';
import { contractsController } from '../controllers/contracts.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { contractBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager'));

router.get('/', contractsController.list);
router.get('/:id', contractsController.getById);
router.post('/', validate(contractBodySchema), contractsController.create);
router.put('/:id', validate(contractBodySchema), contractsController.update);
router.delete('/:id', contractsController.remove);

export default router;
