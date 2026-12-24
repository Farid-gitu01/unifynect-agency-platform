import { Router } from 'express';
import { activityBodySchema, projectsController } from '../controllers/projects.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { projectBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', projectsController.list);
router.get('/:id', projectsController.getById);
router.post('/', authorize('Admin', 'Manager'), validate(projectBodySchema), projectsController.create);
router.put('/:id', authorize('Admin', 'Manager'), validate(projectBodySchema), projectsController.update);
router.post('/:id/activity', validate(activityBodySchema), projectsController.addActivity);
router.delete('/:id', authorize('Admin', 'Manager'), projectsController.remove);

export default router;
