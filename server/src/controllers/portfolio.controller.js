import { Portfolio } from '../models/Portfolio.model.js';
import { createCrudController } from './crudFactory.js';

export const portfolioController = createCrudController({
  Model: Portfolio,
  codePrefix: 'PRT',
  codeStart: 1301,
  entityName: 'Portfolio Showcase',
  searchFields: ['code', 'title', 'description'],
  filterFields: ['category', 'published', 'featured'],
  allowedSortFields: ['completionDate', 'createdAt', 'code'],
});
