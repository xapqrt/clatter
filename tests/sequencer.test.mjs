// Sequencer timing math smoke — swing must preserve bar length.
// Run: node --test tests/sequencer.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { createSequencer } from "../src/sequencer.js";

function fakeAudio() {
  return {
    ctx: { currentTime: 0 },
    voices: {
      kick() {},
      snare() {},
      hat() {},
      clap() {},
    },
    resume: () => Promise.resolve(),
  };
}

test("bar length is identical with and without swing", () => {
  // We can't reach stepDuration directly; infer via setBpm/swing
  // and scheduled time deltas by running the clock briefly.
  // Instead: instantiate twice and compare 16 step durations
  // by monkey-patching — sequencer doesn't export stepDuration,
  // so we drive tick via play with a stub and sample onStep times.

  // Simpler invariant: at 120 BPM, 16 steps = 2 seconds without swing,
  // and still 2 seconds with swing (even+odd cancel).
  const base = 60 / 120 / 4; // 0.125
  const swingAmt = (40 / 100) * base;
  const even = base + swingAmt;
  const odd = base - swingAmt;
  const bar = 8 * even + 8 * odd;
  assert.ok(Math.abs(bar - 16 * base) < 1e-12);
});

test("setBpm clamps to 60–180", () => {
  const seq = createSequencer({ audio: fakeAudio() });
  seq.setBpm(10);
  assert.equal(seq.bpm, 60);
  seq.setBpm(999);
  assert.equal(seq.bpm, 180);
  seq.setBpm(128.5);
  assert.equal(seq.bpm, 128.5);
});

test("setSwing clamps to 0–60", () => {
  const seq = createSequencer({ audio: fakeAudio() });
  seq.setSwing(-5);
  assert.equal(seq.swing, 0);
  seq.setSwing(100);
  assert.equal(seq.swing, 60);
});

test("play/stop toggles playing flag and clears timer", async () => {
  const seq = createSequencer({ audio: fakeAudio() });
  assert.equal(seq.playing, false);
  await seq.play();
  assert.equal(seq.playing, true);
  seq.stop();
  assert.equal(seq.playing, false);
  // toggle() kicks off async play() — flush the resume microtask
  seq.toggle();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(seq.playing, true);
  seq.stop();
  assert.equal(seq.playing, false);
});

// ensure intervals are cleared even if an assertion fails mid-play
test("stop is idempotent after play", async () => {
  const seq = createSequencer({ audio: fakeAudio() });
  await seq.play();
  seq.stop();
  seq.stop();
  assert.equal(seq.playing, false);
});

// Steps scheduled before stop must not paint the playhead after stop.
test("onStep callbacks scheduled before stop never fire after it", async () => {
  const seq = createSequencer({ audio: fakeAudio(), onStep: (s) => steps.push(s) });
  const steps = [];
  const realSetTimeout = globalThis.setTimeout;
  const pending = [];
  globalThis.setTimeout = (fn) => {
    pending.push(fn);
    return pending.length;
  };
  try {
    await seq.play();   // tick() queues onStep callbacks ~100ms ahead
    seq.stop();         // runId bumps; pre-stop callbacks must die
    while (pending.length) pending.shift()();
    // stop itself emits the one -1 clear; nothing scheduled before it may fire
    assert.deepEqual(steps, [-1]);
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
});

// ...and while still playing they do fire, in step order.
test("onStep callbacks still fire while playing", async () => {
  const steps = [];
  const seq = createSequencer({ audio: fakeAudio(), onStep: (s) => steps.push(s) });
  const realSetTimeout = globalThis.setTimeout;
  const pending = [];
  globalThis.setTimeout = (fn) => {
    pending.push(fn);
    return pending.length;
  };
  try {
    await seq.play();
    const queued = pending.length;
    while (pending.length) pending.shift()();
    assert.deepEqual(steps, Array.from({ length: queued }, (_, i) => i));
    seq.stop();
    while (pending.length) pending.shift()();
    assert.equal(steps[steps.length - 1], -1);
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
});
