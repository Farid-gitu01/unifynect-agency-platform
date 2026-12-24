import { Router } from 'express';
import { portfolioController } from '../controllers/portfolio.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { portfolioBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', portfolioController.list);
router.get('/:id', portfolioController.getById);
router.post('/', authorize('Admin', 'Manager'), validate(portfolioBodySchema), portfolioController.create);
router.put('/:id', authorize('Admin', 'Manager'), validate(portfolioBodySchema), portfolioController.update);
router.delete('/:id', authorize('Admin', 'Manager'), portfolioController.remove);

export default router;
