import { Router } from 'express';
import { clientsController } from '../controllers/clients.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { clientBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', authorize('Admin', 'Manager', 'Developer', 'Staff'), clientsController.list);
router.get('/:id', authorize('Admin', 'Manager', 'Developer', 'Staff'), clientsController.getById);
router.post('/', authorize('Admin', 'Manager'), validate(clientBodySchema), clientsController.create);
router.put('/:id', authorize('Admin', 'Manager'), validate(clientBodySchema), clientsController.update);
router.delete('/:id', authorize('Admin', 'Manager'), clientsController.remove);

export default router;
