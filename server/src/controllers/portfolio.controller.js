import { Portfolio } from '../models/Portfolio.model.js';
import { createCrudController } from './crudFactory.js';

function syncPortfolioVisibility(payload, _req, existing) {
  const next = { ...payload };

  // Normalize empty thumbnail string to null
  if (next.coverImageUrl === '') {
    next.coverImageUrl = null;
  }

  // Keep status, published boolean, and publishedAt timestamp strictly synchronized
  if (next.status !== undefined) {
    if (next.status === 'Published') {
      next.published = true;
      next.publishedAt = existing?.published && existing?.publishedAt ? existing.publishedAt : new Date();
    } else {
      next.published = false;
      next.publishedAt = null;
    }
  } else if (next.published !== undefined) {
    if (next.published) {
      next.status = 'Published';
      next.publishedAt = existing?.published && existing?.publishedAt ? existing.publishedAt : new Date();
    } else {
      next.status = existing?.status === 'Archived' ? 'Archived' : 'Draft';
      next.publishedAt = null;
    }
  } else if (!existing) {
    // New items always start as Draft unless explicitly published
    next.status = 'Draft';
    next.published = false;
    next.publishedAt = null;
  }

  if (next.isDemoShowcase === undefined) {
    next.isDemoShowcase = existing ? Boolean(existing.isDemoShowcase) : false;
  }

  return next;
}

export const portfolioController = createCrudController({
  Model: Portfolio,
  codePrefix: 'PRT',
  codeStart: 1301,
  entityName: 'Portfolio Showcase',
  searchFields: ['code', 'title', 'description'],
  filterFields: ['category', 'published', 'featured', 'status'],
  allowedSortFields: ['completionDate', 'publishedAt', 'createdAt', 'code'],
  beforeSave: syncPortfolioVisibility,
});
