// Pattern slots in localStorage. Four slots A–D, each a 4×16 boolean grid.

const KEY = "clatter.patterns";
const SLOTS = ["A", "B", "C", "D"];
const STEPS = 16;
const TRACKS = 4;

function emptyGrid() {
  return Array.from({ length: TRACKS }, () => Array(STEPS).fill(false));
}

// A couple of non-generic starter beats (not the usual four-on-floor only)
function defaultA() {
  const g = emptyGrid();
  // kick
  [0, 6, 10].forEach((s) => (g[0][s] = true));
  // snare
  [4, 12].forEach((s) => (g[1][s] = true));
  // hat offbeats
  [2, 6, 10, 14].forEach((s) => (g[2][s] = true));
  // clap
  [12].forEach((s) => (g[3][s] = true));
  return g;
}

function defaultB() {
  const g = emptyGrid();
  [0, 3, 8, 11].forEach((s) => (g[0][s] = true));
  [4, 12].forEach((s) => (g[1][s] = true));
  for (let s = 0; s < 16; s += 2) g[2][s] = true;
  [7, 15].forEach((s) => (g[3][s] = true));
  return g;
}

function clone(g) {
  return g.map((row) => row.slice());
}

export function loadPatterns() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  let data;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  const patterns = {};
  for (const slot of SLOTS) {
    const g = data?.[slot];
    if (
      Array.isArray(g) &&
      g.length === TRACKS &&
      g.every((r) => Array.isArray(r) && r.length === STEPS)
    ) {
      patterns[slot] = g.map((r) => r.map(Boolean));
    } else {
      patterns[slot] = slot === "A" ? defaultA() : slot === "B" ? defaultB() : emptyGrid();
    }
  }
  return patterns;
}

export function savePatterns(patterns) {
  try {
    localStorage.setItem(KEY, JSON.stringify(patterns));
    return true;
  } catch {
    return false;
  }
}

export function clearSlot(patterns, slot) {
  patterns[slot] = emptyGrid();
  savePatterns(patterns);
}

export function copySlot(patterns, from, to) {
  patterns[to] = clone(patterns[from]);
  savePatterns(patterns);
}

export function toggleCell(patterns, slot, track, step) {
  patterns[slot][track][step] = !patterns[slot][track][step];
  savePatterns(patterns);
  return patterns[slot][track][step];
}

export { SLOTS, STEPS, TRACKS, emptyGrid, clone };
