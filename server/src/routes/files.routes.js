import { Router } from 'express';
import { filesController, registerFileMetadataSchema } from '../controllers/files.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate, authorize('Admin', 'Manager', 'Developer', 'Staff'));

router.get('/', filesController.list);
router.post('/signature', filesController.getUploadSignature);
router.post('/upload', uploadMiddleware.single('file'), filesController.uploadViaServer);
router.post('/', validate(registerFileMetadataSchema), filesController.registerMetadata);
router.delete('/:id', filesController.remove);

export default router;
