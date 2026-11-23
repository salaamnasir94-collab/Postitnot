import type { SoundId } from "./types";

/**
 * Web Audio-based sound engine. All sounds are synthesized procedurally
 * so there are no external audio files to load. Each sound is a short
 * burst shaped to suggest the action (explosion = noise + low sine decay,
 * gunshot = sharp noise burst, scream = sweeping formant, etc.).
 */

let ctx: AudioContext | null = null;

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

function envelope(
  c: AudioContext,
  gain: GainNode,
  start: number,
  attack: number,
  decay: number,
  peak: number,
) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
}

function burstNoise(
  c: AudioContext,
  dest: AudioNode,
  duration: number,
  filterType: BiquadFilterType,
  freq: number,
  q: number,
  peak: number,
  delay = 0,
) {
  const start = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, duration);
  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  envelope(c, g, start, 0.005, duration, peak);
  src.connect(filter);
  filter.connect(g);
  g.connect(dest);
  src.start(start);
  src.stop(start + duration + 0.05);
}

function tone(
  c: AudioContext,
  dest: AudioNode,
  freq: number,
  duration: number,
  type: OscillatorType,
  peak: number,
  delay = 0,
  freqEnd?: number,
) {
  const start = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd !== undefined)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
  const g = c.createGain();
  envelope(c, g, start, 0.005, duration, peak);
  osc.connect(g);
  g.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function playSound(id: SoundId, volume = 0.8): void {
  const c = getCtx();
  const master = c.createGain();
  master.gain.value = volume;
  master.connect(c.destination);

  switch (id) {
    case "grenade": {
      // Pin + explosion: metallic click, then huge low boom + debris
      tone(c, master, 1800, 0.03, "square", 0.18, 0);
      tone(c, master, 2400, 0.02, "square", 0.12, 0.04);
      const start = c.currentTime + 0.18;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c, 0.8);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2200, start);
      lp.frequency.exponentialRampToValueAtTime(120, start + 0.7);
      const g = c.createGain();
      envelope(c, g, start, 0.004, 0.75, 1.0);
      src.connect(lp);
      lp.connect(g);
      g.connect(master);
      src.start(start);
      src.stop(start + 0.85);
      tone(c, master, 70, 0.7, "sine", 0.7, 0.18, 30);
      break;
    }
    case "molotov":
    case "gasoline":
    case "fire": {
      // Glass break + whoosh + sustained fire crackle
      burstNoise(c, master, 0.08, "highpass", 3000, 1, 0.3, 0);
      burstNoise(c, master, 0.25, "bandpass", 700, 0.7, 0.25, 0.05);
      // fire crackle
      for (let i = 0; i < 14; i++) {
        burstNoise(
          c,
          master,
          0.05,
          "bandpass",
          600 + Math.random() * 1400,
          2,
          0.12 + Math.random() * 0.12,
          0.2 + i * 0.08,
        );
      }
      tone(c, master, 90, 0.8, "sawtooth", 0.12, 0.1, 50);
      break;
    }
    case "glock": {
      // 9mm Glock: sharp snap, tight crack, short tail
      tone(c, master, 2600, 0.02, "square", 0.25);
      burstNoise(c, master, 0.1, "lowpass", 2400, 0.7, 0.9, 0);
      burstNoise(c, master, 0.16, "highpass", 1200, 1, 0.2, 0.02);
      tone(c, master, 140, 0.09, "sine", 0.45, 0, 60);
      break;
    }
    case "shotgun": {
      // 12-gauge: massive low blast, wide boom, shell-shuck tail
      tone(c, master, 1200, 0.02, "square", 0.3);
      burstNoise(c, master, 0.3, "lowpass", 900, 0.4, 1.0, 0);
      burstNoise(c, master, 0.45, "bandpass", 400, 0.5, 0.4, 0.05);
      tone(c, master, 70, 0.28, "sine", 0.8, 0, 30);
      tone(c, master, 45, 0.4, "sine", 0.5, 0.06, 20);
      break;
    }
    case "uzi": {
      // Full-auto SMG: fast light cracks, high rate of fire, spring buzz
      for (let i = 0; i < 16; i++) {
        const d = i * 0.045;
        tone(c, master, 2200 + Math.random() * 400, 0.015, "square", 0.14, d);
        burstNoise(c, master, 0.05, "lowpass", 2000, 0.7, 0.5, d);
        tone(c, master, 130, 0.05, "sine", 0.3, d, 60);
      }
      burstNoise(c, master, 0.4, "bandpass", 700, 0.8, 0.1, 0.05);
      break;
    }
    case "sword": {
      // long metallic whoosh + clang
      tone(c, master, 2800, 0.35, "triangle", 0.2, 0, 600);
      burstNoise(c, master, 0.4, "bandpass", 1200, 0.6, 0.18, 0);
      tone(c, master, 600, 0.3, "sine", 0.3, 0.25, 200);
      break;
    }
    case "bat": {
      // Wooden bat: dense CRACK with wood-ring tail
      tone(c, master, 1500, 0.02, "square", 0.3);
      burstNoise(c, master, 0.09, "bandpass", 1800, 1.2, 0.9, 0);
      tone(c, master, 420, 0.16, "triangle", 0.35, 0.01, 180);
      tone(c, master, 90, 0.14, "sine", 0.55, 0, 42);
      break;
    }
    case "bat-alu": {
      // Aluminum bat: bright PING with long metallic ring
      tone(c, master, 1150, 0.5, "sine", 0.4, 0, 1100);
      tone(c, master, 1720, 0.42, "sine", 0.22, 0, 1600);
      burstNoise(c, master, 0.07, "bandpass", 2600, 2, 0.6, 0);
      tone(c, master, 110, 0.1, "sine", 0.4, 0, 55);
      break;
    }
    case "bat-steel": {
      // Steel bat: heavy clang, low metallic resonance
      tone(c, master, 640, 0.55, "sine", 0.42, 0, 420);
      tone(c, master, 960, 0.45, "triangle", 0.2, 0, 700);
      burstNoise(c, master, 0.1, "bandpass", 1400, 1.5, 0.8, 0);
      tone(c, master, 72, 0.2, "sine", 0.7, 0, 34);
      break;
    }
    case "sledge": {
      // Sledgehammer: brutal demolition thud with stone-crunch debris
      burstNoise(c, master, 0.12, "lowpass", 420, 0.8, 1.0, 0);
      burstNoise(c, master, 0.35, "bandpass", 900, 0.6, 0.45, 0.03);
      tone(c, master, 58, 0.32, "sine", 0.9, 0, 24);
      for (let i = 0; i < 6; i++) {
        burstNoise(c, master, 0.03, "bandpass", 1600 + Math.random() * 1800, 3, 0.14, 0.06 + i * 0.045);
      }
      break;
    }
    case "fire-loop": {
      // Longer sustained blaze: deep whoosh + heavy crackle bed
      tone(c, master, 70, 1.6, "sawtooth", 0.16, 0, 40);
      for (let i = 0; i < 40; i++) {
        burstNoise(
          c,
          master,
          0.04 + Math.random() * 0.05,
          "bandpass",
          500 + Math.random() * 2200,
          2.5,
          0.06 + Math.random() * 0.12,
          0.05 + i * 0.075,
        );
      }
      break;
    }
    case "kick": {
      // Real kick: shoe squeak-step, heavy body thud, cloth/shoe slap, board flex
      burstNoise(c, master, 0.03, "highpass", 4000, 2, 0.12, 0);
      burstNoise(c, master, 0.1, "lowpass", 260, 0.9, 0.95, 0.03);
      burstNoise(c, master, 0.07, "bandpass", 1400, 1.4, 0.5, 0.045);
      tone(c, master, 62, 0.22, "sine", 0.95, 0.03, 26);
      tone(c, master, 160, 0.1, "triangle", 0.3, 0.05, 90);
      break;
    }
    case "pin-pull": {
      // Grenade pin: metallic ring of the pin sliding out + spoon snapping free
      tone(c, master, 3100, 0.06, "square", 0.14, 0);
      tone(c, master, 4200, 0.05, "sine", 0.1, 0.02);
      burstNoise(c, master, 0.04, "highpass", 5000, 2, 0.25, 0.03);
      tone(c, master, 1900, 0.22, "sine", 0.12, 0.05, 1400);
      tone(c, master, 2600, 0.05, "square", 0.16, 0.14);
      break;
    }
    case "target-slide": {
      // Target trolley rolling forward on rails: low rumble + rail clicks + squeal
      burstNoise(c, master, 0.7, "lowpass", 180, 0.8, 0.5, 0);
      for (let i = 0; i < 10; i++) {
        burstNoise(c, master, 0.03, "bandpass", 900 + Math.random() * 600, 4, 0.14, 0.05 + i * 0.055);
      }
      tone(c, master, 1200, 0.3, "sine", 0.06, 0.1, 900);
      tone(c, master, 50, 0.65, "sine", 0.5, 0, 32);
      break;
    }
    case "spit": {
      // disgustingly wet: hawk + loose splat with drips
      burstNoise(c, master, 0.08, "bandpass", 900, 0.8, 0.5, 0);
      burstNoise(c, master, 0.16, "lowpass", 500, 0.7, 0.45, 0.06);
      tone(c, master, 320, 0.14, "sine", 0.3, 0.03, 90);
      // trailing drips
      for (let i = 0; i < 3; i++) {
        tone(c, master, 500 + Math.random() * 300, 0.07, "sine", 0.12, 0.16 + i * 0.09, 200);
      }
      break;
    }
    case "paint": {
      // splat
      burstNoise(c, master, 0.1, "lowpass", 800, 1, 0.5, 0);
      tone(c, master, 220, 0.15, "sine", 0.3, 0, 120);
      break;
    }
    case "mosh": {
      // crowd chaos + thuds
      for (let i = 0; i < 10; i++) {
        const d = i * 0.09;
        burstNoise(c, master, 0.05, "lowpass", 700, 1, 0.3 + Math.random() * 0.3, d);
        tone(c, master, 80 + Math.random() * 60, 0.08, "sine", 0.4, d, 40);
      }
      tone(c, master, 300, 0.6, "sawtooth", 0.12, 0, 500);
      break;
    }
    case "middle-finger": {
      // dismissive pop
      tone(c, master, 800, 0.08, "square", 0.2, 0, 400);
      burstNoise(c, master, 0.04, "highpass", 2000, 2, 0.15, 0.05);
      break;
    }
    case "detonate": {
      // ominous low rumble + ticking
      tone(c, master, 60, 1.2, "sine", 0.5, 0, 30);
      for (let i = 0; i < 4; i++)
        tone(c, master, 1500, 0.03, "square", 0.15, i * 0.3);
      break;
    }
    case "wire-cut": {
      // snip + relief
      tone(c, master, 2400, 0.03, "square", 0.2, 0);
      burstNoise(c, master, 0.04, "bandpass", 3500, 3, 0.2, 0.02);
      tone(c, master, 520, 0.4, "sine", 0.25, 0.1, 780);
      break;
    }
    case "alert": {
      // klaxon
      for (let i = 0; i < 4; i++) {
        const d = i * 0.32;
        tone(c, master, 440, 0.14, "square", 0.3, d);
        tone(c, master, 330, 0.14, "square", 0.3, d + 0.16);
      }
      break;
    }
    case "cash": {
      // cha-ching
      tone(c, master, 1200, 0.06, "square", 0.18, 0);
      tone(c, master, 1800, 0.18, "square", 0.18, 0.07);
      break;
    }
    case "rocket": {
      // whoosh + huge explosion
      tone(c, master, 200, 0.5, "sawtooth", 0.25, 0, 900);
      burstNoise(c, master, 0.5, "bandpass", 400, 0.6, 0.3, 0);
      const start = c.currentTime + 0.45;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c, 1.0);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3000, start);
      lp.frequency.exponentialRampToValueAtTime(100, start + 0.9);
      const g = c.createGain();
      envelope(c, g, start, 0.004, 0.95, 1.0);
      src.connect(lp);
      lp.connect(g);
      g.connect(master);
      src.start(start);
      src.stop(start + 1.0);
      tone(c, master, 60, 0.9, "sine", 0.8, start, 25);
      break;
    }
    case "railgun": {
      // hypersonic crack
      tone(c, master, 3000, 0.03, "square", 0.25, 0);
      burstNoise(c, master, 0.3, "highpass", 2000, 1, 0.5, 0);
      tone(c, master, 100, 0.3, "sine", 0.5, 0, 30);
      break;
    }
    case "emp": {
      // electronic discharge
      tone(c, master, 600, 0.5, "square", 0.2, 0, 60);
      burstNoise(c, master, 0.4, "bandpass", 800, 1, 0.3, 0);
      tone(c, master, 1200, 0.3, "sawtooth", 0.12, 0.1, 300);
      break;
    }
    case "reward": {
      // cheerful arpeggio
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => tone(c, master, n, 0.15, "sine", 0.2, i * 0.09));
      break;
    }
    case "smash-glass": {
      // Sharp crack + shimmering glass fragments falling
      burstNoise(c, master, 0.05, "highpass", 5000, 1, 0.5, 0);
      burstNoise(c, master, 0.12, "bandpass", 3500, 2, 0.35, 0.02);
      for (let i = 0; i < 10; i++) {
        tone(
          c, master,
          2000 + Math.random() * 3200, 0.08, "sine",
          0.1 + Math.random() * 0.06,
          0.03 + i * 0.045, 1200,
        );
      }
      tone(c, master, 300, 0.12, "sine", 0.25, 0, 120);
      break;
    }
    case "window-shatter": {
      // A whole window pane going: sharp initial crack, then a cascade of
      // glass raining down and tinkling, finished by the frame settling
      burstNoise(c, master, 0.06, "highpass", 4200, 1, 0.6, 0);
      burstNoise(c, master, 0.14, "bandpass", 3000, 2, 0.5, 0.015);
      for (let i = 0; i < 18; i++) {
        tone(
          c, master,
          1800 + Math.random() * 3600, 0.09, "sine",
          0.08 + Math.random() * 0.07,
          0.03 + Math.random() * 0.85, 1400,
        );
      }
      burstNoise(c, master, 0.5, "highpass", 5200, 1, 0.22, 0.06);
      tone(c, master, 110, 0.3, "sine", 0.5, 0.55, 50);
      break;
    }
    case "smash-ceramic": {
      // Dense mid crackle + low thud
      burstNoise(c, master, 0.05, "bandpass", 2200, 2, 0.4, 0);
      for (let i = 0; i < 8; i++) {
        burstNoise(
          c, master, 0.04, "bandpass",
          1200 + Math.random() * 1600, 3,
          0.16 + Math.random() * 0.14,
          0.02 + i * 0.05,
        );
      }
      tone(c, master, 180, 0.18, "sine", 0.4, 0, 80);
      break;
    }
    case "smash-electronic": {
      // Glitchy blips + static burst + dying hum
      for (let i = 0; i < 6; i++) {
        tone(c, master, 400 + Math.random() * 2200, 0.05, "square", 0.14, i * 0.04);
      }
      burstNoise(c, master, 0.2, "highpass", 1500, 1, 0.4, 0);
      tone(c, master, 120, 0.3, "sawtooth", 0.22, 0, 40);
      burstNoise(c, master, 0.15, "bandpass", 800, 2, 0.28, 0.1);
      break;
    }
    case "flag": {
      // caution beep
      tone(c, master, 880, 0.12, "square", 0.2, 0);
      tone(c, master, 660, 0.12, "square", 0.2, 0.15);
      tone(c, master, 880, 0.12, "square", 0.2, 0.3);
      break;
    }
    case "click":
    default: {
      tone(c, master, 900, 0.03, "square", 0.08, 0);
      break;
    }
  }
}

/** Resume the audio context on first user gesture (autoplay policy). */
export function primeAudio(): void {
  getCtx();
}
