/**
 * Procedural music engine: an aggressive rage loop and a calm cooldown
 * loop, built from the Web Audio API so there are no audio files to load.
 * Only one loop plays at a time; starting one stops the other.
 */

let ctx: AudioContext | null = null;
let current: { stop: () => void } | null = null;

function getCtx(): AudioContext {
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext, duration: number): AudioBuffer {
  const len = Math.floor(c.sampleRate * duration);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

interface LoopHandle {
  stop: () => void;
}

/* ---------------- RAGE LOOP ---------------- */

function startRageLoop(c: AudioContext): LoopHandle {
  const master = c.createGain();
  master.gain.value = 0.5;
  master.connect(c.destination);

  let playing = true;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const pattern = [55, 55, 82.4, 55, 61.7, 55, 73.4, 82.4]; // aggressive riff

  const step = (i: number) => {
    if (!playing) return;
    const t = c.currentTime;
    const f = pattern[i % pattern.length];

    // Distorted bass riff
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    const dist = c.createWaveShaper();
    const curve = new Float32Array(256);
    for (let j = 0; j < 256; j++) {
      const x = (j / 128) - 1;
      curve[j] = Math.tanh(x * 3);
    }
    dist.curve = curve;
    const g = c.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(dist);
    dist.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.3);

    // Drums: kick on every step, snare on alternating
    const kick = c.createOscillator();
    kick.type = "sine";
    kick.frequency.setValueAtTime(120, t);
    kick.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const kg = c.createGain();
    kg.gain.setValueAtTime(0.5, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    kick.connect(kg);
    kg.connect(master);
    kick.start(t);
    kick.stop(t + 0.16);

    if (i % 2 === 1) {
      const snare = c.createBufferSource();
      snare.buffer = noiseBuffer(c, 0.12);
      const sg = c.createGain();
      sg.gain.setValueAtTime(0.18, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      snare.connect(sg);
      sg.connect(master);
      snare.start(t);
      snare.stop(t + 0.12);
    }

    timers.push(setTimeout(() => step(i + 1), 220));
  };
  step(0);

  return {
    stop: () => {
      playing = false;
      timers.forEach(clearTimeout);
      master.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.3);
      setTimeout(() => master.disconnect(), 400);
    },
  };
}

/* ---------------- CALM LOOP ---------------- */

function startCalmLoop(c: AudioContext): LoopHandle {
  const master = c.createGain();
  master.gain.value = 0.35;
  master.connect(c.destination);

  let playing = true;
  const timers: ReturnType<typeof setTimeout>[] = [];
  // Gentle pad chords (Cmaj7 -> Am7 -> Fmaj7 -> G)
  const chords = [
    [261.6, 329.6, 384.4, 493.9],
    [220, 261.6, 329.6, 392],
    [174.6, 220, 261.6, 349.2],
    [196, 246.9, 293.7, 392],
  ];

  const playChord = (i: number) => {
    if (!playing) return;
    const t = c.currentTime;
    const chord = chords[i % chords.length];

    chord.forEach((f) => {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, t + 4.4);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 4.5);
    });

    // Soft breath-like noise swells
    const noise = c.createBufferSource();
    noise.buffer = noiseBuffer(c, 4);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 400;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.04, t + 2);
    ng.gain.linearRampToValueAtTime(0.0001, t + 4);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(master);
    noise.start(t);
    noise.stop(t + 4.2);

    timers.push(setTimeout(() => playChord(i + 1), 4000));
  };
  playChord(0);

  return {
    stop: () => {
      playing = false;
      timers.forEach(clearTimeout);
      master.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1);
      setTimeout(() => master.disconnect(), 1200);
    },
  };
}

/* ---------------- PUBLIC API ---------------- */

export function playRageMusic(): void {
  const c = getCtx();
  current?.stop();
  current = startRageLoop(c);
}

export function playCalmMusic(): void {
  const c = getCtx();
  current?.stop();
  current = startCalmLoop(c);
}

export function stopMusic(): void {
  current?.stop();
  current = null;
}

/** Crowd cheering: layered noise bursts + voice-ish formant swells. */
export function playCrowdCheer(volume = 0.6): void {
  const c = getCtx();
  const master = c.createGain();
  master.gain.value = volume;
  master.connect(c.destination);

  const start = c.currentTime;

  // Sustained crowd roar
  const roar = c.createBufferSource();
  roar.buffer = noiseBuffer(c, 3);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 800;
  bp.Q.value = 0.5;
  const rg = c.createGain();
  rg.gain.setValueAtTime(0.0001, start);
  rg.gain.linearRampToValueAtTime(0.5, start + 0.5);
  rg.gain.linearRampToValueAtTime(0.4, start + 2.2);
  rg.gain.exponentialRampToValueAtTime(0.0001, start + 3);
  roar.connect(bp);
  bp.connect(rg);
  rg.connect(master);
  roar.start(start);
  roar.stop(start + 3);

  // Individual whoops and chants
  const formants = [220, 330, 440, 550, 660];
  for (let i = 0; i < 8; i++) {
    const t = start + 0.2 + Math.random() * 2.2;
    const f = formants[Math.floor(Math.random() * formants.length)];
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.25);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  // Censored chant bursts ("f---", "yeah!", "go!") — rhythmic noise hits
  for (let i = 0; i < 6; i++) {
    const t = start + 0.4 + i * 0.35;
    const burst = c.createBufferSource();
    burst.buffer = noiseBuffer(c, 0.15);
    const bpf = c.createBiquadFilter();
    bpf.type = "bandpass";
    bpf.frequency.value = 1200 + Math.random() * 800;
    bpf.Q.value = 2;
    const bg = c.createGain();
    bg.gain.setValueAtTime(0.15, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    burst.connect(bpf);
    bpf.connect(bg);
    bg.connect(master);
    burst.start(t);
    burst.stop(t + 0.15);
  }
}
