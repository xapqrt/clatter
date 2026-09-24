// Node smoke tests for pure logic (no AudioContext, no DOM).
// Run: node --test tests/patterns.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadPatterns,
  savePatterns,
  toggleCell,
  clearSlot,
  copySlot,
  emptyGrid,
} from "../src/patterns.js";

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

test("fresh load returns four 4×16 slots with starter beats on A and B", () => {
  globalThis.localStorage = memoryStorage();
  const p = loadPatterns();
  assert.deepEqual(Object.keys(p), ["A", "B", "C", "D"]);
  for (const g of Object.values(p)) {
    assert.equal(g.length, 4);
    assert.ok(g.every((row) => row.length === 16));
  }
  assert.ok(p.A.flat().some(Boolean), "slot A should not be empty");
  assert.ok(p.B.flat().some(Boolean), "slot B should not be empty");
  assert.ok(p.C.flat().every((v) => v === false));
});

test("corrupt localStorage falls back to defaults instead of throwing", () => {
  globalThis.localStorage = {
    getItem: () => "{{{not json",
    setItem: () => {},
  };
  const p = loadPatterns();
  assert.equal(p.A.length, 4);
});

test("toggleCell flips a bit and persists", () => {
  const store = memoryStorage();
  globalThis.localStorage = store;
  const p = loadPatterns();
  const before = p.A[0][15];
  const after = toggleCell(p, "A", 0, 15);
  assert.equal(after, !before);
  assert.equal(p.A[0][15], after);
  const reloaded = loadPatterns();
  assert.equal(reloaded.A[0][15], after);
});

test("clearSlot empties but copySlot clones", () => {
  globalThis.localStorage = memoryStorage();
  const p = loadPatterns();
  copySlot(p, "A", "C");
  assert.deepEqual(p.C, p.A);
  clearSlot(p, "C");
  assert.ok(p.C.flat().every((v) => v === false));
  assert.ok(p.A.flat().some(Boolean), "source unchanged");
});

test("emptyGrid is all false", () => {
  const g = emptyGrid();
  assert.ok(g.flat().every((v) => v === false));
});
