import multer from 'multer';
import AppError from '../utils/AppError.js';
import { MAX_UPLOAD_SIZE } from '../config/upload.config.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE + 1,
    files: 1,
    fields: 1,
    parts: 3,
    fieldSize: 100,
    fieldNameSize: 50,
  },
}).single('file');

export const uploadImage = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return next(
      new AppError('Validation failed', 400, [
        {
          field: 'file',
          message: 'Content-Type must be multipart/form-data',
        },
      ]),
    );
  }

  upload(req, res, (error) => {
    if (!error) {
      return next();
    }

    let message = 'Invalid multipart form data';

    if (error instanceof multer.MulterError) {
      switch (error.code) {
        case 'LIMIT_FILE_SIZE':
          message = 'File exceeds the maximum allowed size';
          break;

        case 'LIMIT_FILE_COUNT':
        case 'LIMIT_UNEXPECTED_FILE':
          message = 'Only one file is allowed in the file field';
          break;

        default:
          message = 'Invalid multipart form data';
      }
    }

    return next(
      new AppError('Validation failed', 400, [{ field: 'file', message }]),
    );
  });
};
