// Simulated OK-Robot pipeline. Perception outputs are generated from ground truth + noise,
// in the same shape the real OWL-ViT / SAM / CLIP pipeline will produce later.
import * as THREE from 'three';
import { ROOMS, ROOM_W, ROOM_D, EXTRA_DEFS } from '../data/rooms.js';
import { SCANNET200 } from '../data/catalog.js';
const VOCAB = new Set(SCANNET200);
const TO_VOCAB = { mug: 'cup', pot: 'container', kettle: 'coffee kettle', remote: 'object' };
export const toVocab = l => (VOCAB.has(l) ? l : TO_VOCAB[l] || 'object');

// Linear depth encoding used by the keyframe depth pass: 255 = near, 0 = far/none.
export const DEPTH_RANGE = { near: 0.1, far: 6 }; // the studio is 7 × 5.5 m
export const depthAt = (raw, x, y) => { const v = raw[y * IMG_W + x] / 255; return v > 0.004 ? DEPTH_RANGE.near + (1 - v) * (DEPTH_RANGE.far - DEPTH_RANGE.near) : null; };
export const VOXEL = 0.05, CELL = 0.10, INFLATE = 0.20, ROBOT_H = 1.2, EMB_D = 48;

// ---------- seeded random ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- room layout with clutter ----------
export function getRoom(id) { return ROOMS.find(r => r.id === id); }

export function layoutRoom(roomId, clutter, seed) {
  const room = getRoom(roomId);
  const R = rng(hashStr(roomId) ^ (seed * 7919));
  const c = clutter / 100;
  const items = [];
  let n = 0;
  for (const f of room.furniture) {
    const [w, h, d] = f.size;
    const rotated = f.rot ? true : false;
    const sx = rotated ? d : w, sz = rotated ? w : d;
    const y0 = f.y ?? 0;
    items.push({ id: `f${n++}`, label: f.label, kind: 'furniture', color: f.color, shape: 'box', size: [sx, h, sz], pos: [f.pos[0], y0 + h / 2, f.pos[1]], surface: !!f.surface, container: !!f.container, top: y0 + h });
  }
  const surfaces = items.filter(i => i.surface);
  const surfaceByLabel = l => surfaces.filter(s => s.label === l);
  const placeOn = (obj, surf) => {
    for (let t = 0; t < 12; t++) {
      const [sw, , sd] = surf.size, [ow, oh, od] = obj.size;
      const x = surf.pos[0] + (R() - 0.5) * Math.max(0, sw - ow - 0.06);
      const z = surf.pos[2] + (R() - 0.5) * Math.max(0, sd - od - 0.06);
      const y = surf.top + oh / 2;
      const clash = items.some(i => i.kind !== 'furniture' && Math.abs(i.pos[0] - x) < (i.size[0] + ow) / 2 && Math.abs(i.pos[2] - z) < (i.size[2] + od) / 2 && Math.abs(i.pos[1] - y) < 0.2);
      if (!clash || t === 11) return [x, y, z];
    }
  };
  const placeFloor = (obj) => {
    for (let t = 0; t < 30; t++) {
      const x = 0.4 + R() * (ROOM_W - 0.8), z = 0.4 + R() * (ROOM_D - 0.8);
      const clash = items.some(i => Math.abs(i.pos[0] - x) < (i.size[0] + obj.size[0]) / 2 + 0.05 && Math.abs(i.pos[2] - z) < (i.size[2] + obj.size[2]) / 2 + 0.05);
      const nearChar = Math.hypot(x - room.character.pos[0], z - room.character.pos[1]) < 0.5 || Math.hypot(x - room.dock[0], z - room.dock[1]) < 0.6;
      if (!clash && !nearChar) return [x, obj.size[1] / 2, z];
    }
    return null;
  };
  const addObj = (label, def, home, isExtra) => {
    const [w, h, d, color, shape] = def;
    const obj = { id: `o${n++}`, label, kind: 'object', color, shape, size: [w, h, d], extra: isExtra, on: null };
    let target = home;
    const displaced = R() < c * 0.75;
    if (displaced || !target) target = R() < 0.25 + c * 0.35 ? 'floor' : surfaces[Math.floor(R() * surfaces.length)].label;
    let pos = null;
    if (target === 'floor') { pos = placeFloor(obj); obj.on = 'floor'; }
    else { const s = surfaceByLabel(target); const surf = s[Math.floor(R() * s.length)] || surfaces[0]; pos = placeOn(obj, surf); obj.on = surf.label; }
    if (!pos) { const surf = surfaces[Math.floor(R() * surfaces.length)]; pos = placeOn(obj, surf); obj.on = surf.label; }
    obj.pos = pos; items.push(obj);
  };
  for (const o of room.objects) addObj(o.label, [...o.size, o.color, o.shape], o.home, false);
  const nExtra = Math.round(c * room.extras.length);
  const pool = [...room.extras];
  for (let i = 0; i < nExtra; i++) { const l = pool.splice(Math.floor(R() * pool.length), 1)[0]; addObj(l, EXTRA_DEFS[l], null, true); }
  return items;
}

// ---------- simulated CLIP space ----------
const GROUPS = {
  drink: ['mug', 'cup', 'bottle', 'kettle'], cuplike: ['mug', 'cup'], dish: ['bowl', 'plate', 'pot'],
  textile: ['pillow', 'blanket', 'clothes', 'towel'], seat: ['couch', 'armchair', 'chair', 'office chair'],
  table: ['table', 'coffee table', 'desk', 'kitchen counter', 'nightstand', 'tv stand'],
  container: ['sink', 'dish rack', 'laundry hamper', 'storage bin', 'trash can', 'basket', 'box', 'bag'],
  storage: ['bookshelf', 'shelf', 'wardrobe', 'file cabinet', 'refrigerator'],
  electronic: ['monitor', 'laptop', 'keyboard', 'mouse', 'remote', 'headphones'], paper: ['book', 'paper', 'paper towel roll'],
  carry: ['backpack', 'bag', 'shoe'], appliance: ['stove', 'refrigerator', 'kettle'], green: ['plant'], sleep: ['bed', 'pillow', 'blanket'],
};
const vecCache = {};
function randUnit(seedStr) { const R = rng(hashStr(seedStr)); const v = Array.from({ length: EMB_D }, () => R() * 2 - 1); return norm(v); }
export function norm(v) { const m = Math.hypot(...v) || 1; return v.map(x => x / m); }
export function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
export function embed(label) {
  if (vecCache[label]) return vecCache[label];
  const v = randUnit('label:' + label).map(x => x * 0.55);
  for (const [g, ls] of Object.entries(GROUPS)) if (ls.includes(label)) { const gv = randUnit('group:' + g); for (let i = 0; i < EMB_D; i++) v[i] += gv[i] * (g === 'cuplike' ? 0.75 : 0.6); }
  return (vecCache[label] = norm(v));
}
export const CONFUSE = { mug: ['cup'], cup: ['mug'], couch: ['armchair'], armchair: ['couch'], bowl: ['plate'], pillow: ['blanket'], blanket: ['pillow'], book: ['paper'], clothes: ['towel'], bottle: ['cup'], backpack: ['bag'] };

// ---------- scan keyframes (poses) ----------
export const KF = 24, IMG_W = 320, IMG_H = 240, FOV = 70;
export function makeCamera(pos, yaw) {
  const cam = new THREE.PerspectiveCamera(FOV, IMG_W / IMG_H, 0.05, 20);
  cam.position.set(pos[0], 1.5, pos[1]);
  cam.rotation.order = 'YXZ'; cam.rotation.set(-0.32, yaw, 0);
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
}
export function keyframePoses(room) { return Array.from({ length: KF }, (_, i) => ({ id: `kf_${String(i).padStart(2, '0')}`, yaw: room.character.yaw + (i / KF) * Math.PI * 2 })); }

function rayBox(o, d, it) {
  const mn = [it.pos[0] - it.size[0] / 2, it.pos[1] - it.size[1] / 2, it.pos[2] - it.size[2] / 2];
  const mx = [it.pos[0] + it.size[0] / 2, it.pos[1] + it.size[1] / 2, it.pos[2] + it.size[2] / 2];
  let t0 = 0, t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < mn[k] || o[k] > mx[k]) return Infinity; continue; }
    let a = (mn[k] - o[k]) / d[k], b = (mx[k] - o[k]) / d[k]; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity;
  }
  return t0;
}
function corners(it) { const [x, y, z] = it.pos, [w, h, d] = it.size; const out = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) out.push(new THREE.Vector3(x + a * w / 2, y + b * h / 2, z + c * d / 2)); return out; }

// ---------- OWL-ViT (sim) + SAM (sim) ----------
export function detect(roomId, items, clutter, seed, camPos) {
  const room = getRoom(roomId); camPos = camPos || room.character.pos; const R = rng(hashStr('det' + roomId) ^ seed);
  const c = clutter / 100; const frames = [];
  for (const kf of keyframePoses(room)) {
    const cam = makeCamera(camPos, kf.yaw); const o = cam.position.toArray();
    const dets = [];
    for (const it of items) {
      // visibility from 5 sample points
      const samples = [new THREE.Vector3(...it.pos), ...corners(it).filter((_, i) => i % 2 === 1)];
      let vis = 0, inView = 0; const xs = [], ys = [];
      for (const p of corners(it)) { const q = p.clone().project(cam); if (q.z < 1 && q.z > -1) { xs.push(q.x); ys.push(q.y); } }
      for (const p of samples) {
        const q = p.clone().project(cam); if (q.z >= 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue; inView++;
        const d = p.clone().sub(cam.position); const dist = d.length(); d.normalize();
        const blocked = items.some(other => other !== it && rayBox(o, d.toArray(), other) < dist - 0.03);
        if (!blocked) vis++;
      }
      if (!inView || xs.length < 2) continue;
      const v = vis / samples.length; if (v <= 0) continue;
      const x1 = Math.max(0, (Math.min(...xs) + 1) / 2 * IMG_W), x2 = Math.min(IMG_W, (Math.max(...xs) + 1) / 2 * IMG_W);
      const y1 = Math.max(0, (1 - Math.max(...ys)) / 2 * IMG_H), y2 = Math.min(IMG_H, (1 - Math.min(...ys)) / 2 * IMG_H);
      if (x2 - x1 < 4 || y2 - y1 < 4) continue;
      const area = (x2 - x1) * (y2 - y1) / (IMG_W * IMG_H);
      const pDet = Math.min(0.97, 0.45 + v * 0.5 + Math.min(area * 3, 0.2) - c * 0.18);
      if (R() > pDet) continue;
      let seen = it.label;  // what the pixels look like (drives the CLIP image vector)
      if (CONFUSE[seen] && R() < 0.06 + c * 0.22 * (1 - v * 0.5)) seen = CONFUSE[seen][0];
      const label = toVocab(seen); // OWL-ViT can only answer with one of the 200 ScanNet200 queries
      const score = +(Math.min(0.97, 0.3 + v * 0.45 + R() * 0.2 - c * 0.08)).toFixed(2);
      dets.push({ id: `${kf.id}_d${dets.length}`, label, clipLabel: seen, trueId: it.id, score, box: [x1, y1, x2, y2].map(Math.round), vis: +v.toFixed(2), shape: it.shape });
    }
    frames.push({ ...kf, detections: dets });
  }
  return frames;
}

// ---------- VoxelMap (back-projection) ----------
export function buildVoxelMap(frames, items) {
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const vox = new Map();
  const add = (x, y, z, e, w, label) => {
    const key = `${Math.floor(x / VOXEL)},${Math.floor(y / VOXEL)},${Math.floor(z / VOXEL)}`;
    let v = vox.get(key);
    if (!v) { v = { i: Math.floor(x / VOXEL), j: Math.floor(y / VOXEL), k: Math.floor(z / VOXEL), e: new Array(EMB_D).fill(0), w: 0, n: 0, labels: {} }; vox.set(key, v); }
    v.n++;
    for (let n = 0; n < EMB_D; n++) v.e[n] += e[n] * w; v.w += w; v.labels[label] = (v.labels[label] || 0) + w;
  };
  for (const f of frames) for (const d of f.detections) {
    const it = byId[d.trueId]; if (!it) continue; const e = embed(d.clipLabel || d.label);
    const [w, h, dd] = it.size, [cx, cy, cz] = it.pos;
    const step = Math.max(VOXEL, Math.sqrt(w * dd / 220));
    for (let x = -w / 2; x <= w / 2 + 1e-6; x += step) for (let z = -dd / 2; z <= dd / 2 + 1e-6; z += step) add(cx + x, cy + h / 2 - 0.01, cz + z, e, d.score, d.label);
    const sstep = Math.max(VOXEL, h / 8);
    for (let y = -h / 2; y <= h / 2; y += sstep) { for (let x = -w / 2; x <= w / 2; x += step * 2) { add(cx + x, cy + y, cz - dd / 2, e, d.score * 0.6, d.label); add(cx + x, cy + y, cz + dd / 2, e, d.score * 0.6, d.label); } for (let z = -dd / 2; z <= dd / 2; z += step * 2) { add(cx - w / 2, cy + y, cz + z, e, d.score * 0.6, d.label); add(cx + w / 2, cy + y, cz + z, e, d.score * 0.6, d.label); } }
  }
  const out = [];
  for (const v of vox.values()) { const top = Object.entries(v.labels).sort((a, b) => b[1] - a[1])[0][0]; out.push({ i: v.i, j: v.j, k: v.k, e: norm(v.e), w: +v.w.toFixed(3), n: v.n, label: top }); }
  return out;
}

// ---------- obstacle grid ----------
export const GW = Math.round(ROOM_W / CELL), GD = Math.round(ROOM_D / CELL);
export function obstacleGrid(voxels) {
  const g = new Uint8Array(GW * GD);
  for (const v of voxels) { const y = (v.j + 0.5) * VOXEL; if (y < 0.03 || y > ROBOT_H) continue; const gx = Math.floor((v.i + 0.5) * VOXEL / CELL), gz = Math.floor((v.k + 0.5) * VOXEL / CELL); if (gx >= 0 && gz >= 0 && gx < GW && gz < GD) g[gz * GW + gx] = 1; }
  for (let x = 0; x < GW; x++) { g[x] = 1; g[(GD - 1) * GW + x] = 1; } for (let z = 0; z < GD; z++) { g[z * GW] = 1; g[z * GW + GW - 1] = 1; }
  return g;
}
export function inflate(g) {
  const r = Math.round(INFLATE / CELL), out = new Uint8Array(g.length);
  for (let z = 0; z < GD; z++) for (let x = 0; x < GW; x++) { if (!g[z * GW + x]) continue; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dz * dz > r * r) continue; const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < GW && Z < GD) out[Z * GW + X] = 1; } }
  return out;
}

// ---------- retrieval ----------
export function voxCenter(v) { return [(v.i + 0.5) * VOXEL, (v.j + 0.5) * VOXEL, (v.k + 0.5) * VOXEL]; }
export function scoreVoxels(voxels, label) { const q = embed(label); return voxels.map(v => dot(v.e, q)); }
export function retrieve(voxels, a, b) {
  const sa = scoreVoxels(voxels, a);
  const idxA = sa.map((s, i) => [s, i]).sort((x, y) => y[0] - x[0]).slice(0, 10).map(p => p[1]);
  let chosen = idxA[0], idxB = [];
  if (b && b !== 'floor') {
    const sb = scoreVoxels(voxels, b);
    idxB = sb.map((s, i) => [s, i]).sort((x, y) => y[0] - x[0]).slice(0, 50).map(p => p[1]);
    let best = Infinity;
    for (const ia of idxA) { const pa = voxCenter(voxels[ia]); for (const ib of idxB) { const pb = voxCenter(voxels[ib]); const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]); if (d < best) { best = d; chosen = ia; } } }
  } else if (b === 'floor') {
    let low = Infinity; for (const ia of idxA) { const y = voxCenter(voxels[ia])[1]; if (y < low) { low = y; chosen = ia; } }
  }
  return { chosen, idxA, idxB, scoresA: sa };
}
export function retrieveTarget(voxels, c) { const s = scoreVoxels(voxels, c); let bi = 0; s.forEach((x, i) => { if (x > s[bi]) bi = i; }); return { chosen: bi, scores: s }; }

// ---------- reachability + standing spot (paper formula s = s1 + 8*s2 + 8*s3) ----------
export function reachable(infl, start) {
  const seen = new Uint8Array(GW * GD); if (!start) return seen; const q = [start]; seen[start[1] * GW + start[0]] = 1;
  while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= GW || Z >= GD) continue; const k = Z * GW + X; if (seen[k] || infl[k]) continue; seen[k] = 1; q.push([X, Z]); } }
  return seen;
}
// Distance (cm) from every cell to the nearest raw obstacle cell, capped at 60 cm.
export function obstacleDist(raw) {
  const out = new Float32Array(GW * GD).fill(60), R = 6;
  for (let z = 0; z < GD; z++) for (let x = 0; x < GW; x++) { if (!raw[z * GW + x]) continue;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= GW || Z >= GD) continue; const d = Math.hypot(dx, dz) * CELL * 100; if (d < out[Z * GW + X]) out[Z * GW + X] = d; } }
  return out;
}
// Paper's s3 (Sec. II-A): 1/dist to nearest obstacle when within 30, else 0. Units read as cm.
export const s3Of = (dcm) => (dcm <= 30 ? 1 / Math.max(dcm, 1) : 0);

// Standing spot, OK-Robot Sec. II-A: s = s1 + 8*s2 + 8*s3, with
// s1 = |x - x_o|, s2 = 40 - min(|x - x_o|, 40), s3 as above. Distances in cm.
export function standingSpot(infl, raw, target, reach) {
  const tx = target[0] / CELL, tz = target[2] / CELL; const scores = new Float32Array(GW * GD).fill(NaN); let best = null, bestS = Infinity, info = null;
  const dob = obstacleDist(raw);
  for (let z = 0; z < GD; z++) for (let x = 0; x < GW; x++) {
    if (infl[z * GW + x] || (reach && !reach[z * GW + x])) continue; const d = Math.hypot(x + 0.5 - tx, z + 0.5 - tz) * CELL * 100; if (d > 120) continue;
    const s1 = d, s2 = 40 - Math.min(d, 40), s3 = s3Of(dob[z * GW + x]); const s = s1 + 8 * s2 + 8 * s3;
    scores[z * GW + x] = s; if (s < bestS) { bestS = s; best = [x, z]; info = { d, dobs: dob[z * GW + x], s1, s2, s3, s }; }
  }
  return { best, scores, info };
}

// ---------- A* ----------
// A* on the inflated grid. Step cost = length + LAMBDA * s3(next cell), as the paper adds s3 to node costs
// so paths keep away from furniture (the paper does not give the weight; LAMBDA is ours).
export const LAMBDA = 10;
export function astar(infl, start, goal, raw) {
  const dob = raw ? obstacleDist(raw) : null;
  const key = (x, z) => z * GW + x; const H = (x, z) => Math.hypot(x - goal[0], z - goal[1]);
  const g = new Float32Array(GW * GD).fill(Infinity), came = new Int32Array(GW * GD).fill(-1), closed = new Uint8Array(GW * GD);
  const open = [[H(...start), start[0], start[1]]]; g[key(...start)] = 0; const order = [];
  const free = (x, z) => x >= 0 && z >= 0 && x < GW && z < GD && !infl[key(x, z)];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [, x, z] = open.shift(); const k = key(x, z); if (closed[k]) continue; closed[k] = 1; order.push(k);
    if (x === goal[0] && z === goal[1]) { const path = []; let c = k; while (c !== -1) { path.push([c % GW, Math.floor(c / GW)]); c = came[c]; } return { path: path.reverse(), order, cost: g[k] }; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const X = x + dx, Z = z + dz; if (!free(X, Z)) continue; if (dx && dz && (!free(x + dx, z) || !free(x, z + dz))) continue;
      const nk = key(X, Z); const ng = g[k] + Math.hypot(dx, dz) + (dob ? LAMBDA * s3Of(dob[nk]) : 0); if (ng < g[nk]) { g[nk] = ng; came[nk] = k; open.push([ng + H(X, Z), X, Z]); }
    }
    if (order.length > 6000) break;
  }
  return { path: null, order };
}
export function nearestFree(infl, x, z) { let best = null, bd = Infinity; for (let Z = 0; Z < GD; Z++) for (let X = 0; X < GW; X++) if (!infl[Z * GW + X]) { const d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; best = [X, Z]; } } return best; }

// nearest ground-truth object to a world point
// the object the user means: label A, closest to reference B (ground truth)
export function intendedItem(items, a, b) {
  const as = items.filter(i => i.kind === 'object' && i.label === a); if (!as.length) return null;
  if (b === 'floor') return as.find(i => i.on === 'floor') || as[0];
  const bs = items.filter(i => i.label === b); if (!bs.length) return as[0];
  let best = as[0], bd = Infinity; for (const x of as) for (const y of bs) { const d = Math.hypot(x.pos[0] - y.pos[0], x.pos[2] - y.pos[2]); if (d < bd) { bd = d; best = x; } } return best;
}
export function nearestItem(items, p, onlyObjects = true) { let best = null, bd = Infinity; for (const it of items) { if (onlyObjects && it.kind !== 'object') continue; const d = Math.hypot(it.pos[0] - p[0], it.pos[1] - p[1], it.pos[2] - p[2]); if (d < bd) { bd = d; best = it; } } return { item: best, dist: bd }; }

const PAL = ['#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#bcf60c', '#fabebe', '#008080', '#e6beff', '#9a6324', '#fffac8', '#800000', '#aaffc3', '#808000', '#ffd8b1', '#000075', '#a9a9a9'];
export function labelColor(l) { return PAL[hashStr(l) % PAL.length]; }

// ---------- grasp & drop (simulated AnyGrasp + LangSam, paper's selection rules) ----------
// Robot frame used below: x forward, y left, z up, origin under the robot, floor at z = 0.
export function toRobotFrame(p, robot) { const dx = p[0] - robot.x, dz = p[2] - robot.z; const f = [-Math.sin(robot.yaw), -Math.cos(robot.yaw)], l = [-Math.cos(robot.yaw), Math.sin(robot.yaw)]; return [dx * f[0] + dz * f[1], dx * l[0] + dz * l[1], p[1]]; }

// AnyGrasp stand-in: geometry-only proposals on every object near the target (it does not know the query).
// Each grasp g = (p, a, w, S); theta = angle between grasp normal and floor normal (0 = flat, horizontal grasp).
export function proposeGrasps(items, target, robot, seed = 1) {
  const R = rng(hashStr(target.id) ^ (seed * 131)); const out = [];
  const near = items.filter(i => i.kind !== 'furniture' && Math.hypot(i.pos[0] - target.pos[0], i.pos[2] - target.pos[2]) < 0.9);
  for (const it of near) {
    const n = it.id === target.id ? 7 : 2 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const side = R() < 0.6; // side (horizontal) or top-down approach
      const theta = side ? R() * 0.35 : 0.9 + R() * 0.67;
      const yaw = robot.yaw + (R() - 0.5) * 1.2; const dirH = [-Math.sin(yaw), -Math.cos(yaw)];
      const a = side ? [dirH[0], -0.15, dirH[1]] : [dirH[0] * 0.25, -1, dirH[1] * 0.25]; const L = Math.hypot(...a); a.forEach((v, i) => (a[i] = v / L));
      const p = [it.pos[0] + (R() - 0.5) * it.size[0] * 0.5, it.pos[1] + (side ? (R() - 0.3) * it.size[1] * 0.4 : it.size[1] / 2 - 0.01), it.pos[2] + (R() - 0.5) * it.size[2] * 0.5];
      const S0 = 0.35 + R() * 0.6; out.push({ itemId: it.id, p, a, w: Math.min(0.1, Math.min(it.size[0], it.size[2]) + 0.01), S: S0, theta, final: S0 - theta ** 4 / 10 });
    }
  }
  return out;
}
// Approach waypoints <p - 0.2a, p - 0.08a, p - 0.04a, p> (Sec. II-B).
export const approachPath = (g) => [0.2, 0.08, 0.04, 0].map(k => g.p.map((v, i) => v - k * g.a[i]));

// Drop heuristic (Sec. II-C): points of C in the robot frame, medians x_m, y_m,
// z_max = 0.2 + max{ z : 0 <= x <= x_m, |y - y_m| < 0.1 }.
export function dropPoint(item, robot, seed = 1) {
  const R = rng(hashStr(item.id) ^ (seed * 977)); const P = []; const [w, h, d] = item.size; const top = item.pos[1] + h / 2;
  for (let k = 0; k < 220; k++) { const u = R() - 0.5, v = R() - 0.5; const onTop = !item.container || R() < 0.35; const p = [item.pos[0] + u * w, onTop ? top - (item.container ? 0 : 0) : item.pos[1] + (R() - 0.5) * h, item.pos[2] + v * d];
    if (item.container && !onTop) { if (R() < 0.5) p[0] = item.pos[0] + Math.sign(u || 1) * w / 2; else p[2] = item.pos[2] + Math.sign(v || 1) * d / 2; }
    P.push(toRobotFrame(p, robot)); }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const xm = med(P.map(p => p[0])), ym = med(P.map(p => p[1]));
  const strip = P.filter(p => p[0] >= 0 && p[0] <= xm && Math.abs(p[1] - ym) < 0.1);
  const zmax = 0.2 + (strip.length ? Math.max(...strip.map(p => p[2])) : top);
  return { P, xm, ym, zmax, strip: strip.length };
}
