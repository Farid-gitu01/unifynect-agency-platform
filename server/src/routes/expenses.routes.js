import { Router } from 'express';
import { expensesController } from '../controllers/expenses.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { expenseBodySchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('Admin'));

router.get('/', expensesController.list);
router.get('/:id', expensesController.getById);
router.post('/', validate(expenseBodySchema), expensesController.create);
router.put('/:id', validate(expenseBodySchema), expensesController.update);
router.delete('/:id', expensesController.remove);

export default router;
