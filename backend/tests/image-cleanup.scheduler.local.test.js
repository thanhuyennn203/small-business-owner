import test from 'node:test';
import assert from 'node:assert/strict';

import {
  startImageCleanupScheduler,
  stopImageCleanupScheduler,
} from '../src/services/image-cleanup.scheduler.js';

const INTERVAL = 100;

const setup = (t) => {
  t.mock.timers.enable({
    apis: ['setInterval'],
  });

  t.after(() => {
    stopImageCleanupScheduler();
    t.mock.timers.reset();
  });
};

// TC01 - Automatically execute cleanup
test('TC01 - Scheduler runs cleanup automatically', async (t) => {
  setup(t);

  let calls = 0;

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;
    },
  });

  assert.equal(calls, 0);

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 1);

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 2);
});

// TC02 - Prevent duplicate schedulers
test('TC02 - Prevent duplicate schedulers', async (t) => {
  setup(t);

  let calls = 0;
  let duplicateCalls = 0;

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;
    },
  });

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      duplicateCalls += 1;
    },
  });

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 1);
  assert.equal(duplicateCalls, 0);
});

// TC03 - Prevent overlapping cleanup
test('TC03 - Prevent overlapping cleanup executions', async (t) => {
  setup(t);

  let calls = 0;
  let releaseCleanup;

  const pendingCleanup = new Promise((resolve) => {
    releaseCleanup = resolve;
  });

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;
      await pendingCleanup;
    },
  });

  try {
    t.mock.timers.tick(INTERVAL);

    assert.equal(calls, 1);

    t.mock.timers.tick(INTERVAL);
    t.mock.timers.tick(INTERVAL);

    assert.equal(calls, 1);
  } finally {
    releaseCleanup();
    await pendingCleanup;
    await Promise.resolve();
  }

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();
  await Promise.resolve();

  assert.equal(calls, 2);
});

// TC04 - Continue after cleanup failure
test('TC04 - Scheduler continues after cleanup failure', async (t) => {
  setup(t);

  let calls = 0;

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;

      if (calls === 1) {
        throw new Error('Mock cleanup failure');
      }
    },
  });

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 1);

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 2);
});

// TC05 - Stop scheduler
test('TC05 - Stop scheduler successfully', async (t) => {
  setup(t);

  let calls = 0;

  startImageCleanupScheduler({
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;
    },
  });

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 1);

  stopImageCleanupScheduler();

  t.mock.timers.tick(INTERVAL * 3);
  await Promise.resolve();

  assert.equal(calls, 1);
});

// TC06 - Reject invalid interval
test('TC06 - Reject invalid cleanup interval', (t) => {
  setup(t);

  for (const intervalMs of [0, -100, NaN, Infinity]) {
    assert.throws(
      () =>
        startImageCleanupScheduler({
          intervalMs,
          cleanup: async () => {},
        }),
      /Invalid image cleanup interval/,
    );
  }
});

// TC07 - Restart scheduler
test('TC07 - Restart scheduler after stopping', async (t) => {
  setup(t);

  let calls = 0;

  const config = {
    intervalMs: INTERVAL,
    cleanup: async () => {
      calls += 1;
    },
  };

  startImageCleanupScheduler(config);

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 1);

  stopImageCleanupScheduler();

  startImageCleanupScheduler(config);

  t.mock.timers.tick(INTERVAL);
  await Promise.resolve();

  assert.equal(calls, 2);
});

test('TC08 - Scheduler uses the default 24-hour interval', async (t) => {
  setup(t);

  const DAY = 24 * 60 * 60 * 1000;
  let calls = 0;

  startImageCleanupScheduler({
    cleanup: async () => {
      calls += 1;
    },
  });

  assert.equal(calls, 0);

  t.mock.timers.tick(DAY - 1);
  await Promise.resolve();

  assert.equal(calls, 0);

  t.mock.timers.tick(1);
  await Promise.resolve();

  assert.equal(calls, 1);

  t.mock.timers.tick(DAY);
  await Promise.resolve();

  assert.equal(calls, 2);
});
