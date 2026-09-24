// Voice rack — pure Web Audio synthesis, no sample files.
// Each voice returns a schedule function that fires at an absolute time.

export function createAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain();
  master.gain.value = 0.85;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 8;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.12;

  master.connect(comp);
  comp.connect(ctx.destination);

  // Shared noise buffer (1s white noise, mono)
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  function noiseSource() {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    return s;
  }

  function kick(t, vel = 1) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.95 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 0.4);

    // click
    const n = noiseSource();
    const ng = ctx.createGain();
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1200;
    ng.gain.setValueAtTime(0.2 * vel, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    n.start(t);
    n.stop(t + 0.05);
  }

  function snare(t, vel = 1) {
    const n = noiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(bp);
    bp.connect(g);
    g.connect(master);
    n.start(t);
    n.stop(t + 0.2);

    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(185, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    og.gain.setValueAtTime(0.4 * vel, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(og);
    og.connect(master);
    o.start(t);
    o.stop(t + 0.12);
  }

  function hat(t, vel = 1, open = false) {
    const n = noiseSource();
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    const dur = open ? 0.28 : 0.045;
    g.gain.setValueAtTime(0.35 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(hp);
    hp.connect(g);
    g.connect(master);
    n.start(t);
    n.stop(t + dur + 0.02);
  }

  function clap(t, vel = 1) {
    // three staggered bursts + tail
    const bursts = [0, 0.012, 0.024];
    for (const off of bursts) {
      const n = noiseSource();
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1100;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.4 * vel, t + off);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.03);
      n.connect(bp);
      bp.connect(g);
      g.connect(master);
      n.start(t + off);
      n.stop(t + off + 0.05);
    }
    const n = noiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 950;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.25 * vel, t + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    n.connect(bp);
    bp.connect(g);
    g.connect(master);
    n.start(t + 0.028);
    n.stop(t + 0.18);
  }

  const voices = { kick, snare, hat, clap };

  // hat choke: kill previous hat tail when a new one starts on same track
  // (simple: we don't keep a running node graph per hat — decay is short enough)

  function resume() {
    if (ctx.state === "suspended") return ctx.resume();
    return Promise.resolve();
  }

  return {
    ctx,
    voices,
    resume,
    setVolume(v) {
      master.gain.value = v;
    },
  };
}
