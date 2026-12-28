import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import AppError from '../utils/AppError.js';
import { UPLOAD_ROOT, UPLOAD_LIMITS } from '../config/upload.config.js';

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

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
