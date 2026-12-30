import { lstat, readdir, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import pool from '../config/db.js';
import {
  UPLOAD_ROOT,
  IMAGE_CLEANUP_MIN_AGE_MS,
} from '../config/upload.config.js';
import { IMAGE_TABLES, getImageFilePath } from './upload.service.js';
import { withImageCleanupLock } from '../utils/image-cleanup-lock.js';

// Get file or directory information safely
const getFileStats = async (filePath) => {
  try {
    return await lstat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return null;
    }

    throw error;
  }
};

// Get all image URLs referenced in the database
const getReferencedImages = async (db) => {
  const sql = Object.values(IMAGE_TABLES)
    .map((table) => `SELECT image FROM ${table} WHERE image IS NOT NULL`)
    .join(' UNION ALL ');

  const [rows] = await db.query(sql);

  return new Set(
    rows
      .filter((row) => typeof row.image === 'string')
      .map((row) => row.image.toLowerCase()),
  );
};

// Find unused images older than the configured age
export const findUnusedUploadedImages = async ({
  uploadRoot = UPLOAD_ROOT,
  minAgeMs = IMAGE_CLEANUP_MIN_AGE_MS,
  now = Date.now(),
  db = pool,
} = {}) => {
  if (!Number.isFinite(minAgeMs) || minAgeMs <= 0 || !Number.isFinite(now)) {
    throw new Error('Invalid image cleanup configuration');
  }

  const root = resolve(uploadRoot);
  const rootStats = await getFileStats(root);

  if (!rootStats?.isDirectory()) {
    return [];
  }

  const referencedImages = await getReferencedImages(db);
  const cutoffTime = now - minAgeMs;
  const unusedImages = [];

  for (const purpose of Object.keys(IMAGE_TABLES)) {
    const directory = join(root, purpose);
    const directoryStats = await getFileStats(directory);

    if (!directoryStats?.isDirectory()) {
      continue;
    }

    const entries = await readdir(directory, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (!entry.isFile()) {
        continue;
      }

      const imageUrl = `/uploads/${purpose}/${entry.name}`;
      const filePath = getImageFilePath(imageUrl, purpose, root);

      if (!filePath || referencedImages.has(imageUrl.toLowerCase())) {
        continue;
      }

      const stats = await getFileStats(filePath);

      if (!stats?.isFile() || stats.mtimeMs > cutoffTime) {
        continue;
      }

      unusedImages.push({
        url: imageUrl,
        filePath,
        sizeBytes: stats.size,
      });
    }
  }

  return unusedImages;
};
// Recheck whether the image is referenced before deleting
const hasImageReference = async (db, imageUrl) => {
  const tables = Object.values(IMAGE_TABLES);

  const sql =
    tables
      .map((table) => `SELECT 1 AS found FROM ${table} WHERE image = ?`)
      .join(' UNION ALL ') + ' LIMIT 1';

  const [rows] = await db.query(
    sql,
    tables.map(() => imageUrl),
  );

  return rows.length > 0;
};
// Delete unused uploaded images safely
export const cleanupUnusedUploadedImages = async ({
  uploadRoot = UPLOAD_ROOT,
  minAgeMs = IMAGE_CLEANUP_MIN_AGE_MS,
  now = Date.now(),
  db = pool,
} = {}) =>
  withImageCleanupLock(async () => {
    const images = await findUnusedUploadedImages({
      uploadRoot,
      minAgeMs,
      now,
      db,
    });

    const result = {
      candidates: images.length,
      deleted: 0,
      skipped: 0,
      failed: 0,
      deletedBytes: 0,
    };

    const cutoffTime = now - minAgeMs;

    for (const image of images) {
      let stats;

      try {
        stats = await getFileStats(image.filePath);
      } catch (error) {
        result.failed += 1;
        console.error('Failed to inspect image:', image.url, error);
        continue;
      }

      // Recheck file existence and age
      if (!stats?.isFile() || stats.mtimeMs > cutoffTime) {
        result.skipped += 1;
        continue;
      }

      // Do not delete when the image is referenced
      if (await hasImageReference(db, image.url)) {
        result.skipped += 1;
        continue;
      }

      try {
        await unlink(image.filePath);

        result.deleted += 1;
        result.deletedBytes += stats.size;
      } catch (error) {
        if (error.code === 'ENOENT') {
          result.skipped += 1;
        } else {
          result.failed += 1;
          console.error('Failed to clean unused image:', image.url, error);
        }
      }
    }

    return result;
  });
