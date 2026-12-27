import { z } from 'zod';
import { Lead } from '../models/Lead.model.js';
import { generateNextCode } from '../models/helpers.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const DUPLICATE_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_COMPANY_NAME = 'Individual / Not Provided';

export const publicLeadSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Valid email is required.')
    .max(180, 'Email must be 180 characters or fewer.'),
  companyName: z
    .string()
    .trim()
    .max(160, 'Company name must be 160 characters or fewer.')
    .optional()
    .default(''),
  serviceInterest: z.enum(['Website Design & Development', 'Website Redesign']),
  projectScope: z
    .string()
    .trim()
    .min(1, 'Project scope is required.')
    .max(2000, 'Project scope must be 2000 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number must be 30 characters or fewer.')
    .optional()
    .default(''),
  // Honeypot field — legitimate visitors leave this empty
  website: z.string().trim().max(500).optional().default(''),
});

export const createPublicLead = asyncHandler(async (req, res) => {
  const { fullName, email, companyName, serviceInterest, projectScope, phone, website } = req.body;

  // Silently discard bot submissions that fill the hidden honeypot field
  if (website) {
    return res.status(202).json({
      success: true,
      data: { received: true },
    });
  }

  const windowStart = new Date(Date.now() - DUPLICATE_WINDOW_MS);
  const existingDuplicate = await Lead.exists({
    email,
    serviceInterest,
    source: 'Website Inquiry',
    createdAt: { $gte: windowStart },
  });

  if (existingDuplicate) {
    throw new AppError(
      'An inquiry for this service was already submitted recently. Please wait 15 minutes before trying again.',
      409,
      'DUPLICATE_INQUIRY'
    );
  }

  // Retry if concurrent requests compute the same LD-XXX sequence code (unique index guards storage)
  const maxCodeRetries = 3;
  for (let attempt = 1; attempt <= maxCodeRetries; attempt += 1) {
    const code = await generateNextCode(Lead, 'LD', 201);
    try {
      await Lead.create({
        code,
        fullName,
        companyName: companyName || DEFAULT_COMPANY_NAME,
        email,
        phone: phone || '',
        location: '',
        serviceInterest,
        source: 'Website Inquiry',
        priority: 'Medium',
        status: 'New',
        estimatedBudget: 0,
        followUpDate: '',
        notes: projectScope,
        convertedClientId: null,
        createdBy: null,
      });
      break;
    } catch (err) {
      const isCodeCollision =
        err?.code === 11000 &&
        (err?.keyPattern?.code || err?.keyValue?.code || String(err?.message || '').includes('code'));
      if (isCodeCollision && attempt < maxCodeRetries) {
        continue;
      }
      throw err;
    }
  }

  return res.status(201).json({
    success: true,
    data: { received: true },
  });
});
