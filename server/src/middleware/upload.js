import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.pdf',
  '.txt',
  '.csv',
  '.json',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.zip',
  '.fig',
]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const dotIdx = file.originalname.lastIndexOf('.');
    const ext = dotIdx >= 0 ? file.originalname.slice(dotIdx).toLowerCase() : '';
    if (ALLOWED_MIME_TYPES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(ext)) {
      return cb(null, true);
    }
    return cb(
      new AppError(
        `Unsupported file type (${file.mimetype || ext || 'unknown'}). Allowed: images, PDF, docs, CSV/JSON, ZIP, Figma.`,
        400,
        'UNSUPPORTED_FILE_TYPE'
      )
    );
  },
});
