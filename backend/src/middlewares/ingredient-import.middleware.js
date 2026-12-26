import multer from 'multer';
import AppError from '../utils/AppError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith('.xlsx')) {
      callback(new AppError('Only .xlsx files are accepted', 400));
      return;
    }

    callback(null, true);
  },
});

export const uploadIngredientImport = (req, res, next) => {
  upload.single('file')(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('The .xlsx file cannot exceed 5 MB', 400));
      }

      return next(
        new AppError('Upload one .xlsx file using the "file" field', 400),
      );
    }

    return next(error);
  });
};
