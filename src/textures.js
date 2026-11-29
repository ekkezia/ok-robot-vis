// Procedural canvas textures (no downloads): wood, weave, knit, cardboard, floors, wallpaper.
import * as THREE from 'three';

function make(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);

function woodGrain(g, n, base = [235, 225, 210]) {
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++) { const y = rnd() * n; g.strokeStyle = `rgba(90,60,30,${0.05 + rnd() * 0.12})`; g.lineWidth = 0.5 + rnd() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / 40 + i) * 3 + (rnd() - 0.5) * 2); g.stroke(); }
}
export const tex = {
  wood: make(256, (g, n) => woodGrain(g, n)),
  weave: make(128, (g, n) => { g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 8) for (let x = 0; x < n; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? 'rgba(120,90,50,.28)' : 'rgba(255,255,255,.25)'; g.fillRect(x, y, 8, 8); } }, 2),
  knit: make(128, (g, n) => { g.fillStyle = '#eeeeee'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < n; y += 6) for (let x = 0; x < n; x += 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 5); g.lineTo(x + 6, y); g.stroke(); } }, 2),
  cardboard: make(128, (g, n) => { g.fillStyle = '#e6cf9f'; g.fillRect(0, 0, n, n); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,80,30,${rnd() * 0.08})`; g.fillRect(rnd() * n, rnd() * n, 2, 2); } }),
};
const floorCache = {}, wallCache = {};
export function floorTex(kind) {
  if (floorCache[kind]) return floorCache[kind];
  const t = kind === 'tile' ? make(256, (g, n) => { g.fillStyle = '#f1ece2'; g.fillRect(0, 0, n, n); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#e6dfd0' : '#f5f1e8'; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); } }, 5)
    : kind === 'carpet' ? make(256, (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`; g.fillRect(rnd() * n, rnd() * n, 1.5, 1.5); } }, 4)
    : make(512, (g, n) => { for (let i = 0; i < 8; i++) { const shade = 205 + Math.floor(rnd() * 30); g.fillStyle = `rgb(${shade},${shade - 30},${shade - 70})`; g.fillRect(0, i * 64, n, 64); g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(0, i * 64, n, 2); const off = rnd() * n; g.fillRect(off, i * 64, 2, 64); for (let k = 0; k < 14; k++) { const y = i * 64 + 4 + rnd() * 56; g.strokeStyle = `rgba(90,60,30,${rnd() * 0.12})`; g.beginPath(); g.moveTo(0, y); g.lineTo(n, y + (rnd() - 0.5) * 4); g.stroke(); } } }, 2.5);
  return (floorCache[kind] = t);
}
export function wallTex(kind) {
  if (wallCache[kind]) return wallCache[kind];
  const t = kind === 'stripe' ? make(128, (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < n; x += 32) g.fillRect(x, 0, 14, n); }, 4)
    : kind === 'dots' ? make(128, (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 0; y < n; y += 32) for (let x = (y / 32) % 2 * 16; x < n; x += 32) { g.beginPath(); g.arc(x + 8, y + 8, 4, 0, 7); g.fill(); } }, 4)
    : make(128, (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.03})`; g.fillRect(rnd() * n, rnd() * n, 2, 2); } }, 3);
  return (wallCache[kind] = t);
}
