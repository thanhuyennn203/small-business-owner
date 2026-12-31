let activeMutations = 0;
let cleanupBarrier = null;
let signalIdle = null;

// Allow image mutations when cleanup is not running
export const withImageMutation =
  (handler) =>
  async (...args) => {
    while (cleanupBarrier) {
      await cleanupBarrier;
    }

    activeMutations += 1;

    try {
      return await handler(...args);
    } finally {
      activeMutations -= 1;

      if (activeMutations === 0 && signalIdle) {
        const notify = signalIdle;
        signalIdle = null;
        notify();
      }
    }
  };

// Run cleanup exclusively
export const withImageCleanupLock = async (handler) => {
  while (cleanupBarrier) {
    await cleanupBarrier;
  }

  let releaseCleanup;

  cleanupBarrier = new Promise((resolve) => {
    releaseCleanup = resolve;
  });

  try {
    // Wait for existing image mutations to finish
    if (activeMutations > 0) {
      await new Promise((resolve) => {
        signalIdle = resolve;
      });
    }

    return await handler();
  } finally {
    cleanupBarrier = null;
    releaseCleanup();
  }
};
