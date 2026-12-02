// Sound effects, synthesized with the Web Audio API (no audio files). Everything is driven by watching the
// store, so no other component needs to call this: see watch() at the bottom. Mute with the speaker button
// in the stepper or the M key; the choice is remembered in this browser.
import { useEffect, useState } from 'react';
import { useStore } from './store.js';

let ctx = null, master = null, noiseBuf = null;
let muted = (() => { try { return localStorage.getItem('okv-muted') === '1'; } catch { return false; } })();
const subs = new Set();

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.35; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem('okv-muted', v ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(v ? 0 : 0.35, ctx.currentTime, 0.02); if (v) motor(false); subs.forEach(f => f(v)); }

// ---- building blocks ----
function tone(f, dur, { type = 'sine', gain = 0.3, to = null, at = 0, attack = 0.005 } = {}) {
  const c = ac(); if (!c || muted) return; const t0 = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, { freq = 1200, q = 0.8, gain = 0.25, to = null, at = 0, type = 'bandpass' } = {}) {
  const c = ac(); if (!c || muted) return; const t0 = c.currentTime + at;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0); if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(master); s.start(t0); s.stop(t0 + dur + 0.02);
}
const notes = (fs, step, opt) => fs.forEach((f, i) => tone(f, opt?.dur || 0.18, { ...opt, at: (opt?.at || 0) + i * step }));

// ---- the sounds ----
export const SFX = {
  click: () => tone(1800, 0.03, { type: 'triangle', gain: 0.06 }),
  begin: () => notes([523, 659, 784], 0.09, { type: 'triangle', gain: 0.18, dur: 0.35 }),
  recStart: () => { tone(880, 0.09, { gain: 0.2 }); tone(1320, 0.12, { gain: 0.2, at: 0.1 }); },
  shutter: () => noise(0.035, { freq: 3500, q: 1.5, gain: 0.07 }),
  recStop: () => { tone(1320, 0.09, { gain: 0.18 }); tone(880, 0.14, { gain: 0.18, at: 0.1 }); },
  upload: () => { noise(0.9, { freq: 400, to: 3200, q: 2, gain: 0.12 }); tone(440, 0.9, { type: 'sine', gain: 0.05, to: 1200 }); },
  uploaded: () => notes([988, 1319], 0.08, { gain: 0.16, dur: 0.3 }),
  serverStep: () => { tone(660, 0.06, { type: 'square', gain: 0.05 }); tone(990, 0.08, { type: 'square', gain: 0.05, at: 0.07 }); },
  crtOn: () => { // click, mains hum swelling, faint line whine, then four boot blips (match the boot text)
    noise(0.05, { freq: 2000, gain: 0.2 }); tone(55, 0.9, { type: 'sawtooth', gain: 0.08, attack: 0.25 }); tone(110, 0.9, { type: 'sine', gain: 0.06, attack: 0.3 });
    tone(7800, 0.7, { gain: 0.012, attack: 0.2, at: 0.15 }); [0, 1, 2, 3].forEach(i => tone(1200 + i * 120, 0.05, { type: 'square', gain: 0.04, at: 0.55 + i * 0.18 }));
  },
  crtOff: () => { noise(0.35, { freq: 5000, to: 300, gain: 0.18 }); tone(900, 0.3, { type: 'sawtooth', gain: 0.05, to: 60 }); },
  eyesClose: () => noise(0.35, { freq: 900, to: 300, q: 0.6, gain: 0.1, type: 'lowpass' }),
  eyesOpen: () => { noise(0.4, { freq: 300, to: 1600, q: 0.6, gain: 0.1, type: 'lowpass' }); tone(660, 0.25, { gain: 0.05, at: 0.25 }); },
  chip: () => tone(520, 0.12, { type: 'triangle', gain: 0.15, to: 780 }),
  send: () => notes([392, 523, 659], 0.06, { type: 'triangle', gain: 0.15, dur: 0.25 }),
  back: () => noise(0.25, { freq: 2400, to: 500, gain: 0.08 }),
  ping: () => { tone(1480, 0.7, { gain: 0.12 }); tone(1480, 0.7, { gain: 0.05, at: 0.35 }); },
  lookup: () => notes([880, 1175, 1568, 1175], 0.05, { type: 'square', gain: 0.035, dur: 0.06 }),
  stand: () => tone(600, 0.12, { type: 'triangle', gain: 0.12, to: 900 }),
  astar: () => { for (let i = 0; i < 14; i++) tone(1000 + (i % 5) * 140, 0.03, { type: 'square', gain: 0.025, at: i * 0.07 }); },
  stepDone: () => notes([784, 1175], 0.09, { gain: 0.14, dur: 0.28 }),
  grasp: () => { tone(300, 0.8, { type: 'sawtooth', gain: 0.04, to: 520 }); noise(0.06, { freq: 2600, gain: 0.15, at: 0.85 }); tone(180, 0.08, { type: 'square', gain: 0.06, at: 0.86 }); },
  drop: () => { tone(140, 0.25, { gain: 0.25, to: 60 }); noise(0.12, { freq: 500, gain: 0.12 }); },
  success: () => notes([523, 659, 784, 1047], 0.1, { type: 'triangle', gain: 0.18, dur: 0.4 }),
  fail: () => { tone(330, 0.25, { type: 'sawtooth', gain: 0.08, to: 250 }); tone(250, 0.4, { type: 'sawtooth', gain: 0.08, to: 150, at: 0.22 }); },
};

// Motor hum while the robot drives (sawtooth through a lowpass, with a slow wobble).
let motorNodes = null;
function motor(on) {
  const c = on ? ac() : ctx; if (!c) return;
  if (on && !motorNodes && !muted) {
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 72; f.type = 'lowpass'; f.frequency.value = 420; lfo.frequency.value = 3.2; lg.gain.value = 6;
    lfo.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.25);
    o.connect(f).connect(g).connect(master); o.start(); lfo.start(); motorNodes = { o, g, lfo };
  } else if (!on && motorNodes) {
    const { o, g, lfo } = motorNodes; motorNodes = null; g.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); o.stop(c.currentTime + 0.4); lfo.stop(c.currentTime + 0.4);
  }
}

// ---- watch the app and play the right sound ----
const povOf = s => (s.build || s.stage === 'overview' ? 'house' : s.stage === 'server' ? 'server' : s.stage === 'nav' ? 'robot' : 'char');
let started = false;
export function watch() {
  if (started || typeof window === 'undefined') return; started = true;
  const wake = () => ac(); window.addEventListener('pointerdown', wake, { capture: true }); window.addEventListener('keydown', wake, { capture: true });
  // a soft tick on every button press (the canvas and sliders stay silent)
  window.addEventListener('pointerdown', e => { const b = e.target.closest?.('button, a[href]'); if (b && !b.disabled) SFX.click(); }, { capture: true });
  window.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA/.test(e.target.tagName)) setMuted(!muted); });
  let lastFrame = 0;
  useStore.subscribe((s, p) => {
    if (p.welcome && !s.welcome) SFX.begin();
    // perspective transitions: screen powers on / eyes close; Continue → flicker off / eyes open
    if (s.povFx && !p.povFx) { const v = povOf(s); v === 'char' ? SFX.eyesClose() : SFX.crtOn(); }
    if (!s.povFx && p.povFx && s.stage !== 'overview') { const v = povOf(s); v === 'char' ? SFX.eyesOpen() : SFX.crtOff(); }
    // recording and upload
    const rec = x => x.stage === 'scan' && x.scanPhase === 'record';
    if (rec(s) && !rec(p)) { SFX.recStart(); lastFrame = 0; }
    if (rec(s)) { const k = Math.floor((s.scanProgress || 0) * 24); if (k > lastFrame) { lastFrame = k; SFX.shutter(); } }
    if (s.stage === 'scan' && s.scanPhase === 'saved' && rec(p)) SFX.recStop();
    if (s.stage === 'scan' && s.scanPhase === 'uploading' && !(p.stage === 'scan' && p.scanPhase === 'uploading')) SFX.upload();
    if (s.stage === 'server' && p.stage === 'scan' && p.scanPhase === 'uploading') SFX.uploaded();
    if (s.stage === 'server' && p.stage === 'server' && s.serverStep !== p.serverStep) SFX.serverStep();
    // command
    if (s.chip && s.chip !== p.chip) SFX.chip();
    if (s.stage === 'nav' && p.stage === 'command') SFX.send();
    // navigation
    if (s.navIntro && !p.navIntro && !s.povFx) SFX.ping();
    if (s.navIntro && !s.povFx && p.povFx) SFX.ping();
    const ph = s.stage === 'nav' ? s.nav?.phase : null, pph = p.stage === 'nav' ? p.nav?.phase : null;
    if (ph && ph !== pph) ({ retrieve: SFX.lookup, stand: SFX.stand, astar: SFX.astar, grasp: SFX.grasp, drop: SFX.drop })[ph]?.();
    motor(s.stage === 'nav' && !s.navGate && (ph === 'drive' || ph === 'face'));
    if (s.navGate && !p.navGate) SFX.stepDone();
    if (s.stage === 'result' && p.stage !== 'result') (s.result?.ok ? SFX.success : SFX.fail)();
    // jumping back with the stepper
    const order = ['overview', 'enter', 'scan', 'server', 'command', 'nav', 'result'];
    if (order.indexOf(s.stage) < order.indexOf(p.stage) && s.stage !== 'overview' && !(p.stage === 'result' && s.stage === 'command')) SFX.back();
  });
}

// Speaker button (placed in the stepper).
export function SoundToggle() {
  const [m, setM] = useState(muted); useEffect(() => { subs.add(setM); return () => subs.delete(setM); }, []);
  return <button className="sfx-toggle" onClick={() => setMuted(!m)} aria-pressed={!m} aria-label={m ? 'Sound off (press M to toggle)' : 'Sound on (press M to toggle)'} title={m ? 'Sound off · M' : 'Sound on · M'}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />{m ? <path d="M17 9l5 6M22 9l-5 6" /> : <><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></>}</svg>
  </button>;
}
