import { Router } from 'express';
import { tasksController } from '../controllers/tasks.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { taskBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', tasksController.list);
router.get('/:id', tasksController.getById);
router.post('/', validate(taskBodySchema), tasksController.create);
router.put('/:id', validate(taskBodySchema), tasksController.update);
router.delete('/:id', authorize('Admin', 'Manager'), tasksController.remove);

export default router;
