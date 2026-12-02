import { create } from 'zustand';
import { ROOMS, DIALOGUE, ROOM_W, ROOM_D } from './data/rooms.js';
import * as S from './sim/sim.js';

export const STAGES = [
  ['overview', 'House'], ['enter', 'Meet'], ['scan', 'Scan'], ['upload', 'Upload'],
  ['server', 'Server'], ['command', 'Command'], ['nav', 'Navigate'], ['result', 'Result'],
];
export const SERVER_STEPS = ['detect', 'segment', 'embed', 'voxel', 'obstacle'];
if (typeof window !== 'undefined') window.__live = null;
export const live = { robot: {}, carry: null, carryPos: null, yaw: 0, pitch: -0.15, charPos: {}, pan: [0, 0], ghost: null, anchors: {} };

// ---- per-room edits from Build Mode, merged over the seeded clutter layout ----
export const edits = {}; // roomId -> { added: [], removed: {}, moved: {} }
let uid = 0;
const layoutCache = {}, mergedCache = {};
if (typeof window !== 'undefined') window.__live = live;
export function getItems(roomId, clutter, seed) {
  const k = `${roomId}-${clutter}-${seed}`;
  const base = layoutCache[k] || (layoutCache[k] = S.layoutRoom(roomId, clutter, seed));
  const e = edits[roomId]; if (!e) return base;
  const mk = k + '#' + e.ver; if (mergedCache[mk]) return mergedCache[mk];
  let items = base.filter(i => !e.removed[i.id]).map(i => (e.moved[i.id] ? { ...i, ...e.moved[i.id] } : i)).concat(e.added);
  const surfaces = items.filter(i => i.surface);
  items = items.map(i => { // drop unsupported objects to the floor
    if (i.kind !== 'object') return i; const bottom = i.pos[1] - i.size[1] / 2; if (bottom < 0.05) return i;
    const ok = surfaces.some(sf => Math.abs(sf.top - bottom) < 0.06 && Math.abs(sf.pos[0] - i.pos[0]) < sf.size[0] / 2 + 0.02 && Math.abs(sf.pos[2] - i.pos[2]) < sf.size[2] / 2 + 0.02);
    return ok ? i : { ...i, pos: [i.pos[0], i.size[1] / 2, i.pos[2]], on: 'floor' };
  });
  return (mergedCache[mk] = items);
}
export const roomById = id => ROOMS.find(r => r.id === id);
export const charPos = r => live.charPos[r.id] || r.character.pos;

// Suggested commands: the room's own, if those objects still exist, plus ones built from what users placed.
export function chipsFor(room, items) {
  const has = l => items.some(i => i.label === l);
  // Story goals, rewritten to where A really is now (clutter moves things); dropped if A is missing or already at C.
  const out = (room.chips || []).filter(c => has(c.a) && has(c.c)).map(c => {
    const objs = items.filter(i => i.label === c.a); const o = objs.find(i => i.on === c.b) || objs.find(i => i.on !== c.c) || objs[0];
    return { ...c, b: o.on || 'floor' };
  }).filter(c => c.b !== c.c);
  const objs = items.filter(i => i.kind === 'object').sort((a, b) => (b.user ? 1 : 0) - (a.user ? 1 : 0));
  const targets = items.filter(i => i.container || (i.surface && i.kind === 'furniture'));
  for (const o of objs) {
    if (out.length >= 4) break; const b = o.on || 'floor';
    const t = targets.find(x => x.label !== b && x.label !== o.label && (x.container || o.user)) || targets.find(x => x.label !== b && x.label !== o.label);
    if (!t) continue; const chip = { a: o.label, b, c: t.label, auto: true };
    if (!out.some(c => c.a === chip.a && c.c === chip.c)) out.push(chip);
  }
  return out.slice(0, 4);
}

const SLOTS = [[10.8, 0], [10.8, 4.4], [0, 8.8], [5.4, 8.8], [10.8, 8.8]];
const PALETTE = [{ floor: '#d8c3a0', wall: '#f3e7d3' }, { floor: '#b5c7d9', wall: '#e3edf5' }, { floor: '#c9d6b3', wall: '#eef3e3' }, { floor: '#d9b8b8', wall: '#f5e6e6' }, { floor: '#c4bcd6', wall: '#ece8f5' }];

export const useStore = create((set, get) => ({
  navView: 'cam', setNavView: (v) => set({ navView: v }), // 'cam' = robot head camera, 'orbit' = free orbit around the robot
  navGate: null, navIntro: false, navSeg: null, // navigation pauses between steps (see NavDriver in Scene.jsx)
  navNext: () => { live.navCmd = 'next'; }, navBack: () => { live.navCmd = 'back'; },
  ocKey: null, ocManual: 0, // which overlay card set is showing (shared so the server's arrow can step it)
  povFx: false, // a perspective-change transition is playing: overlays and the POV badge wait for it
  welcome: true, closeWelcome: () => set({ welcome: false }), openWelcome: () => set({ welcome: true }),
  stage: 'overview', roomId: null, roomsVer: 0, editVer: 0,
  clutter: Object.fromEntries(ROOMS.map(r => [r.id, 35])), seed: Object.fromEntries(ROOMS.map(r => [r.id, 1])),
  scan: null, scanProgress: 0, serverStep: 'detect',
  chip: null, retrieval: null, nav: null, result: null,
  uploading: false, transcript: '', listening: false,
  stalePrompt: false, useOldMap: false,
  mapFull: false, sheet: 'half', sidebarOpen: true,
  build: null, // { roomId, placing, rot, selected, from }
  portraits: {},
  viewFrame: 0, viewCrop: null, // what the server panels currently show (read by overlay card readouts)
  concept: null, // id from src/concepts/index.js, shown as an overlay
  openConcept: (id) => set({ concept: id }), closeConcept: () => set({ concept: null }),

  enterRoom: (roomId) => { set({ roomId, stage: 'enter', chip: null, retrieval: null, nav: null, result: null, build: null }); const r = roomById(roomId); live.yaw = r.character.yaw; live.pitch = -0.15; },
  toOverview: () => set({ stage: 'overview', roomId: null, nav: null, chip: null, retrieval: null, result: null, mapFull: false, build: null }),
  markStale: (rid) => { const { scan } = get(); if (scan && scan.roomId === rid) set({ stalePrompt: true, useOldMap: false }); },
  setClutter: (v) => { const { roomId, clutter } = get(); set({ clutter: { ...clutter, [roomId]: v } }); get().markStale(roomId); },
  shuffle: () => { const { roomId, seed } = get(); set({ seed: { ...seed, [roomId]: seed[roomId] + 1 } }); get().markStale(roomId); },
  startScan: () => set({ stage: 'scan', scanProgress: 0, stalePrompt: false, useOldMap: false }),
  finishScan: (images) => {
    const { roomId, clutter, seed } = get(); const c = clutter[roomId], sd = seed[roomId]; const r = roomById(roomId); const cp = [...charPos(r)];
    const items = getItems(roomId, c, sd);
    const frames = S.detect(roomId, items, c, sd, cp);
    const voxels = S.buildVoxelMap(frames, items);
    const raw = S.obstacleGrid(voxels), infl = S.inflate(raw);
    set({ scan: { roomId, clutter: c, seed: sd, items, frames, images, voxels, raw, infl, camPos: cp }, stage: 'upload', uploading: false });
  },
  toServer: () => set({ stage: 'server', serverStep: 'detect' }),
  setServerStep: (s) => set({ serverStep: s }),
  toCommand: () => {
    set({ stage: 'command', chip: null, retrieval: null, nav: null, result: null, transcript: '', listening: false });
    const r = roomById(get().roomId); const p = charPos(r); const rb = live.robot[r.id] || { x: r.dock[0], z: r.dock[1] };
    live.yaw = Math.atan2(-(rb.x - p[0]), -(rb.z - p[1])); live.pitch = -0.28; // face the robot before talking to it
  },
  pickChip: (chip) => {
    const { scan } = get(); if (!scan) return;
    const r = S.retrieve(scan.voxels, chip.a, chip.b); const t = S.retrieveTarget(scan.voxels, chip.c);
    set({ chip, retrieval: { ...r, target: t.chosen } });
  },
  go: () => set({ stage: 'nav', nav: { phase: 'start' }, navView: 'cam' }),
  setNav: (patch) => set({ nav: { ...get().nav, ...patch } }),
  finish: (result) => set({ stage: 'result', result }),
  // Stepper: which steps can be jumped to right now, and the jump itself (back to any earlier step).
  canGo: (k) => {
    const { stage, roomId, scan, chip, build } = get(); if (build) return false;
    const i = STAGES.findIndex(x => x[0] === k), cur = STAGES.findIndex(x => x[0] === stage);
    if (i >= cur) return false; if (k === 'overview') return true; if (!roomId) return false;
    if (k === 'enter' || k === 'scan') return true;
    const has = scan && scan.roomId === roomId; if (!has) return false;
    return k === 'nav' ? !!chip : true;
  },
  goStage: (k) => {
    const g = get(); if (!g.canGo(k)) return;
    const resetRobot = () => { live.robot[g.roomId] = null; live.carry = null; live.carryPos = null; live.grasp = null; live.dropZ = null; useStore.setState({ navProg: 0 }); };
    set({ mapFull: false, stalePrompt: false });
    if (k === 'overview') return g.toOverview();
    if (k === 'enter') { resetRobot(); return g.enterRoom(g.roomId); }
    if (k === 'scan') { resetRobot(); return g.startScan(); }
    if (k === 'upload') { resetRobot(); return set({ stage: 'upload', uploading: false, nav: null, result: null }); }
    if (k === 'server') { resetRobot(); return set({ stage: 'server', serverStep: 'detect', nav: null, result: null }); }
    if (k === 'command') { resetRobot(); return g.toCommand(); }
    if (k === 'nav') { resetRobot(); return set({ stage: 'nav', nav: { phase: 'start' }, result: null }); }
  },
  setUseOldMap: (v) => set({ useOldMap: v, stalePrompt: false }),
  setMapFull: (v) => set({ mapFull: v }),
  setSheet: (v) => set({ sheet: v }),
  toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),

  // ---------- Build Mode ----------
  openBuild: (rid) => { const { stage, roomId } = get(); const id = rid || roomId || ROOMS[0].id; set({ build: { roomId: id, placing: null, rot: 0, selected: null, from: stage, cat: 'Surfaces' }, stage: 'overview', mapFull: false }); live.pan = [0, 0]; },
  closeBuild: () => { const b = get().build; if (!b) return; if (b.from === 'overview' || !b.from) set({ build: null, stage: 'overview', roomId: null }); else { set({ build: null }); get().enterRoom(b.roomId); } },
  setBuild: (patch) => set({ build: { ...get().build, ...patch } }),
  startPlace: (cat, keepId) => set({ build: { ...get().build, placing: { ...cat, keepId }, selected: null } }),
  rotate: () => { const b = get().build; if (!b) return; if (b.placing) set({ build: { ...b, rot: (b.rot + 1) % 4 } }); else if (b.selected) get().editItem(b.selected, it => { const rot = ((it.rot ?? 0) + 1) % 4; return { rot, size: [it.size[2], it.size[1], it.size[0]] }; }); },
  ensureEdits: (rid) => (edits[rid] = edits[rid] || { added: [], removed: {}, moved: {}, ver: 0 }),
  bump: (rid) => { edits[rid].ver++; set({ editVer: get().editVer + 1 }); get().markStale(rid); },
  commitPlace: (g) => {
    const b = get().build; if (!b?.placing || !g?.ok) return; const e = get().ensureEdits(b.roomId); const c = b.placing; const odd = b.rot % 2;
    const size = odd ? [c.size[2], c.size[1], c.size[0]] : [...c.size];
    const it = { id: c.keepId || `u${uid++}`, label: c.label, kind: c.small ? 'object' : 'furniture', color: c.color, type: c.type, shape: 'box', size, pos: g.pos, surface: !!c.surface, container: !!c.container, top: g.pos[1] + size[1] / 2, rot: b.rot, on: g.on, user: true };
    if (c.keepId && !c.keepId.startsWith('u')) { e.moved[c.keepId] = { pos: it.pos, rot: it.rot, size, top: it.top, on: g.on }; e.removed[c.keepId] = false; }
    else { e.added = e.added.filter(x => x.id !== it.id).concat(it); }
    get().bump(b.roomId); set({ build: { ...get().build, placing: c.keepId ? null : get().build.placing } });
  },
  editItem: (id, fn) => { const b = get().build; const rid = b.roomId; const e = get().ensureEdits(rid); const cur = getItems(rid, get().clutter[rid], get().seed[rid]).find(i => i.id === id); if (!cur) return; const patch = fn(cur);
    if (id.startsWith('u')) e.added = e.added.map(x => (x.id === id ? { ...x, ...patch } : x)); else e.moved[id] = { ...(e.moved[id] || {}), ...patch }; get().bump(rid); },
  deleteSelected: () => { const b = get().build; if (!b?.selected) return; const e = get().ensureEdits(b.roomId); const id = b.selected; if (id.startsWith('u')) e.added = e.added.filter(x => x.id !== id); else e.removed[id] = true; get().bump(b.roomId); set({ build: { ...b, selected: null } }); },
  moveSelected: () => { const b = get().build; if (!b?.selected) return; const rid = b.roomId; const it = getItems(rid, get().clutter[rid], get().seed[rid]).find(i => i.id === b.selected); if (!it) return;
    const e = get().ensureEdits(rid); if (it.id.startsWith('u')) e.added = e.added.filter(x => x.id !== it.id); else e.removed[it.id] = true; get().bump(rid);
    const odd = (it.rot ?? 0) % 2; set({ build: { ...b, selected: null, rot: it.rot ?? 0, placing: { label: it.label, size: odd ? [it.size[2], it.size[1], it.size[0]] : it.size, color: it.color, type: it.type, small: it.kind === 'object', surface: it.surface, container: it.container, keepId: it.id } } }); },
  addRoom: () => {
    const used = new Set(ROOMS.map(r => r.offset.join(','))); const slot = SLOTS.find(s => !used.has(s.join(','))); if (!slot) return;
    const n = ROOMS.filter(r => r.custom).length + 1; const pal = PALETTE[(n - 1) % PALETTE.length]; const id = `custom${n}`;
    ROOMS.push({ id, custom: true, name: `Test room ${n}`, offset: slot, floor: pal.floor, wall: pal.wall, floorKind: 'planks', wallKind: 'plain',
      profile: { job: 'Robot tester', doing: 'Designing a room to test the robot', why: 'Build your own layout and see whether OK-Robot still finds things it was never tuned for.', stats: [['Curiosity', 90], ['Tidiness', 50], ['Time', 60]] },
      character: { name: 'You', persona: 'Testing how OK-Robot generalizes', color: '#7c5cd6', pos: [4.2, 3.1], yaw: Math.PI / 4 }, dock: [0.5, 3.5], furniture: [], objects: [], extras: [], chips: [] });
    DIALOGUE[id] = { hi: 'An empty test room. Add furniture and objects with [[build|Build]] in my card at the bottom left, then tap the [[rec|red record button]] on the phone to record it.', cmd: 'Tap the [[mic|mic]] and tell the robot what to move, or pick a suggestion.' };
    set({ clutter: { ...get().clutter, [id]: 0 }, seed: { ...get().seed, [id]: 1 }, roomsVer: get().roomsVer + 1, build: { ...get().build, roomId: id, selected: null, placing: null } });
  },
  setRoomStyle: (patch) => { const r = roomById(get().build.roomId); Object.assign(r, patch); set({ roomsVer: get().roomsVer + 1 }); },
}));
export { ROOM_W, ROOM_D };
