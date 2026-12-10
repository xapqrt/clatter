// Lookahead sequencer: rAF-free interval clock schedules audio with
// absolute AudioContext times so the grid stays visual and the hits
// stay sample-accurate.

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1; // seconds

export function createSequencer({ audio, onStep, onState }) {
  let playing = false;
  let currentStep = 0;
  let nextNoteTime = 0;
  let timer = null;
  let bpm = 120;
  let swing = 0; // percent applied to odd 16ths
  let pattern = null;
  let rec = false;
  let selectedTrack = 0;
  let runId = 0; // bumped on play/stop so late onStep callbacks die quietly

  function secondsPerStep() {
    return 60 / bpm / 4;
  }

  // Duration to wait AFTER scheduling `step` before the next step.
  // Swing delays odd 16ths: even→odd gets base+swing, odd→even base−swing.
  function stepDuration(step) {
    const base = secondsPerStep();
    if (!swing) return base;
    const amt = (swing / 100) * base;
    return step % 2 === 0 ? base + amt : base - amt;
  }

  function scheduleStep(step, time) {
    if (!pattern) return;
    const run = runId;
    for (let tr = 0; tr < pattern.length; tr++) {
      if (pattern[tr][step]) {
        const name = ["kick", "snare", "hat", "clap"][tr];
        audio.voices[name](time, 1);
      }
    }
    const delay = Math.max(0, (time - audio.ctx.currentTime) * 1000);
    setTimeout(() => {
      if (run === runId) onStep?.(step);
    }, delay);
  }

  function tick() {
    if (!playing) return;
    while (nextNoteTime < audio.ctx.currentTime + SCHEDULE_AHEAD) {
      scheduleStep(currentStep, nextNoteTime);
      nextNoteTime += stepDuration(currentStep);
      currentStep = (currentStep + 1) % 16;
    }
  }

  async function play() {
    if (playing) return;
    await audio.resume();
    runId++;
    playing = true;
    currentStep = 0;
    nextNoteTime = audio.ctx.currentTime + 0.06;
    timer = setInterval(tick, LOOKAHEAD_MS);
    tick();
    onState?.({ playing, step: currentStep });
  }

  function stop() {
    runId++;
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
    currentStep = 0;
    onStep?.(-1);
    onState?.({ playing, step: 0 });
  }

  function toggle() {
    if (playing) stop();
    else play();
  }

  return {
    play,
    stop,
    toggle,
    get playing() {
      return playing;
    },
    get currentStep() {
      return currentStep;
    },
    get bpm() {
      return bpm;
    },
    setBpm(v) {
      bpm = Math.min(180, Math.max(60, v));
    },
    get swing() {
      return swing;
    },
    setSwing(v) {
      swing = Math.min(60, Math.max(0, v));
    },
    setPattern(p) {
      pattern = p;
    },
    get rec() {
      return rec;
    },
    setRec(v) {
      rec = v;
    },
    get selectedTrack() {
      return selectedTrack;
    },
    setSelectedTrack(t) {
      selectedTrack = t;
    },
  };
}
