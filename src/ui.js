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

const audio = createAudio();
const patterns = loadPatterns();
let activeSlot = "A";

const $ = (id) => document.getElementById(id);
const lcdStatus = $("lcd-status");
const lcdTempo = $("lcd-tempo");
const lcdSwing = $("lcd-swing");
const lcdPattern = $("lcd-pattern");
const lcdSteps = $("lcd-steps");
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
        const on = toggleCell(patterns, activeSlot, t, s);
        cell.classList.toggle("on", on);
        cell.setAttribute("aria-pressed", on ? "true" : "false");
        seq.setSelectedTrack(t);
        refreshTrackSel();
        // one-shot audition
        if (on) {
          audio.resume();
          const names = ["kick", "snare", "hat", "clap"];
          audio.voices[names[t]](audio.ctx.currentTime + 0.01, 1);
        }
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

slotsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-slot");
  if (!btn) return;
  activeSlot = btn.dataset.slot;
  seq.setPattern(patterns[activeSlot]);
  refreshSlots();
  refreshGrid();
  updateLcd();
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
window.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea")) return;

  if (e.code === "Space") {
    e.preventDefault();
    audio.resume();
    seq.toggle();
    return;
  }
  if (e.key === "ArrowLeft") {
    applyTempo(seq.bpm - 1);
    return;
  }
  if (e.key === "ArrowRight") {
    applyTempo(seq.bpm + 1);
    return;
  }
  if (e.key === "ArrowUp") {
    applySwing(seq.swing + 5);
    return;
  }
  if (e.key === "ArrowDown") {
    applySwing(seq.swing - 5);
    return;
  }

  // track select 1–4
  if (["1", "2", "3", "4"].includes(e.key)) {
    const t = +e.key - 1;
    seq.setSelectedTrack(t);
    refreshTrackSel();
    return;
  }

  // pattern slots via Q W E R
  const slotKey = { q: "A", w: "B", e: "C", r: "D" }[e.key.toLowerCase()];
  if (slotKey) {
    activeSlot = slotKey;
    seq.setPattern(patterns[activeSlot]);
    refreshSlots();
    refreshGrid();
    updateLcd();
    return;
  }

  // toggle steps for selected track: top row ASDFGHJK (8) then ZXCVBNM, comma (7+)
  // Simpler: keys a s d f g h j k for steps 0–7, z x c v b n m , for 8–15
  const row1 = "asdfghjk";
  const row2 = "zxcvbnm,";
  let step = row1.indexOf(e.key.toLowerCase());
  if (step >= 0) {
    const t = seq.selectedTrack;
    const on = toggleCell(patterns, activeSlot, t, step);
    refreshGrid();
    if (on) {
      audio.resume();
      const names = ["kick", "snare", "hat", "clap"];
      audio.voices[names[t]](audio.ctx.currentTime + 0.01, 1);
    }
    return;
  }
  step = row2.indexOf(e.key.toLowerCase());
  if (step >= 0) {
    step += 8;
    const t = seq.selectedTrack;
    const on = toggleCell(patterns, activeSlot, t, step);
    refreshGrid();
    if (on) {
      audio.resume();
      const names = ["kick", "snare", "hat", "clap"];
      audio.voices[names[t]](audio.ctx.currentTime + 0.01, 1);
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
