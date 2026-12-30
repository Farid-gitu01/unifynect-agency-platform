import { Router } from 'express';
import { createPublicLead, publicLeadSchema } from '../controllers/publicLeads.controller.js';
import { listPublicPortfolio } from '../controllers/publicPortfolio.controller.js';
import { publicLeadRateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/leads', publicLeadRateLimiter, validate(publicLeadSchema), createPublicLead);
router.get('/portfolio', listPublicPortfolio);

export default router;
