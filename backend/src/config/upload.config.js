import { fileURLToPath } from 'node:url';

const MB = 1024 * 1024;

export const UPLOAD_LIMITS = Object.freeze({
  user: 2 * MB,
  category: 2 * MB,
  ingredient: 2 * MB,
  transaction: 5 * MB,
});

export const MAX_UPLOAD_SIZE = Math.max(...Object.values(UPLOAD_LIMITS));

export const UPLOAD_ROOT = fileURLToPath(
  new URL('../../uploads/', import.meta.url),
);
export const IMAGE_CLEANUP_MIN_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const IMAGE_CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
