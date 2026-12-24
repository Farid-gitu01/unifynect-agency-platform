import { Router } from 'express';
import {
  createUserSchema,
  organizationSchema,
  profileUpdateSchema,
  settingsController,
  updateUserSchema,
} from '../controllers/settings.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

router.get('/', settingsController.getSettings);
router.put('/', authorize('Admin'), validate(organizationSchema), settingsController.updateSettings);

router.patch('/profile', validate(profileUpdateSchema), settingsController.updateOwnProfile);
router.get('/team', authorize('Admin', 'Manager', 'Developer', 'Staff'), settingsController.listTeamDirectory);

router.get('/notifications', settingsController.listNotifications);
router.patch('/notifications/read-all', settingsController.markNotificationsRead);

router.get('/users', authorize('Admin'), settingsController.listUsers);
router.post('/users', authorize('Admin'), validate(createUserSchema), settingsController.createUser);
router.put('/users/:id', authorize('Admin'), validate(updateUserSchema), settingsController.updateUser);
router.delete('/users/:id', authorize('Admin'), settingsController.deleteUser);

router.get('/jobs', authorize('Admin'), settingsController.listJobs);
router.post('/jobs/run', authorize('Admin'), settingsController.triggerJobs);

export default router;
