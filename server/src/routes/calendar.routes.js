import { Router } from 'express';
import { calendarController } from '../controllers/calendar.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { calendarBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', calendarController.list);
router.get('/:id', calendarController.getById);
router.post('/', validate(calendarBodySchema), calendarController.create);
router.put('/:id', validate(calendarBodySchema), calendarController.update);
router.delete('/:id', authorize('Admin', 'Manager'), calendarController.remove);

export default router;
