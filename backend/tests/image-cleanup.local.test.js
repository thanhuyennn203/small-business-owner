import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  access,
  mkdir,
  mkdtemp,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cleanupUnusedUploadedImages } from '../src/services/image-cleanup.service.js';

const HOUR = 60 * 60 * 1000;
const MIN_AGE = 24 * HOUR;

const createFixture = async (t) => {
  const uploadRoot = await mkdtemp(join(tmpdir(), 'sbo85-'));
  const now = Date.now();

  t.after(() =>
    rm(uploadRoot, {
      recursive: true,
      force: true,
    }),
  );

  const addImage = async (purpose, ageMs, filename = `${randomUUID()}.png`) => {
    const directory = join(uploadRoot, purpose);

    await mkdir(directory, { recursive: true });

    const filePath = join(directory, filename);
    await writeFile(filePath, 'test image');

    const modifiedAt = new Date(now - ageMs);
    await utimes(filePath, modifiedAt, modifiedAt);

    return {
      filePath,
      url: `/uploads/${purpose}/${filename}`,
    };
  };

  return {
    options: {
      uploadRoot,
      minAgeMs: MIN_AGE,
      now,
    },
    addImage,
  };
};

// Mock database without connecting to MySQL
const mockDb = (references = []) => ({
  query: async (_sql, params) => {
    if (params) {
      const found = params.some((url) => references.includes(url));
      return [found ? [{ found: 1 }] : []];
    }

    return [references.map((image) => ({ image }))];
  },
});

test('TC01 - Delete old unused images from all purposes', async (t) => {
  const { options, addImage } = await createFixture(t);

  const files = await Promise.all(
    ['user', 'category', 'ingredient', 'transaction'].map((purpose) =>
      addImage(purpose, 48 * HOUR),
    ),
  );

  const result = await cleanupUnusedUploadedImages({
    ...options,
    db: mockDb(),
  });

  assert.equal(result.deleted, 4);

  for (const file of files) {
    await assert.rejects(access(file.filePath), {
      code: 'ENOENT',
    });
  }
});

test('TC02 - Preserve recently uploaded images', async (t) => {
  const { options, addImage } = await createFixture(t);
  const file = await addImage('ingredient', HOUR);

  const result = await cleanupUnusedUploadedImages({
    ...options,
    db: mockDb(),
  });

  assert.equal(result.deleted, 0);
  await access(file.filePath);
});

test('TC03 - Preserve referenced images', async (t) => {
  const { options, addImage } = await createFixture(t);

  const files = await Promise.all(
    ['user', 'category', 'ingredient', 'transaction'].map((purpose) =>
      addImage(purpose, 48 * HOUR),
    ),
  );

  const result = await cleanupUnusedUploadedImages({
    ...options,
    db: mockDb(files.map((file) => file.url)),
  });

  assert.equal(result.deleted, 0);

  for (const file of files) {
    await access(file.filePath);
  }
});

test('TC04 - Ignore files with invalid filenames', async (t) => {
  const { options, addImage } = await createFixture(t);

  const file = await addImage('ingredient', 48 * HOUR, 'readme.txt');

  const result = await cleanupUnusedUploadedImages({
    ...options,
    db: mockDb(),
  });

  assert.equal(result.deleted, 0);
  await access(file.filePath);
});

test('TC05 - Do not delete when database query fails', async (t) => {
  const { options, addImage } = await createFixture(t);
  const file = await addImage('ingredient', 48 * HOUR);

  const db = {
    query: async () => {
      throw new Error('Database unavailable');
    },
  };

  await assert.rejects(
    cleanupUnusedUploadedImages({ ...options, db }),
    /Database unavailable/,
  );

  await access(file.filePath);
});

test('TC06 - Preserve image referenced after initial scan', async (t) => {
  const { options, addImage } = await createFixture(t);
  const file = await addImage('ingredient', 48 * HOUR);

  const db = {
    query: async (_sql, params) => {
      return params ? [[{ found: 1 }]] : [[]];
    },
  };

  const result = await cleanupUnusedUploadedImages({
    ...options,
    db,
  });

  assert.equal(result.candidates, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.deleted, 0);

  await access(file.filePath);
});

test('TC07 - Cleanup can run repeatedly without errors', async (t) => {
  const { options, addImage } = await createFixture(t);

  await addImage('ingredient', 48 * HOUR);

  const config = {
    ...options,
    db: mockDb(),
  };

  const first = await cleanupUnusedUploadedImages(config);
  const second = await cleanupUnusedUploadedImages(config);

  assert.equal(first.deleted, 1);
  assert.equal(second.deleted, 0);
  assert.equal(second.failed, 0);
});

test('TC08 - Cleanup uses the default 7-day minimum age', async (t) => {
  const { options, addImage } = await createFixture(t);

  const recent = await addImage('ingredient', 6 * 24 * HOUR);
  const old = await addImage('ingredient', 8 * 24 * HOUR);

  const result = await cleanupUnusedUploadedImages({
    uploadRoot: options.uploadRoot,
    now: options.now,
    db: mockDb(),
  });

  assert.equal(result.deleted, 1);

  await access(recent.filePath);

  await assert.rejects(access(old.filePath), {
    code: 'ENOENT',
  });
});
