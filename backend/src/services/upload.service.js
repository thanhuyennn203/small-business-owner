import { randomUUID } from 'node:crypto';
import { lstat, mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import AppError from '../utils/AppError.js';
import { UPLOAD_ROOT, UPLOAD_LIMITS } from '../config/upload.config.js';
import pool from '../config/db.js';

export const IMAGE_TABLES = Object.freeze({
  user: 'users',
  category: 'categories',
  ingredient: 'ingredients',
  transaction: 'stock_transactions',
});

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);
const UPLOADED_FILENAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export const upload = async ({ file, purpose }) => {
  const errors = [];

  const validPurpose =
    typeof purpose === 'string' && Object.hasOwn(UPLOAD_LIMITS, purpose);

  // Validate purpose
  if (purpose === undefined || purpose === '') {
    errors.push({
      field: 'purpose',
      message: 'Purpose is required',
    });
  } else if (!validPurpose) {
    errors.push({
      field: 'purpose',
      message: 'Invalid purpose',
    });
  }

  // Validate file
  if (!file?.buffer || file.buffer.length === 0) {
    errors.push({
      field: 'file',
      message: 'File is required',
    });
  } else if (validPurpose && file.buffer.length > UPLOAD_LIMITS[purpose]) {
    errors.push({
      field: 'file',
      message: 'File exceeds the maximum allowed size',
    });
  }

  if (errors.length > 0) {
    throw new AppError('Validation failed', 400, errors);
  }

  // Detect image type from actual file content
  let detectedType;

  try {
    detectedType = await fileTypeFromBuffer(file.buffer);
  } catch {
    detectedType = undefined;
  }

  const extension = ALLOWED_TYPES.get(detectedType?.mime);

  if (!extension) {
    throw new AppError('Validation failed', 400, [
      {
        field: 'file',
        message: 'Only JPG, PNG and WebP images are allowed',
      },
    ]);
  }

  // Save file only after all validation has passed
  const filename = `${randomUUID()}.${extension}`;
  const directory = join(UPLOAD_ROOT, purpose);
  const filePath = join(directory, filename);

  await mkdir(directory, { recursive: true });

  await writeFile(filePath, file.buffer, {
    flag: 'wx',
  });

  return {
    url: `/uploads/${purpose}/${filename}`,
  };
};
export const getImageFilePath = (image, purpose, uploadRoot = UPLOAD_ROOT) => {
  if (
    typeof image !== 'string' ||
    image.length > 255 ||
    !Object.hasOwn(UPLOAD_LIMITS, purpose)
  ) {
    return null;
  }

  const prefix = `/uploads/${purpose}/`;

  if (!image.startsWith(prefix)) {
    return null;
  }

  const filename = image.slice(prefix.length);

  if (!UPLOADED_FILENAME.test(filename)) {
    return null;
  }

  return join(uploadRoot, purpose, filename);
};

export const getImageValidationError = async (
  image,
  purpose,
  field = 'image',
) => {
  if (image === undefined || image === null) {
    return null;
  }

  const filePath = getImageFilePath(image, purpose);

  if (!filePath) {
    return {
      field,
      message: 'Invalid image',
    };
  }

  try {
    const file = await lstat(filePath);

    if (file.isFile()) {
      return null;
    }
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
      throw error;
    }
  }

  return {
    field,
    message: 'Invalid image',
  };
};

export const validateImageUrl = async (image, purpose, field = 'image') => {
  const error = await getImageValidationError(image, purpose, field);

  if (error) {
    throw new AppError('Validation failed', 400, [error]);
  }
};

export const deleteOldImage = async (oldImage, newImage, purpose) => {
  if (!oldImage || newImage === undefined || oldImage === newImage) {
    return;
  }

  const filePath = getImageFilePath(oldImage, purpose);

  if (!filePath) {
    return;
  }

  try {
    const table = IMAGE_TABLES[purpose];

    if (!table) return;

    const [references] = await pool.query(
      `SELECT 1 FROM ${table} WHERE image = ? LIMIT 1`,
      [oldImage],
    );

    if (references.length > 0) return;

    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to delete old image:', error);
    }
  }
};
