import { Expense } from '../models/Expense.model.js';
import { createCrudController } from './crudFactory.js';

export const expensesController = createCrudController({
  Model: Expense,
  codePrefix: 'EXP',
  codeStart: 1201,
  entityName: 'Expense',
  searchFields: ['code', 'title', 'description'],
  filterFields: ['category', 'status', 'projectId'],
  allowedSortFields: ['date', 'amount', 'createdAt', 'code'],
  defaultSort: '-date',
});
