import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Organization } from '../models/Organization.model.js';
import { User, USER_ROLES } from '../models/User.model.js';
import { Notification } from '../models/Notification.model.js';
import { JobRun } from '../models/JobRun.model.js';
import { getSchedulerStatus, runAllScheduledJobs } from '../jobs/scheduler.js';
import { generateNextCode } from '../models/helpers.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const organizationSchema = z.object({
  agencyName: z.string().trim().min(1),
  tagline: z.string().optional().default(''),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().optional().default(''),
  address: z.string().optional().default(''),
  gstin: z.string().optional().default(''),
  currency: z.string().optional().default('INR (₹)'),
  timezone: z.string().optional().default('Asia/Kolkata (IST, UTC+05:30)'),
  defaultTaxRate: z.coerce.number().min(0).max(28).default(18),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  role: z.enum(USER_ROLES).default('Staff'),
  designation: z.string().optional().default(''),
  clientId: z.string().nullable().optional().default(null),
  status: z.enum(['Active', 'Inactive']).default('Active'),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  password: z.string().min(8).optional(),
  role: z.enum(USER_ROLES).optional(),
  designation: z.string().optional(),
  clientId: z.string().nullable().optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  designation: z.string().optional().default(''),
});

function buildInitials(name) {
  return (
    String(name || 'UN')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'UN'
  );
}

export const settingsController = {
  getSettings: asyncHandler(async (_req, res) => {
    let org = await Organization.findOne({ key: 'default' });
    if (!org) {
      org = await Organization.create({ key: 'default' });
    }
    res.status(200).json({ success: true, data: org.toJSON() });
  }),

  updateSettings: asyncHandler(async (req, res) => {
    const org = await Organization.findOneAndUpdate(
      { key: 'default' },
      { ...req.body, key: 'default' },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    res.status(200).json({ success: true, data: org.toJSON() });
  }),

  updateOwnProfile: asyncHandler(async (req, res) => {
    req.user.name = req.body.name;
    req.user.designation = req.body.designation;
    req.user.avatarInitials = buildInitials(req.body.name);
    await req.user.save();
    res.status(200).json({ success: true, data: req.user.toJSON() });
  }),

  listTeamDirectory: asyncHandler(async (_req, res) => {
    const staff = await User.find({ role: { $ne: 'Client' }, status: 'Active' })
      .select('code name email role designation avatarInitials')
      .sort('name');
    res.status(200).json({ success: true, data: staff.map((u) => u.toJSON()) });
  }),

  listUsers: asyncHandler(async (_req, res) => {
    const users = await User.find().sort('-createdAt');
    res.status(200).json({ success: true, data: users.map((u) => u.toJSON()) });
  }),

  createUser: asyncHandler(async (req, res) => {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const code = await generateNextCode(User, 'USR', 1);
    const user = await User.create({
      code,
      name: req.body.name,
      email: req.body.email.toLowerCase(),
      passwordHash,
      role: req.body.role,
      designation: req.body.designation,
      clientId: req.body.role === 'Client' ? req.body.clientId || null : null,
      status: req.body.status,
      avatarInitials: buildInitials(req.body.name),
    });
    res.status(201).json({ success: true, data: user.toJSON() });
  }),

  updateUser: asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

    if (req.body.name) {
      user.name = req.body.name;
      user.avatarInitials = buildInitials(req.body.name);
    }
    if (req.body.email) user.email = req.body.email.toLowerCase();
    if (req.body.role) user.role = req.body.role;
    if (req.body.designation !== undefined) user.designation = req.body.designation;
    if (req.body.status) user.status = req.body.status;
    if (req.body.clientId !== undefined) {
      user.clientId = user.role === 'Client' ? req.body.clientId : null;
    }
    if (req.body.password) {
      user.passwordHash = await bcrypt.hash(req.body.password, 12);
    }

    await user.save();
    res.status(200).json({ success: true, data: user.toJSON() });
  }),

  deleteUser: asyncHandler(async (req, res) => {
    if (req.params.id === req.user._id.toString()) {
      throw new AppError('You cannot delete your own active Admin account.', 400, 'CANNOT_DELETE_SELF');
    }
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');
    await user.deleteOne();
    res.status(200).json({ success: true, data: { deletedId: req.params.id } });
  }),

  listNotifications: asyncHandler(async (req, res) => {
    const list = await Notification.find({
      $or: [{ userId: req.user._id }, { targetRoles: req.user.role }],
    })
      .sort('-createdAt')
      .limit(20);
    res.status(200).json({ success: true, data: list.map((n) => n.toJSON()) });
  }),

  markNotificationsRead: asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { $or: [{ userId: req.user._id }, { targetRoles: req.user.role }] },
      { unread: false }
    );
    res.status(200).json({ success: true, data: { markedRead: true } });
  }),

  listJobs: asyncHandler(async (_req, res) => {
    const runs = await JobRun.find().sort('-startedAt').limit(30);
    res.status(200).json({
      success: true,
      data: {
        scheduler: getSchedulerStatus(),
        recentRuns: runs.map((r) => r.toJSON()),
      },
    });
  }),

  triggerJobs: asyncHandler(async (req, res) => {
    const force = req.body?.force === true;
    const outcome = await runAllScheduledJobs({ force });
    res.status(200).json({ success: true, data: outcome });
  }),
};
