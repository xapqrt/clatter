import { createAudio } from "./audio.js";
import { createSequencer } from "./sequencer.js";
import {
  loadPatterns,
  savePatterns,
  clearSlot,
  copySlot,
  toggleCell,
  SLOTS,
} from "./patterns.js";

const TRACK_NAMES = ["KICK", "SNARE", "HAT", "CLAP"];
const VOICE_NAMES = ["kick", "snare", "hat", "clap"];
const lcdTrack = document.createElement("span");

function audition(track) {
  audio.resume();
  audio.voices[VOICE_NAMES[track]](audio.ctx.currentTime + 0.01, 1);
}

function toggleStep(track, step) {
  const on = toggleCell(patterns, activeSlot, track, step);
  refreshGrid();
  if (on) audition(track);
  return on;
}

const audio = createAudio();
const patterns = loadPatterns();
let activeSlot = "A";

const $ = (id) => document.getElementById(id);
const lcdStatus = $("lcd-status");
const lcdTempo = $("lcd-tempo");
const lcdSwing = $("lcd-swing");
const lcdPattern = $("lcd-pattern");
const lcdSteps = $("lcd-steps");
document.querySelector(".lcd-row").appendChild(lcdTrack);
const tracksEl = $("tracks");
const btnPlay = $("btn-play");
const btnStop = $("btn-stop");
const btnRec = $("btn-rec");
const tempoInput = $("tempo");
const swingInput = $("swing");
const tempoVal = $("tempo-val");
const swingVal = $("swing-val");
const slotsEl = $("slots");
const btnClear = $("btn-clear");
const btnCopy = $("btn-copy");

// --- sequencer ---
const seq = createSequencer({
  audio,
  onStep(step) {
    paintPlayhead(step);
    if (step >= 0) {
      lcdSteps.querySelectorAll(".now").forEach((el) => el.classList.remove("now"));
      const cell = lcdSteps.children[step];
      if (cell) cell.classList.add("now");
    }
  },
  onState({ playing }) {
    btnPlay.classList.toggle("is-playing", playing);
    btnPlay.textContent = playing ? "PLAYING" : "PLAY";
    lcdStatus.textContent = playing ? "RUN" : "STOP";
  },
});

seq.setPattern(patterns[activeSlot]);

// --- LCD step ruler ---
function buildLcdSteps() {
  lcdSteps.innerHTML = "";
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("span");
    s.textContent = i % 4 === 0 ? "O" : "·";
    lcdSteps.appendChild(s);
  }
}
buildLcdSteps();

function updateLcd() {
  lcdTempo.textContent = `${seq.bpm.toFixed(1)} BPM`;
  lcdSwing.textContent = `SWY ${seq.swing}%`;
  lcdPattern.textContent = `PTN ${activeSlot}`;
  lcdTrack.textContent = `TRK ${TRACK_NAMES[seq.selectedTrack]}`;
}

// --- grid ---
function buildGrid() {
  tracksEl.innerHTML = "";
  for (let t = 0; t < 4; t++) {
    const row = document.createElement("div");
    row.className = "track";
    row.setAttribute("role", "row");

    const name = document.createElement("button");
    name.type = "button";
    name.className = "track-name" + (t === seq.selectedTrack ? " is-sel" : "");
    name.textContent = TRACK_NAMES[t];
    name.setAttribute("role", "rowheader");
    name.addEventListener("click", () => {
      seq.setSelectedTrack(t);
      refreshTrackSel();
    });

    const steps = document.createElement("div");
    steps.className = "steps";
    steps.setAttribute("role", "gridcell");

    for (let s = 0; s < 16; s++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell" + (patterns[activeSlot][t][s] ? " on" : "");
      cell.dataset.track = String(t);
      cell.dataset.step = String(s);
      cell.setAttribute("aria-label", `${TRACK_NAMES[t]} step ${s + 1}`);
      cell.setAttribute(
        "aria-pressed",
        patterns[activeSlot][t][s] ? "true" : "false"
      );
      cell.addEventListener("click", () => {
        seq.setSelectedTrack(t);
        refreshTrackSel();
        toggleStep(t, s);
      });
      steps.appendChild(cell);
    }

    row.appendChild(name);
    row.appendChild(steps);
    tracksEl.appendChild(row);
  }
}

function refreshGrid() {
  const g = patterns[activeSlot];
  tracksEl.querySelectorAll(".cell").forEach((cell) => {
    const t = +cell.dataset.track;
    const s = +cell.dataset.step;
    const on = g[t][s];
    cell.classList.toggle("on", on);
    cell.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function refreshTrackSel() {
  tracksEl.querySelectorAll(".track-name").forEach((el, i) => {
    el.classList.toggle("is-sel", i === seq.selectedTrack);
  });
  updateLcd();
}

function paintPlayhead(step) {
  tracksEl.querySelectorAll(".cell.playhead").forEach((c) => c.classList.remove("playhead"));
  if (step < 0) return;
  tracksEl.querySelectorAll(`.cell[data-step="${step}"]`).forEach((c) => {
    c.classList.add("playhead");
  });
}

// --- transport ---
btnPlay.addEventListener("click", () => {
  audio.resume();
  seq.toggle();
});
btnStop.addEventListener("click", () => seq.stop());

btnRec.addEventListener("click", () => {
  const next = !seq.rec;
  seq.setRec(next);
  btnRec.setAttribute("aria-pressed", next ? "true" : "false");
});

// --- knobs ---
function applyTempo(v) {
  seq.setBpm(v);
  tempoInput.value = String(seq.bpm);
  tempoVal.textContent = seq.bpm.toFixed(1);
  updateLcd();
}
function applySwing(v) {
  seq.setSwing(v);
  swingInput.value = String(seq.swing);
  swingVal.textContent = `${seq.swing}%`;
  updateLcd();
}

tempoInput.addEventListener("input", (e) => applyTempo(+e.target.value));
swingInput.addEventListener("input", (e) => applySwing(+e.target.value));

// --- pattern slots ---
function refreshSlots() {
  slotsEl.querySelectorAll(".btn-slot").forEach((b) => {
    b.classList.toggle("is-on", b.dataset.slot === activeSlot);
  });
}

function switchSlot(slot) {
  activeSlot = slot;
  seq.setPattern(patterns[activeSlot]);
  refreshSlots();
  refreshGrid();
  updateLcd();
}

slotsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-slot");
  if (!btn) return;
  switchSlot(btn.dataset.slot);
});

btnClear.addEventListener("click", () => {
  clearSlot(patterns, activeSlot);
  refreshGrid();
});

btnCopy.addEventListener("click", () => {
  const idx = SLOTS.indexOf(activeSlot);
  const to = SLOTS[(idx + 1) % SLOTS.length];
  copySlot(patterns, activeSlot, to);
  if (activeSlot === to) refreshGrid();
});

// --- keyboard ---
let lastKey = "";
let lastKeyAt = 0;

function stepKeyToIndex(key) {
  const row1 = "asdfghjk";
  const row2 = "zxcvbnm,";
  const k = key.toLowerCase();
  const a = row1.indexOf(k);
  if (a >= 0) return a;
  const b = row2.indexOf(k);
  return b >= 0 ? b + 8 : -1;
}

window.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea")) return;
  if (e.repeat) return;

  // cheap key-repeat guard for rapid same-key mashing
  const now = performance.now();
  if (e.key === lastKey && now - lastKeyAt < 40) return;
  lastKey = e.key;
  lastKeyAt = now;

  if (e.code === "Space") {
    e.preventDefault();
    audio.resume();
    seq.toggle();
    return;
  }
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    applyTempo(seq.bpm - 1);
    return;
  }
  if (e.key === "ArrowRight") {
    e.preventDefault();
    applyTempo(seq.bpm + 1);
    return;
  }
  if (e.key === "ArrowUp") {
    e.preventDefault();
    applySwing(seq.swing + 5);
    return;
  }
  if (e.key === "ArrowDown") {
    e.preventDefault();
    applySwing(seq.swing - 5);
    return;
  }

  if (["1", "2", "3", "4"].includes(e.key)) {
    seq.setSelectedTrack(+e.key - 1);
    refreshTrackSel();
    return;
  }

  const slotKey = { q: "A", w: "B", e: "C", r: "D" }[e.key.toLowerCase()];
  if (slotKey) {
    switchSlot(slotKey);
    return;
  }

  // REC overdub: while playing with REC armed, step keys stamp the
  // playhead step on the selected track instead of a fixed index.
  const stepIdx = stepKeyToIndex(e.key);
  if (stepIdx >= 0) {
    const t = seq.selectedTrack;
    if (seq.rec && seq.playing) {
      toggleStep(t, seq.currentStep);
    } else {
      toggleStep(t, stepIdx);
    }
  }
});

// persist on unload
window.addEventListener("beforeunload", () => savePatterns(patterns));

// --- boot ---
buildGrid();
refreshSlots();
updateLcd();
paintPlayhead(-1);

// expose for manual debugging in console
window.clatter = { seq, patterns, audio, get activeSlot() { return activeSlot; } };
