import { getHealthStatus, getReadinessStatus } from '../services/health.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHealth = asyncHandler(async (_req, res) => {
  const data = getHealthStatus();
  res.status(200).json({
    success: true,
    data,
  });
});

export const getReadiness = asyncHandler(async (_req, res) => {
  const data = getReadinessStatus();
  res.status(200).json({
    success: true,
    data,
  });
});
