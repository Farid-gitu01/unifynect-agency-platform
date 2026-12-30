import { Portfolio } from '../models/Portfolio.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_CATEGORIES = new Set([
  'Business Website',
  'E-Commerce Website',
  'Portfolio Website',
  'Agency Website',
]);

function sanitizeHttpUrl(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function sanitizeGithubUrl(value) {
  const safe = sanitizeHttpUrl(value);
  if (!safe) return '';
  try {
    const host = new URL(safe).hostname.toLowerCase();
    return host === 'github.com' || host === 'www.github.com' ? safe : '';
  } catch {
    return '';
  }
}

/**
 * Anonymous read-only endpoint returning only approved, published, non-archived projects.
 * Never exposes MongoDB IDs, draft/archived records, or administrative fields.
 */
export const listPublicPortfolio = asyncHandler(async (req, res) => {
  const filter = {
    published: true,
    $or: [{ status: 'Published' }, { status: { $exists: false } }],
  };

  if (req.query.category && typeof req.query.category === 'string') {
    const cat = req.query.category.trim();
    if (ALLOWED_CATEGORIES.has(cat)) {
      filter.category = cat;
    }
  }

  const parsedLimit = Number.parseInt(String(req.query.limit || '24'), 10);
  const limit = Number.isNaN(parsedLimit) ? 24 : Math.min(50, Math.max(1, parsedLimit));

  const docs = await Portfolio.find(filter)
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(limit)
    .select(
      'code title category description coverTheme coverImageUrl techStack completionDate projectUrl githubUrl featured isDemoShowcase publishedAt createdAt -_id'
    )
    .lean();

  const items = docs.map((doc) => ({
    slug: doc.code,
    title: doc.title,
    category: doc.category,
    description: doc.description,
    coverTheme: doc.coverTheme || 'lime',
    coverImageUrl: sanitizeHttpUrl(doc.coverImageUrl) || null,
    techStack: Array.isArray(doc.techStack) ? doc.techStack.slice(0, 12) : [],
    completionDate: doc.completionDate || '',
    projectUrl: sanitizeHttpUrl(doc.projectUrl),
    githubUrl: sanitizeGithubUrl(doc.githubUrl),
    featured: Boolean(doc.featured),
    isDemoShowcase: Boolean(doc.isDemoShowcase),
    publishedAt: doc.publishedAt
      ? new Date(doc.publishedAt).toISOString()
      : doc.createdAt
        ? new Date(doc.createdAt).toISOString()
        : null,
  }));

  // Immediate ETag revalidation so Admin publish/unpublish/edit/delete reflects right away
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');

  return res.status(200).json({
    success: true,
    data: items,
  });
});
