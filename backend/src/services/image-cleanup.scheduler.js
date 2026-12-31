import { IMAGE_CLEANUP_INTERVAL_MS } from '../config/upload.config.js';
import { cleanupUnusedUploadedImages } from './image-cleanup.service.js';

let timer = null;
let isRunning = false;

const runCleanup = async (cleanup) => {
  if (isRunning) {
    console.log('[Image Cleanup] Previous cleanup is still running. Skipped.');
    return;
  }

  isRunning = true;

  try {
    console.log('[Image Cleanup] Started');

    const result = await cleanup();

    console.log('[Image Cleanup] Completed:', result);
  } catch (error) {
    console.error('[Image Cleanup] Failed:', error);
  } finally {
    isRunning = false;
  }
};

export const startImageCleanupScheduler = ({
  intervalMs = IMAGE_CLEANUP_INTERVAL_MS,
  cleanup = cleanupUnusedUploadedImages,
} = {}) => {
  if (timer !== null) {
    return;
  }

  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new Error('Invalid image cleanup interval');
  }

  timer = setInterval(() => {
    void runCleanup(cleanup);
  }, intervalMs);

  console.log('[Image Cleanup] Scheduler started');
};

export const stopImageCleanupScheduler = () => {
  if (timer === null) {
    return;
  }

  clearInterval(timer);
  timer = null;

  console.log('[Image Cleanup] Scheduler stopped');
};
