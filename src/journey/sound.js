// Every sound is made here as it's needed, so there are no recordings to fetch.
let ac, out, wet, wind, drone, quiet = false;
const at = () => ac.currentTime;
let hiss;
const env = (peak, up, down, when = at()) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(peak, when + up); g.gain.exponentialRampToValueAtTime(0.0001, when + up + down); return g; };
const send = (node, dry = 1, echo = 0.4, pan = 0) => {
  const p = ac.createStereoPanner(); p.pan.value = pan; node.connect(p);
  const [d, w] = [ac.createGain(), ac.createGain()]; d.gain.value = dry; w.gain.value = echo; p.connect(d).connect(out); p.connect(w).connect(wet);
};
const tone = (type, from, to, peak, up, down, { echo = 0.4, pan = 0, when = at(), low = 0 } = {}) => {
  const o = ac.createOscillator(), g = env(peak, up, down, when);
  o.type = type; o.frequency.setValueAtTime(from, when); o.frequency.exponentialRampToValueAtTime(Math.max(1, to), when + up + down);
  if (low) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = low; o.connect(f).connect(g); } else o.connect(g);
  send(g, 1, echo, pan); o.start(when); o.stop(when + up + down + 0.05);
};
const puff = (type, from, to, q, peak, up, down, { echo = 0.4, pan = 0, when = at() } = {}) => {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(peak, up, down, when);
  s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, when); f.frequency.exponentialRampToValueAtTime(to, when + up + down);
  s.connect(f).connect(g); send(g, 1, echo, pan); s.start(when, Math.random()); s.stop(when + up + down + 0.05);
};

/** Has to be called from a tap, or a phone stays silent. */
export function begin() {
  if (ac) { ac.resume(); return; }
  const C = window.AudioContext ?? window.webkitAudioContext;
  if (!C) return;
  try { ac = new C({ latencyHint: "interactive" }); } catch { return; }
  ac.resume();
  hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  out = ac.createGain(); out.gain.value = quiet ? 0 : 0.85;
  const squash = ac.createDynamicsCompressor(); squash.threshold.value = -12; squash.ratio.value = 5; out.connect(squash).connect(ac.destination);
  // An echo like a wet cave.
  const room = ac.createConvolver(), len = ac.sampleRate * 2.6, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * k); d[i] = low * (1 - k) ** 3; } }
  room.buffer = b; wet = ac.createGain(); wet.gain.value = 0.9; wet.connect(room).connect(out);
  // A low hum that's always there, and a rush that grows with speed.
  drone = ac.createGain(); drone.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 210; lp.Q.value = 3; drone.lp = lp;
  for (const [t, f, g] of [["sawtooth", 55, 0.1], ["sawtooth", 55.3, 0.1], ["sawtooth", 82.6, 0.06], ["sine", 41.2, 0.34], ["triangle", 110.4, 0.05]]) { const o = ac.createOscillator(), k = ac.createGain(); o.type = t; o.frequency.value = f; k.gain.value = g; o.connect(k).connect(lp); o.start(); }
  lp.connect(drone).connect(out);
  const slow = ac.createOscillator(), much = ac.createGain(); slow.frequency.value = 0.09; much.gain.value = 70; slow.connect(much).connect(lp.frequency); slow.start();
  const n = ac.createBufferSource(); n.buffer = hiss; n.loop = true; const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8; bp.frequency.value = 300; wind = ac.createGain(); wind.gain.value = 0; wind.bp = bp; n.connect(bp).connect(wind).connect(out); n.start();
  drone.gain.setTargetAtTime(0.26, at(), 1.5);
}
export const mute = (on) => { quiet = on; if (ac) out.gain.setTargetAtTime(on ? 0 : 0.85, at(), 0.05); };
export const hold = (on) => { if (ac) on ? ac.suspend() : ac.resume(); };
/** How fast you're going, 0 to 1. */
export function rush(k) { if (!ac) return; const t = at(); wind.gain.setTargetAtTime((0.015 + 0.3 * k * k), t, 0.15); wind.bp.frequency.setTargetAtTime(260 + 1500 * k, t, 0.12); drone.lp.frequency.setTargetAtTime(170 + 420 * k, t, 0.2); }

const S = {
  /** The signal jumping to the next gap. */
  hop: (k = 0, loud = 1) => { tone("triangle", 1150 + 420 * (k % 5) * 0.4, 480, 0.11 * loud, 0.002, 0.07, { echo: 0.5, pan: Math.sin(k * 1.7) * 0.25 }); puff("highpass", 5200, 3000, 0.6, 0.05 * loud, 0.001, 0.03, { echo: 0.2 }); },
  /** Far-off cells going off. */
  spit: () => { const p = Math.random() * 1.6 - 0.8; puff("bandpass", 2600 + Math.random() * 3200, 1400, 9, 0.06 + Math.random() * 0.05, 0.001, 0.035, { echo: 0.9, pan: p }); },
  beat: () => { tone("sine", 62, 38, 0.36, 0.008, 0.14, { echo: 0.1 }); tone("sine", 54, 34, 0.24, 0.008, 0.16, { echo: 0.1, when: at() + 0.24 }); },
  charge: (secs) => { tone("sawtooth", 70, 620, 0.1, secs * 0.96, 0.08, { low: 1500, echo: 0.6 }); tone("sine", 140, 1240, 0.09, secs * 0.96, 0.08, { echo: 0.7 }); puff("bandpass", 400, 6000, 1.4, 0.1, secs * 0.96, 0.08, { echo: 0.5 }); },
  fire: () => { tone("sawtooth", 1900, 60, 0.3, 0.002, 0.5, { low: 4200, echo: 0.8 }); tone("sine", 150, 32, 0.8, 0.004, 0.9, { echo: 0.3 }); puff("bandpass", 7000, 350, 0.8, 0.42, 0.002, 0.55, { echo: 0.9 }); },
  whoosh: (pan = 0, long = 0.9) => { puff("bandpass", 240, 1500, 1.1, 0.5, long * 0.5, long * 0.5, { echo: 0.5, pan }); tone("sine", 70, 46, 0.2, long * 0.4, long * 0.6, { echo: 0.2, pan }); },
  pop: (i = 0) => tone("sine", 420 + (i * 137) % 700, 900 + (i * 211) % 900, 0.15, 0.004, 0.09, { echo: 0.9, pan: Math.sin(i * 2.3) * 0.5 }),
  ask: () => { tone("sine", 392, 392, 0.12, 0.01, 0.5, { echo: 0.8 }); tone("sine", 523.3, 523.3, 0.1, 0.01, 0.7, { echo: 0.8, when: at() + 0.13 }); },
  right: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone("triangle", f, f, 0.2, 0.006, 0.55, { echo: 0.8, when: at() + i * 0.075 }); }),
  wrong: () => { tone("triangle", 233, 220, 0.2, 0.01, 0.4, { echo: 0.5 }); tone("triangle", 185, 174, 0.2, 0.01, 0.6, { echo: 0.5, when: at() + 0.17 }); },
  thump: () => { tone("sine", 92, 30, 0.9, 0.006, 0.5, { echo: 0.25 }); puff("lowpass", 900, 120, 0.7, 0.4, 0.004, 0.3, { echo: 0.4 }); },
  pull: () => { puff("bandpass", 160, 420, 5, 0.5, 0.35, 0.7, { echo: 0.3 }); tone("sawtooth", 48, 92, 0.16, 0.4, 0.6, { low: 420, echo: 0.2 }); },
  end: () => [261.6, 392, 523.3, 659.3, 784].forEach((f, i) => { tone("triangle", f, f, 0.12, 0.02, 2.2, { echo: 1, when: at() + i * 0.11 }); }),
};
export const play = (name, ...a) => { if (ac && !quiet && ac.state === "running") S[name](...a); };
Object.assign(S, {
  ouch: () => { tone("sawtooth", 880, 220, 0.12, 0.004, 0.25, { low: 2600, echo: 0.5 }); puff("bandpass", 3200, 900, 2, 0.2, 0.002, 0.18, { echo: 0.4 }); },
  knock: () => { tone("sine", 190, 70, 0.6, 0.002, 0.14, { echo: 0.2 }); puff("lowpass", 2200, 300, 0.7, 0.35, 0.002, 0.07, { echo: 0.2 }); },
  push: (k = 0) => tone("sine", 360 + 70 * k, 520 + 90 * k, 0.16, 0.004, 0.14, { echo: 0.5 }),
  hush: () => tone("sine", 330, 170, 0.18, 0.004, 0.2, { echo: 0.5 }),
  tick: () => tone("triangle", 1300, 1000, 0.07, 0.002, 0.05, { echo: 0.15 }),
  cut: () => { puff("bandpass", 5200, 700, 3, 0.4, 0.002, 0.16, { echo: 0.4 }); tone("sawtooth", 300, 45, 0.22, 0.003, 0.4, { low: 1200, echo: 0.5 }); },
});
