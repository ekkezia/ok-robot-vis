import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Model } from './models.jsx';
import { floorTex, wallTex } from './textures.js';
import { useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera, PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { anchorList } from './anchors.js';
import * as THREE from 'three';
import { ROOMS, ROOM_W, ROOM_D, WALL_H } from './data/rooms.js';
import { useStore, getItems, live, charPos, roomById } from './store.js';
import { CAT_BY_LABEL } from './data/catalog.js';
import * as S from './sim/sim.js';

const HOUSE_C = [ROOM_W / 2, 0, ROOM_D / 2]; // one studio at the origin
function houseBounds() { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of ROOMS) { x0 = Math.min(x0, r.offset[0]); z0 = Math.min(z0, r.offset[1]); x1 = Math.max(x1, r.offset[0] + ROOM_W); z1 = Math.max(z1, r.offset[1] + ROOM_D); } return { c: [(x0 + x1) / 2, 0, (z0 + z1) / 2], span: Math.max(x1 - x0, z1 - z0) }; }
const ROOM_STAGES = ['enter', 'scan', 'command', 'result'];
const A_COL = '#f28c28', B_COL = '#3b82f6', C_COL = '#9b5de5';

function faceFor(it, items) {
  if (it.rot != null) return it.rot * Math.PI / 2;
  if (it.kind !== 'furniture') return 0;
  const [x, , z] = it.pos, [w, , d] = it.size;
  if (it.label === 'chair' || it.label === 'office chair') {
    let best = null, bd = Infinity; for (const o of items) { if (o === it || o.kind !== 'furniture' || !o.surface || /chair|couch|bed/.test(o.label)) continue; const dd = Math.hypot(o.pos[0] - x, o.pos[2] - z); if (dd < bd) { bd = dd; best = o; } }
    if (best) { const a = Math.atan2(best.pos[0] - x, best.pos[2] - z); return Math.round(a / (Math.PI / 2)) * (Math.PI / 2); }
  }
  const dist = [[z - d / 2, 0], [ROOM_D - z - d / 2, Math.PI], [x - w / 2, Math.PI / 2], [ROOM_W - x - w / 2, -Math.PI / 2]];
  return dist.sort((a, b) => a[0] - b[0])[0][1];
}
function ItemMesh({ it, offset, roomId, face }) {
  const ref = useRef();
  useLayoutEffect(() => { ref.current?.traverse(o => { if (o.isMesh) o.userData = { itemId: it.id, roomId }; }); });
  useFrame(() => {
    if (!ref.current) return;
    const c = live.carry && live.carry.roomId === roomId && live.carry.id === it.id ? live.carryPos : null;
    const p = c || [offset[0] + it.pos[0], it.pos[1], offset[1] + it.pos[2]];
    ref.current.position.set(p[0], p[1], p[2]);
  });
  const sel = useStore(s => s.build?.selected === it.id);
  return <group ref={ref}><Model it={it} face={face} />{sel && <mesh position={[0, -it.size[1] / 2 + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[Math.max(it.size[0], it.size[2]) * 0.62, Math.max(it.size[0], it.size[2]) * 0.62 + 0.05, 40]} /><meshBasicMaterial color="#7cf0ff" /></mesh>}</group>;
}

function Character({ room, hidden, onPick, showTag }) {
  const ch = room.character; const [ox, oz] = room.offset; const g = useRef();
  useFrame(() => { if (g.current) { const p = charPos(room); g.current.position.set(ox + p[0], 0, oz + p[1]); } });
  useLayoutEffect(() => { const L = 1 + (ROOMS.indexOf(room) % 28); g.current?.traverse(o => o.layers.enable(L)); });
  if (hidden) return null;
  const skin = '#e8b98f', hair = ['#3b2a20', '#c9a24b', '#1d1d1d', '#7a3b2a'][ROOMS.indexOf(room) % 4];
  return (
    <group ref={g} position={[ox + ch.pos[0], 0, oz + ch.pos[1]]} rotation={[0, Math.PI, 0]} onClick={(e) => { const st = useStore.getState(); if (st.build || st.stage !== 'overview' || e.delta > 6) return; e.stopPropagation(); onPick && onPick(); }}>
      {[-1, 1].map(s => <group key={s}><mesh position={[s * 0.08, 0.42, 0]} castShadow><capsuleGeometry args={[0.065, 0.62, 4, 10]} /><meshStandardMaterial color="#3d4a63" /></mesh><mesh position={[s * 0.08, 0.04, 0.04]} castShadow><boxGeometry args={[0.11, 0.08, 0.22]} /><meshStandardMaterial color="#2b2b2b" /></mesh></group>)}
      <mesh position={[0, 1.08, 0]} castShadow><capsuleGeometry args={[0.19, 0.32, 6, 14]} /><meshStandardMaterial color={ch.color} roughness={0.85} /></mesh>
      {[-1, 1].map(s => <group key={s} position={[s * 0.25, 1.22, 0]} rotation={[0, 0, s * 0.12]}><mesh position={[0, -0.2, 0]} castShadow><capsuleGeometry args={[0.055, 0.36, 4, 10]} /><meshStandardMaterial color={ch.color} roughness={0.85} /></mesh><mesh position={[0, -0.45, 0]}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color={skin} /></mesh></group>)}
      <mesh position={[0, 1.42, 0]}><cylinderGeometry args={[0.06, 0.07, 0.08, 10]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[0, 1.6, 0]} castShadow><sphereGeometry args={[0.15, 20, 16]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[0, 1.64, -0.035]} rotation={[-0.55, 0, 0]} scale={[1.06, 0.9, 1.06]}><sphereGeometry args={[0.15, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2.1]} /><meshStandardMaterial color={hair} roughness={0.9} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 0.05, 1.61, 0.14]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#1d1d1d" /></mesh>)}
      <mesh position={[0, 0.9, 0]} visible={false}><boxGeometry args={[0.9, 1.9, 0.9]} /><meshBasicMaterial /></mesh>
    </group>
  );
}

// 4×4-bit ArUco-style marker (black border + bit grid + white quiet zone), drawn once.
let _aruco = null;
function arucoTex() {
  if (_aruco) return _aruco; const n = 8, px = 16; const c = document.createElement('canvas'); c.width = c.height = n * px; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.fillRect(px, px, 6 * px, 6 * px);
  const bits = [[1, 0, 1, 1], [0, 1, 0, 1], [0, 0, 1, 1], [0, 0, 1, 0]]; x.fillStyle = '#fff';
  bits.forEach((row, i) => row.forEach((b, j) => { if (b) x.fillRect((2 + j) * px, (2 + i) * px, px, px); }));
  _aruco = new THREE.CanvasTexture(c); _aruco.magFilter = THREE.NearestFilter; _aruco.minFilter = THREE.NearestFilter; _aruco.colorSpace = THREE.SRGBColorSpace; return _aruco;
}
function Robot({ room, glow }) {
  const g = useRef(), ring = useRef(), mat = useRef(), arm = useRef(), fl = useRef(), fr = useRef(), bob = useRef();
  useLayoutEffect(() => { if (room === ROOMS[0]) g.current?.traverse(o => { if (o !== ring.current && !o.userData.noPortrait) o.layers.enable(30); }); });
  useFrame(({ clock, camera }) => {
    const r = live.robot[room.id] || (live.robot[room.id] = { x: room.dock[0], z: room.dock[1], yaw: Math.atan2(-(2.5 - room.dock[0]), -(2 - room.dock[1])) });
    if (g.current) { g.current.position.set(room.offset[0] + r.x, 0, room.offset[1] + r.z); g.current.rotation.y = r.yaw; }
    const p = glow ? 0.5 + 0.5 * Math.sin(clock.elapsedTime * 4) : 0;
    if (mat.current) mat.current.emissiveIntensity = glow ? 0.4 + p : 0;
    if (ring.current) { ring.current.visible = glow; ring.current.scale.setScalar(1 + p * 0.25); }
    // Sims-style plumbob: spins and bobs above the robot; hidden in Build and when we are the robot
    const s0 = useStore.getState();
    if (bob.current) { const on = !s0.build && !(s0.stage === 'nav' && s0.roomId === room.id && s0.navView !== 'orbit') && (s0.stage === 'overview' || s0.roomId === room.id);
      bob.current.visible = on; const bobY = 1.6 + Math.sin(clock.elapsedTime * 2.2) * 0.03; bob.current.position.y = bobY; // arrow tip hovers just above the head (top ≈ 1.5 m) bob.current.rotation.y = clock.elapsedTime * 1.4 - (g.current?.rotation.y || 0);
      // first-person cameras stand close: shrink the beacon there so it stays obvious without filling the view
      const fp = camera.isPerspectiveCamera; const d = fp ? camera.position.distanceTo(g.current.position) : 8; const sc = fp ? Math.min(1, Math.max(0.35, d * 0.16)) : 1; bob.current.scale.setScalar(sc); bob.current.position.y = 1.52 + (bobY - 1.52) * sc; (live.beaconTop || (live.beaconTop = {}))[room.id] = bob.current.position.y + 0.5 * sc; } // label sits right on the arrow's top
    // arm: lift to the grasp height and close the fingers during the grasp; raise to z_max before a drop
    const st = useStore.getState(); const ph = st.stage === 'nav' && st.roomId === room.id ? st.nav?.phase : null; const t = st.navProg || 0;
    let y = 0.75, gap = 0.03;
    if (ph === 'grasp' && live.grasp) { const gy = Math.min(1.2, Math.max(0.12, live.grasp.p[1])); const k = Math.min(1, Math.max(0, (t - 0.62) / 0.28)); y = 0.75 + (gy - 0.75) * k; gap = t > 0.9 ? 0.03 - 0.02 * Math.min(1, (t - 0.9) / 0.06) : 0.03; }
    else if (ph === 'drop' && live.dropZ) { const k = Math.min(1, t / 0.6); y = 0.75 + (Math.min(1.25, live.dropZ) - 0.75) * k; gap = t > 0.85 ? 0.03 : 0.012; }
    else if (live.carry && live.carry.roomId === room.id) gap = 0.012;
    if (arm.current) arm.current.position.y += (y - arm.current.position.y) * 0.15;
    if (fl.current) { fl.current.position.x = -gap; fr.current.position.x = gap; }
  });
  return (
    <group ref={g} userData={{ hideInScan: true }}>
      <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.18, 0.18, 0.3, 20]} /><meshStandardMaterial ref={mat} color="#2b2f36" emissive="#7cf0ff" emissiveIntensity={0} /></mesh>
      {/* ArUco-style fiducial markers on the base: top (seen from the house view) and four sides */}
      <mesh position={[0, 0.312, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.2, 0.2]} /><meshBasicMaterial map={arucoTex()} /></mesh>
      {[0, 1, 2, 3].map(k => <mesh key={k} position={[Math.sin(k * Math.PI / 2) * 0.181, 0.16, Math.cos(k * Math.PI / 2) * 0.181]} rotation={[0, k * Math.PI / 2, 0]}><planeGeometry args={[0.15, 0.15]} /><meshBasicMaterial map={arucoTex()} /></mesh>)}
      <mesh position={[0.08, 0.85, 0]}><boxGeometry args={[0.06, 1.1, 0.06]} /><meshStandardMaterial color="#d7dbe0" /></mesh>
      <group ref={arm} position={[0.08, 0.75, 0]}>
        <mesh position={[0, 0, -0.2]}><boxGeometry args={[0.05, 0.05, 0.42]} /><meshStandardMaterial color="#f2c14e" /></mesh>
        <mesh ref={fl} position={[-0.03, -0.03, -0.42]}><boxGeometry args={[0.012, 0.06, 0.05]} /><meshStandardMaterial color="#20242a" /></mesh>
        <mesh ref={fr} position={[0.03, -0.03, -0.42]}><boxGeometry args={[0.012, 0.06, 0.05]} /><meshStandardMaterial color="#20242a" /></mesh>
      </group>
      <mesh position={[0.08, 1.45, 0]}><boxGeometry args={[0.14, 0.1, 0.12]} /><meshStandardMaterial color="#20242a" /></mesh>
      <mesh position={[0.08, 1.45, -0.065]}><circleGeometry args={[0.025, 12]} /><meshBasicMaterial color="#7cf0ff" /></mesh>
      <group ref={bob} position={[0, 1.6, 0]}>
        {/* "find the robot" beacon: a down-pointing arrow inside a spinning halo ring */}
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]} userData={{ noPortrait: true }}><coneGeometry args={[0.16, 0.3, 4]} /><meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.6} flatShading /></mesh>
        <mesh position={[0, 0.36, 0]} userData={{ noPortrait: true }}><boxGeometry args={[0.1, 0.24, 0.1]} /><meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.6} /></mesh>
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} userData={{ noPortrait: true }}><torusGeometry args={[0.3, 0.035, 10, 40]} /><meshStandardMaterial color="#bbf7d0" emissive="#22c55e" emissiveIntensity={0.8} /></mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><ringGeometry args={[0.3, 0.38, 40]} /><meshBasicMaterial color="#7cf0ff" transparent opacity={0.8} /></mesh>
    </group>
  );
}

function Walls({ room, cut }) {
  const [ox, oz] = room.offset; const t = 0.08; const low = 0.3;
  const hN = WALL_H, hW = WALL_H, hS = cut ? low : WALL_H, hE = cut ? low : WALL_H;
  const wt = wallTex(room.wallKind || 'plain'); const mat = <meshStandardMaterial color={room.wall} map={wt} roughness={0.9} />;
  return (
    <group>
      <mesh receiveShadow castShadow position={[ox + ROOM_W / 2, hN / 2, oz - t / 2]}><boxGeometry args={[ROOM_W + t * 2, hN, t]} />{mat}</mesh>
      <mesh receiveShadow castShadow position={[ox - t / 2, hW / 2, oz + ROOM_D / 2]}><boxGeometry args={[t, hW, ROOM_D]} />{mat}</mesh>
      <mesh position={[ox + ROOM_W / 2, hS / 2, oz + ROOM_D + t / 2]}><boxGeometry args={[ROOM_W + t * 2, hS, t]} />{mat}</mesh>
      <mesh position={[ox + ROOM_W + t / 2, hE / 2, oz + ROOM_D / 2]}><boxGeometry args={[t, hE, ROOM_D]} />{mat}</mesh>
      <mesh position={[ox + ROOM_W / 2, -0.02, oz + ROOM_D / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ floorOf: room.id }}><planeGeometry args={[ROOM_W, ROOM_D]} /><meshStandardMaterial color={room.floor} map={floorTex(room.floorKind || { kitchen: 'tile', living: 'planks', bedroom: 'carpet', office: 'planks' }[room.id] || 'planks')} roughness={0.95} /></mesh>
    </group>
  );
}

function RoomGroup({ room }) {
  const { stage, roomId, clutter, seed, enterRoom } = useStore(); useStore(s => s.editVer);
  const items = getItems(room.id, clutter[room.id], seed[room.id]);
  const active = roomId === room.id;
  const cut = stage === 'overview';
  const fp = active && stage !== 'overview' && stage !== 'nav' && stage !== 'server';
  return (
    <group>
      <Walls room={room} cut={cut} />
      {items.map(it => <ItemMesh key={it.id} it={it} offset={room.offset} roomId={room.id} face={faceFor(it, items)} />)}
      <Character room={room} hidden={fp || (active && stage === 'scan')} showTag={stage === 'overview'} onPick={() => enterRoom(room.id)} />
      <Robot room={room} glow={active && stage === 'command'} />
    </group>
  );
}

function Markers() {
  const { scan, retrieval, chip, roomId, stage } = useStore();
  if (!scan || !retrieval || !chip || scan.roomId !== roomId || !['command', 'nav'].includes(stage)) return null;
  const room = ROOMS.find(r => r.id === roomId); const [ox, oz] = room.offset;
  const pA = S.voxCenter(scan.voxels[retrieval.chosen]); const pC = S.voxCenter(scan.voxels[retrieval.target]);
  let pB = null; if (retrieval.idxB.length) { const pts = retrieval.idxB.slice(0, 20).map(i => S.voxCenter(scan.voxels[i])); pB = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length); }
  const mk = (p, col, letter, label) => p && (
    <group position={[ox + p[0], p[1], oz + p[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[0.12, 0.17, 32]} /><meshBasicMaterial color={col} /></mesh>
    </group>
  );
  return <group userData={{ hideInScan: true }}>{mk(pA, A_COL, 'A', chip.a)}{chip.b !== 'floor' && mk(pB, B_COL, 'B', chip.b)}{mk(pC, C_COL, 'C', chip.c)}</group>;
}

// ---------- keyframe capture: RGB, depth and object-ID passes from the scan camera ----------
function Capture() {
  const { gl, scene } = useThree();
  const stage = useStore(s => s.stage); const roomId = useStore(s => s.roomId); const phase = useStore(s => s.scanPhase);
  const st = useRef({ i: 0, t: 0, images: [] });
  useEffect(() => { if (stage === 'scan' && phase === 'record') st.current = { i: 0, t: 0, images: [] }; }, [stage, phase]);
  const pv = useRef({ t: 0 });
  useFrame((_, dt) => {
    pv.current.t += dt;
    if (live.phoneCanvas && roomId && ['enter', 'scan', 'command', 'result'].includes(stage) && pv.current.t > 0.1) { pv.current.t = 0; livePreview(gl, scene, roomById(roomId), live.phoneCanvas); }
    if (stage !== 'scan' || phase !== 'record') return; // only while filming
    const room = ROOMS.find(r => r.id === roomId); const s = st.current;
    const dur = 7.5; s.t = Math.min(dur, s.t + dt);
    live.yaw = room.character.yaw + (s.t / dur) * Math.PI * 2; live.pitch = -0.32;
    const target = Math.floor((s.t / dur) * S.KF);
    while (s.i < Math.min(target, S.KF)) { s.images.push(renderKeyframe(gl, scene, room, s.i)); s.i++; useStore.setState({ scanProgress: s.i / S.KF, lastFrame: s.images[s.images.length - 1] }); }
    if (s.i >= S.KF) { useStore.getState().finishScan(s.images); s.i = 999; }
  });
  return null;
}
const rt = new THREE.WebGLRenderTarget(S.IMG_W, S.IMG_H);
const prt = new THREE.WebGLRenderTarget(120, 160); const pbuf = new Uint8Array(120 * 160 * 4); const pcam = new THREE.PerspectiveCamera(62, 120 / 160, 0.05, 6); pcam.rotation.order = 'YXZ';
function livePreview(gl, scene, room, canvas) {
  const p = charPos(room); pcam.position.set(room.offset[0] + p[0], 1.45, room.offset[1] + p[1]); pcam.rotation.set(live.pitch - 0.05, live.yaw, 0); pcam.updateMatrixWorld();
  const prevBg = scene.background; scene.background = new THREE.Color('#000'); scene.overrideMaterial = depthMat;
  gl.setRenderTarget(prt); gl.render(scene, pcam); gl.readRenderTargetPixels(prt, 0, 0, 120, 160, pbuf); gl.setRenderTarget(null);
  scene.overrideMaterial = null; scene.background = prevBg;
  const ctx = canvas.getContext('2d'); const im = ctx.createImageData(120, 160);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 120; x++) { const si = ((159 - y) * 120 + x) * 4, di = (y * 120 + x) * 4; const v = pbuf[si] / 255; const n = v > 0.004 ? heat(v) : [10, 4, 20]; const g = 0.9 + 0.1 * Math.sin((x * 7 + y * 13) % 17); im.data[di] = n[0] * g; im.data[di + 1] = n[1] * g; im.data[di + 2] = n[2] * g; im.data[di + 3] = 255; }
  ctx.putImageData(im, 0, 0);
  let lo = 255, hi = 0; for (let q = 0; q < pbuf.length; q += 4) { const v = pbuf[q]; if (v > 1) { if (v < lo) lo = v; if (v > hi) hi = v; } }
  const toM = (v) => S.DEPTH_RANGE.near + (1 - v / 255) * (S.DEPTH_RANGE.far - S.DEPTH_RANGE.near); live.depthStats = hi ? { dmin: toM(hi), dmax: toM(lo) } : null;
}
const buf = new Uint8Array(S.IMG_W * S.IMG_H * 4);
// Linear depth (near = 1, far = 0) so 8-bit readback keeps useful precision, like Record3D's heat map.
const depthMat = new THREE.ShaderMaterial({ uniforms: { near: { value: S.DEPTH_RANGE.near }, far: { value: S.DEPTH_RANGE.far } },
  vertexShader: 'varying float vz; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vz = -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float near; uniform float far; varying float vz; void main(){ float t = 1.0 - clamp((vz - near) / (far - near), 0.0, 1.0); gl_FragColor = vec4(vec3(t), 1.0); }' });
function grab(gl, gamma) {
  gl.readRenderTargetPixels(rt, 0, 0, S.IMG_W, S.IMG_H, buf);
  const c = document.createElement('canvas'); c.width = S.IMG_W; c.height = S.IMG_H; const ctx = c.getContext('2d'); const im = ctx.createImageData(S.IMG_W, S.IMG_H);
  for (let y = 0; y < S.IMG_H; y++) for (let x = 0; x < S.IMG_W; x++) { const si = ((S.IMG_H - 1 - y) * S.IMG_W + x) * 4, di = (y * S.IMG_W + x) * 4; for (let k = 0; k < 3; k++) im.data[di + k] = gamma ? 255 * Math.pow(buf[si + k] / 255, 1 / 2.2) : buf[si + k]; im.data[di + 3] = 255; }
  ctx.putImageData(im, 0, 0); return { canvas: c, data: im.data };
}
function renderView(gl, scene, room, cam) {
  const hidden = []; scene.traverse(o => { if (o.userData.hideInScan) { hidden.push(o); o.visible = false; } });
  const prevBg = scene.background; scene.background = new THREE.Color('#202020');
  gl.setRenderTarget(rt); gl.render(scene, cam); const rgb = grab(gl, true);
  scene.overrideMaterial = depthMat; gl.render(scene, cam); const dep = grab(gl, false); scene.overrideMaterial = null;
  // object-ID pass
  const swaps = []; const items = getItems(room.id, useStore.getState().clutter[room.id], useStore.getState().seed[room.id]); const idIndex = Object.fromEntries(items.map((it, k) => [it.id, k + 1]));
  scene.traverse(o => { if (o.isMesh) { const id = o.userData.roomId === room.id ? idIndex[o.userData.itemId] : 0; swaps.push([o, o.material]); o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(id ? id / 255 : 0, 0, 0) }); } });
  scene.background = new THREE.Color(0, 0, 0); gl.render(scene, cam); const ids = grab(gl, false);
  for (const [o, m] of swaps) { o.material.dispose(); o.material = m; }
  scene.background = prevBg; gl.setRenderTarget(null); hidden.forEach(o => (o.visible = true));
  const idMap = new Uint8Array(S.IMG_W * S.IMG_H); for (let p = 0; p < idMap.length; p++) idMap[p] = ids.data[p * 4];
  const depthRaw = new Uint8Array(S.IMG_W * S.IMG_H); for (let p = 0; p < depthRaw.length; p++) depthRaw[p] = dep.data[p * 4];
  return { rgb: rgb.canvas.toDataURL('image/jpeg', 0.85), depth: depthToURL(dep.data), idMap, idIndex, depthRaw };
}
function renderKeyframe(gl, scene, room, i) {
  const local = S.makeCamera(charPos(room), room.character.yaw + (i / S.KF) * Math.PI * 2);
  const cam = local.clone(); cam.position.x += room.offset[0]; cam.position.z += room.offset[1]; cam.near = 0.05; cam.far = 7; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // depthRaw: 255 = near (0.1 m), 0 = far (4.5 m) or nothing; see S.DEPTH_RANGE. Pose: S.makeCamera(camPos, yaw) in room coords.
  return { ...renderView(gl, scene, room, cam), yaw: room.character.yaw + (i / S.KF) * Math.PI * 2, camPos: [...charPos(room)] };
}
// Robot head camera (fresh RGB-D view for grasping / dropping). Returns the view plus a projector for room-coord points.
function renderHead(gl, scene, room, robot, look) {
  const cam = new THREE.PerspectiveCamera(42, S.IMG_W / S.IMG_H, 0.05, 7);
  cam.position.set(room.offset[0] + robot.x, 1.45, room.offset[1] + robot.z); cam.lookAt(room.offset[0] + look[0], look[1], room.offset[1] + look[2]); cam.updateMatrixWorld();
  const view = renderView(gl, scene, room, cam);
  const project = (p) => { const v = new THREE.Vector3(room.offset[0] + p[0], p[1], room.offset[1] + p[2]).project(cam); return [(v.x + 1) / 2 * S.IMG_W, (1 - v.y) / 2 * S.IMG_H, v.z]; };
  return { ...view, project };
}
function depthToURL(d) {
  const c = document.createElement('canvas'); c.width = S.IMG_W; c.height = S.IMG_H; const ctx = c.getContext('2d'); const im = ctx.createImageData(S.IMG_W, S.IMG_H);
  for (let p = 0; p < S.IMG_W * S.IMG_H; p++) { const v = d[p * 4] / 255; const [r, g, b] = v > 0.004 ? heat(v) : [10, 4, 20]; im.data[p * 4] = r; im.data[p * 4 + 1] = g; im.data[p * 4 + 2] = b; im.data[p * 4 + 3] = 255; }
  ctx.putImageData(im, 0, 0); return c.toDataURL('image/jpeg', 0.8);
}
const HEAT = [[18, 8, 40], [88, 28, 120], [170, 50, 120], [228, 98, 60], [246, 170, 50], [252, 230, 90]];
export function heat(t) { t = Math.min(1, Math.max(0, t)) * (HEAT.length - 1); const i = Math.min(HEAT.length - 2, Math.floor(t)), u = t - i; return [0, 1, 2].map(k => HEAT[i][k] + (HEAT[i + 1][k] - HEAT[i][k]) * u); }
function turbo(t) { t = Math.min(1, Math.max(0, t)); const r = 34.61 + t * (1172.33 + t * (-10793.56 + t * (33300.12 + t * (-38394.49 + t * 14825.05)))); const g = 23.31 + t * (557.33 + t * (1225.33 + t * (-3574.96 + t * (1073.77 + t * 707.56)))); const b = 27.2 + t * (3211.1 + t * (-15327.97 + t * (27814 + t * (-22569.18 + t * 6838.66)))); return [r, g, b].map(v => Math.max(0, Math.min(255, v))); }

// ---------- navigation driver ----------
// Navigation runs phase by phase. After each step (look up, stand, plan, arrive, grasp, drop) it waits for the
// user: Next continues, Back replays the previous step from a snapshot. A short intro first spotlights the minimap.
const GATE_AFTER = new Set(['retrieve', 'stand', 'astar', 'face', 'grasp', 'drop']);
function NavDriver() {
  const st = useRef(null);
  useFrame(({ gl, scene }, dt) => {
    const s0 = useStore.getState(); if (s0.stage !== 'nav') { if (st.current) { st.current = null; useStore.setState({ navGate: null, navIntro: false }); } return; }
    const room = ROOMS.find(r => r.id === s0.roomId); const robot = live.robot[room.id];
    if (!st.current) {
      const P = planAll(s0, room, robot); P.intro = 2.6; P.snaps = {};
      P.starts = []; let s = 0; P.phases.forEach((ph, i) => { if (i === s) P.starts.push(i); if (GATE_AFTER.has(ph.name)) s = i + 1; });
      st.current = P; live.navLook = { yaw: 0, pitch: 0, fov: 0 }; snap(P, 0, robot); useStore.setState({ navIntro: true, navGate: null, navSeg: { j: 0, total: P.starts.length } });
    }
    const P = st.current;
    if (s0.povFx) return; // wait for the "you are now the robot" screen
    if (P.intro > 0) { P.intro -= dt; if (P.intro <= 0) useStore.setState({ navIntro: false }); return; }
    if (P.wait) {
      const cmd = live.navCmd; live.navCmd = null; if (!cmd) return;
      const j = P.starts.filter(i => i <= P.k).length - 1;
      if (cmd === 'next') { P.wait = false; P.k++; P.t = 0; snap(P, P.k, robot); const nx = P.phases[P.k]; if (nx) s0.setNav({ phase: nx.name, leg: nx.leg, ...nx.pub }); useStore.setState({ navGate: null, navProg: 0, navSeg: { j: j + 1, total: P.starts.length } }); }
      if (cmd === 'back') { const jj = Math.max(0, j - 1); const k = P.starts[jj]; restore(P, k, robot); P.wait = false; P.k = k; P.t = 0;
        for (let i = k; i < P.phases.length; i++) P.phases[i].headDone = false; const ph = P.phases[k];
        s0.setNav({ phase: ph.name, leg: ph.leg, head: null, ...ph.pub }); useStore.setState({ navGate: null, navProg: 0, navSeg: { j: jj, total: P.starts.length } }); }
      return;
    }
    const ph = P.phases[P.k]; if (!ph) return; P.t += dt;
    if (ph.head && !ph.headDone) { ph.headDone = true; const h = renderHead(gl, scene, room, robot, ph.head.look); const d = ph.head.make(h, robot); s0.setNav({ phase: ph.name, leg: ph.leg, ...ph.pub, head: { rgb: h.rgb, depth: h.depth, idMap: h.idMap, ...d } }); }
    const prog = Math.min(1, P.t / ph.dur);
    if (ph.kind === 'drive' && ph.path) {
      const pts = ph.path.map(([x, z]) => [(x + 0.5) * S.CELL, (z + 0.5) * S.CELL]); const total = pts.length - 1; const f = prog * total; const i = Math.min(total - 1, Math.floor(f)); const u = f - i;
      if (total > 0) { const a = pts[i], b = pts[i + 1] || a; robot.x = a[0] + (b[0] - a[0]) * u; robot.z = a[1] + (b[1] - a[1]) * u; const want = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) robot.yaw += angDiff(robot.yaw, want) * Math.min(1, dt * 8); }
    }
    if (ph.kind === 'face' && ph.to) { const want = Math.atan2(-(ph.to[0] - robot.x), -(ph.to[2] - robot.z)); robot.yaw += angDiff(robot.yaw, want) * Math.min(1, dt * 6); }
    if (live.carry) { const ay = s0.nav?.phase === 'drop' && live.dropZ ? Math.min(1.25, live.dropZ) - 0.02 : 0.73; live.carryY = (live.carryY ?? ay) + (ay - (live.carryY ?? ay)) * Math.min(1, dt * 3); live.carryPos = [room.offset[0] + robot.x - Math.sin(robot.yaw) * 0.42, live.carryY, room.offset[1] + robot.z - Math.cos(robot.yaw) * 0.42]; }
    s0.nav && s0.nav.phase !== ph.name && P.t < dt * 2 && s0.setNav({ phase: ph.name, leg: ph.leg, ...ph.pub });
    useStore.setState({ navProg: prog });
    if (prog >= 1) {
      ph.onDone && ph.onDone();
      if (GATE_AFTER.has(ph.name) && P.phases[P.k + 1]) { P.wait = true; const j = P.starts.filter(i => i <= P.k).length - 1; useStore.setState({ navGate: { name: ph.name, leg: ph.leg, j, total: P.starts.length, canBack: j > 0 } }); return; }
      P.k++; P.t = 0; snap(P, P.k, robot); const nx = P.phases[P.k];
      if (nx) s0.setNav({ phase: nx.name, leg: nx.leg, ...nx.pub });
    }
  });
  return null;
}
function snap(P, k, robot) { if (P.snaps[k]) return; P.snaps[k] = { robot: { ...robot }, carry: live.carry, carryY: live.carryY, grasp: live.grasp, dropZ: live.dropZ, picked: P.picked ? [...P.picked.pos] : null }; }
function restore(P, k, robot) { const sn = P.snaps[k]; if (!sn) return; Object.assign(robot, sn.robot); live.carry = sn.carry; live.carryY = sn.carryY; live.grasp = sn.grasp; live.dropZ = sn.dropZ; if (P.picked && sn.picked) P.picked.pos = [...sn.picked]; live.carryPos = null; }
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
// The decision part of a run, with no phases or rendering: retrieval target -> leg to A -> pick check -> leg to C -> right object?
// planAll and predictOutcome both call this, so the label on a chip and the actual result cannot disagree.
function decide(s, room, robot, chip, retrieval) {
  const { scan, clutter, seed } = s; const nowItems = getItems(room.id, clutter[room.id], seed[room.id]);
  const infl = scan.infl, raw = scan.raw;
  const start = S.nearestFree(infl, robot.x / S.CELL, robot.z / S.CELL); const reach = S.reachable(infl, start);
  const pA = S.voxCenter(scan.voxels[retrieval.chosen]); const pC = S.voxCenter(scan.voxels[retrieval.target]);
  const legA = legPlan(infl, raw, reach, start, pA); const want = S.intendedItem(nowItems, chip.a, chip.b);
  const near = S.nearestItem(nowItems, pA); const picked = near.item && near.dist < 0.45 ? near.item : null;
  const D = { nowItems, infl, raw, pA, pC, legA, want, picked, legC: null, result: null };
  if (!legA.a.path) { D.result = { ok: false, type: 'Navigation failure', why: 'No path to a standing spot near the object: the inflated obstacles closed the gap.' }; return D; }
  if (!picked) { D.result = { ok: false, type: s.useOldMap ? 'Stale map' : 'Retrieval failure', why: s.useOldMap ? 'The map still shows the object here, but the room changed after the scan. Nothing to pick up.' : 'The best-matching voxel was not on a real object (a mask bleed or a misplaced detection).' }; return D; }
  const startC = legA.a.path[legA.a.path.length - 1]; D.legC = legPlan(infl, raw, S.reachable(infl, startC), startC, pC);
  if (!D.legC.a.path) { D.result = { ok: false, type: 'Navigation failure', why: 'Holding the object, but no path to the drop target.' }; return D; }
  const right = want && picked.id === want.id;
  D.result = right ? { ok: true, type: 'Success', why: `Picked the ${picked.label} you meant and dropped it at the ${chip.c}.` } : { ok: false, type: 'Retrieval failure', why: `It fetched a ${picked.label}${picked.label === chip.a ? ', but not the one you meant' : ` instead of the ${chip.a}`}. In the paper, wrong retrieval was the most common failure (9.3%).` };
  return D;
}
// What would happen if the robot ran this suggestion from where it stands now? Pure: no state is changed.
export function predictOutcome(s, room, robot, chip) {
  const { scan } = s; if (!scan) return null;
  const rb = robot || { x: room.dock[0], z: room.dock[1] };
  const retrieval = S.retrieve(scan.voxels, chip.a, chip.b); const t = S.retrieveTarget(scan.voxels, chip.c);
  const { ok, type } = decide(s, room, rb, chip, { ...retrieval, target: t.chosen }).result;
  return { ok, type };
}
function planAll(s, room, robot) {
  const { retrieval, chip, seed } = s;
  const D = decide(s, room, robot, chip, retrieval); const { nowItems, pA, pC, legA, picked } = D;
  const phases = []; const fin = (r) => ({ name: 'done', kind: 'wait', dur: 0.4, onDone: () => { live.carry = null; s.finish(r); } });
  const legPhases = (leg, L, p) => [
    { name: 'retrieve', leg, kind: 'wait', dur: 1.4, pub: { target: p } },
    { name: 'stand', leg, kind: 'wait', dur: 1.4, pub: { stand: L.ss, target: p } },
    { name: 'astar', leg, kind: 'wait', dur: L.a.path ? 2.2 : 2.6, pub: { order: L.a.order, path: L.a.path, stand: L.ss, target: p } },
  ];
  phases.push(...legPhases('A', legA, pA));
  if (!legA.a.path) { phases.push(fin(D.result)); return { phases, k: 0, t: 0, picked }; }
  phases.push({ name: 'drive', leg: 'A', kind: 'drive', path: legA.a.path, dur: Math.max(1.5, legA.a.path.length * 0.09), pub: { path: legA.a.path, target: pA } });
  phases.push({ name: 'face', leg: 'A', kind: 'face', to: pA, dur: 0.6, pub: { path: legA.a.path, target: pA } });
  if (!picked) { phases.push({ name: 'grasp', leg: 'A', kind: 'wait', dur: 1.8, pub: { missing: true } }); phases.push(fin(D.result)); return { phases, k: 0, t: 0, picked }; }
  const sd = seed[room.id] || 1;
  phases.push({ name: 'grasp', leg: 'A', kind: 'wait', dur: 8, pub: { picked: picked.label },
    head: { look: picked.pos, make: (h, rb) => { // AnyGrasp proposals -> LangSam mask filter -> S - theta^4/10
      const idx = h.idIndex[picked.id]; const all = S.proposeGrasps(nowItems, picked, rb, sd).map(g => { const [u, v, z] = h.project(g.p); const px = Math.round(u), py = Math.round(v); const inMask = z < 1 && px >= 0 && py >= 0 && px < S.IMG_W && py < S.IMG_H && h.idMap[py * S.IMG_W + px] === idx; return { ...g, uv: [u, v], uvA: h.project(g.p.map((x, i) => x - 0.12 * g.a[i])).slice(0, 2), inMask }; });
      const kept = all.filter(g => g.inMask); const best = kept.length ? kept.reduce((a, b) => (b.final > a.final ? b : a)) : null;
      live.grasp = best ? { p: best.p, a: best.a } : null;
      return { kind: 'grasp', query: chip.a, maskId: idx, grasps: all, best: best && all.indexOf(best), way: best ? S.approachPath(best).map(q => h.project(q).slice(0, 2)) : null }; } },
    onDone: () => { live.carry = { roomId: room.id, id: picked.id }; live.grasp = null; } });
  const legC = D.legC;
  phases.push(...legPhases('C', legC, pC));
  if (!legC.a.path) { phases.push(fin(D.result)); return { phases, k: 0, t: 0, picked }; }
  phases.push({ name: 'drive', leg: 'C', kind: 'drive', path: legC.a.path, dur: Math.max(1.5, legC.a.path.length * 0.09), pub: { path: legC.a.path, target: pC } });
  phases.push({ name: 'face', leg: 'C', kind: 'face', to: pC, dur: 0.6, pub: { path: legC.a.path, target: pC } });
  const cPool = nowItems.filter(i => i.label === chip.c); const cItem = S.nearestItem(cPool.length ? cPool : nowItems.filter(i => i.kind === 'furniture' || i.container), pC, false).item; // LangSam stand-in for C
  phases.push({ name: 'drop', leg: 'C', kind: 'wait', dur: 5.5, pub: {},
    head: { look: cItem ? [cItem.pos[0], cItem.top ?? cItem.pos[1], cItem.pos[2]] : pC, make: (h, rb) => {
      if (!cItem) return { kind: 'drop', query: chip.c, none: true };
      const dp = S.dropPoint(cItem, rb, sd); live.dropZ = dp.zmax; return { kind: 'drop', query: chip.c, maskId: h.idIndex[cItem.id], ...dp, P: dp.P.filter((_, k) => k % 2 === 0) }; } },
    onDone: () => { const it = picked; it.pos = [pC[0], pC[1] + it.size[1] / 2 + 0.02, pC[2]]; live.carry = null; live.dropZ = null; } });
  phases.push(fin(D.result));
  return { phases, k: 0, t: 0, picked };
}
function legPlan(infl, raw, reach, start, p) {
  const ss = S.standingSpot(infl, raw, p, reach); const a = ss.best ? S.astar(infl, start, ss.best, raw) : { path: null, order: [] };
  return { ss, a };
}

function CameraRig() {
  const stage = useStore(s => s.stage); const roomId = useStore(s => s.roomId); const build = useStore(s => s.build); useStore(s => s.roomsVer);
  const { size } = useThree(); const persp = useRef(), ortho = useRef();
  const hb = houseBounds(); const br = build ? roomById(build.roomId) : null;
  const center = br ? [br.offset[0] + ROOM_W / 2, 0, br.offset[1] + ROOM_D / 2] : hb.c;
  const span = br ? 6.2 : hb.span + 2.5;
  const zoom = Math.min(size.width / span, (size.height * (build ? 0.62 : 1)) / (span * 0.82));
  // House view: free orbit / pan / zoom (OrbitControls). Build mode keeps the fixed framed camera.
  const orbit = stage === 'overview' && !build; const ctl = useRef(); const lastPan = useRef([0, 0]);
  const portrait = size.height > size.width;
  // Navigate: "Orbit view" swaps the head camera for free orbit / pan / zoom around the robot.
  const navView = useStore(s => s.navView); const navOrbit = stage === 'nav' && navView === 'orbit'; const pctl = useRef();
  useEffect(() => {
    if (!navOrbit) { const cam = persp.current; if (cam && stage === 'nav') { cam.fov = 75 + (portrait ? 14 : 0); cam.updateProjectionMatrix(); } return; }
    const cam = persp.current, c = pctl.current, room = roomById(roomId); if (!cam || !c || !room) return; const r = live.robot[room.id];
    const tx = room.offset[0] + r.x, tz = room.offset[1] + r.z; cam.fov = 55; cam.updateProjectionMatrix();
    cam.position.set(tx + Math.sin(r.yaw) * 2.6 + 0.8, 2.6, tz + Math.cos(r.yaw) * 2.6 + 0.8); c.target.set(tx, 0.7, tz); c.update();
  }, [navOrbit]);
  useEffect(() => { // (re)frame the house whenever the orbit view opens
    if (!orbit) return; const o = ortho.current, c = ctl.current; if (!o || !c) return;
    live.pan = [0, 0]; lastPan.current = [0, 0];
    o.position.set(center[0] + 14, 15, center[2] + 14); o.zoom = zoom; o.updateProjectionMatrix(); c.target.set(center[0], 0, center[2]); c.update();
  }, [orbit, roomId]);
  useFrame(() => {
    const o = ortho.current;
    if (o && orbit && ctl.current) { // arrow keys still pan: move camera and target together
      const dx = live.pan[0] - lastPan.current[0], dz = live.pan[1] - lastPan.current[1];
      if (dx || dz) { o.position.x += dx; o.position.z += dz; ctl.current.target.x += dx; ctl.current.target.z += dz; ctl.current.update(); }
      lastPan.current = [...live.pan];
    } else if (o) { const c = [center[0] + live.pan[0], 0, center[2] + live.pan[1]]; const off = build ? 1.25 : 0; o.position.set(c[0] + off + 14, 15, c[2] + off + 14); o.lookAt(c[0] + off, 0, c[2] + off); o.zoom += (zoom - o.zoom) * 0.2; o.updateProjectionMatrix(); }
    const cam = persp.current; if (!cam || !roomId) return; const room = roomById(roomId);
    if (stage === 'nav' && navOrbit && pctl.current) { // orbit view: controls follow the robot as it drives
      const r = live.robot[room.id]; const tx = room.offset[0] + r.x, tz = room.offset[1] + r.z; const c = pctl.current;
      const dx = tx - c.target.x, dz = tz - c.target.z; if (dx || dz) { cam.position.x += dx; cam.position.z += dz; c.target.x = tx; c.target.z = tz; c.update(); }
    } else if (stage === 'nav') { // robot head camera; drag looks around it, scroll zooms (live.navLook)
      const r = live.robot[room.id]; const L = live.navLook || { yaw: 0, pitch: 0, fov: 0 };
      cam.position.set(room.offset[0] + r.x - Math.sin(r.yaw) * 0.12, 1.47, room.offset[1] + r.z - Math.cos(r.yaw) * 0.12); cam.rotation.order = 'YXZ'; cam.rotation.set(-0.5 + L.pitch, r.yaw + L.yaw, 0);
      const f = 75 + (portrait ? 14 : 0) - L.fov; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } }
    else { const p = charPos(room); cam.position.set(room.offset[0] + p[0], 1.55, room.offset[1] + p[1]); cam.rotation.order = 'YXZ'; cam.rotation.set(live.pitch, live.yaw, 0); }
  });
  return stage === 'overview' || !roomId
    ? <><OrthographicCamera ref={ortho} makeDefault position={[center[0] + 14, 15, center[2] + 14]} zoom={zoom} near={0.1} far={100} />
      {orbit && <OrbitControls ref={ctl} makeDefault enableDamping dampingFactor={0.12} target={[center[0], 0, center[2]]} minZoom={zoom * 0.6} maxZoom={zoom * 4.5}
        minPolarAngle={0.25} maxPolarAngle={Math.PI / 2.25} screenSpacePanning />}</>
    : <><PerspectiveCamera ref={persp} makeDefault fov={(stage === 'nav' ? 75 : 68) + (portrait ? 14 : 0)} near={0.05} far={40} />
      {navOrbit && <OrbitControls ref={pctl} makeDefault enableDamping dampingFactor={0.12} minDistance={0.8} maxDistance={9} maxPolarAngle={Math.PI / 2.05} screenSpacePanning />}</>;
}

// ---------- Build Mode: ghost preview + click to place / select ----------
const ray = new THREE.Raycaster();
function BuildController() {
  const build = useStore(s => s.build); const { scene, camera, pointer } = useThree(); const ghost = useRef(), ring = useRef(); const [, force] = [0, 0];
  const hit = () => {
    ray.setFromCamera(pointer, camera); const b = useStore.getState().build; if (!b) return null;
    const hits = ray.intersectObjects(scene.children, true).filter(h => h.object.isMesh && (h.object.userData.floorOf === b.roomId || h.object.userData.roomId === b.roomId) && !h.object.userData.ghost);
    return hits[0] || null;
  };
  useEffect(() => {
    live.buildClick = () => {
      const st = useStore.getState(); const b = st.build; if (!b) return;
      if (b.placing) { st.commitPlace(live.ghost); return; }
      const h = hit(); st.setBuild({ selected: h && h.object.userData.itemId ? h.object.userData.itemId : null });
    };
    return () => { live.buildClick = null; };
  });
  useFrame(() => {
    const b = useStore.getState().build; const g = ghost.current; if (!g) return;
    if (!b?.placing) { g.visible = false; live.ghost = null; return; }
    const room = roomById(b.roomId); const c = b.placing; const odd = b.rot % 2; const sz = odd ? [c.size[2], c.size[1], c.size[0]] : c.size;
    const h = hit(); if (!h) { g.visible = false; live.ghost = null; return; }
    const lx = h.point.x - room.offset[0], lz = h.point.z - room.offset[1];
    const st = useStore.getState(); const items = getItems(room.id, st.clutter[room.id], st.seed[room.id]).filter(i => i.id !== c.keepId);
    let y = sz[1] / 2, on = 'floor';
    let surf = items.find(i => i.surface && h.object.userData.itemId === i.id);
    if (!surf && c.small) surf = items.filter(i => i.surface && Math.abs(i.pos[0] - lx) < i.size[0] / 2 && Math.abs(i.pos[2] - lz) < i.size[2] / 2).sort((a, b) => b.top - a.top)[0];
    if (surf && c.small) { y = surf.top + sz[1] / 2; on = surf.label; }
    const inside = lx - sz[0] / 2 > 0.02 && lx + sz[0] / 2 < ROOM_W - 0.02 && lz - sz[2] / 2 > 0.02 && lz + sz[2] / 2 < ROOM_D - 0.02;
    const clash = on === 'floor' && items.some(i => (i.kind === 'furniture' || !c.small) && Math.abs(i.pos[0] - lx) < (i.size[0] + sz[0]) / 2 - 0.01 && Math.abs(i.pos[2] - lz) < (i.size[2] + sz[2]) / 2 - 0.01 && i.pos[1] - i.size[1] / 2 < y + sz[1] / 2);
    const ok = inside && !clash && !(surf && !c.small);
    live.ghost = { pos: [lx, y, lz], ok, on, dbg: { inside, clash, surf: !!surf, hit: h.object.userData } };
    g.traverse(o => { o.userData.ghost = true; }); g.visible = true; g.position.set(h.point.x, y, h.point.z);
    if (ring.current) { ring.current.material.color.set(ok ? '#3fb950' : '#e5484d'); ring.current.position.y = -sz[1] / 2 + 0.015; ring.current.scale.setScalar(Math.max(sz[0], sz[2]) * 0.62); }
  });
  if (!build?.placing) return <group ref={ghost} visible={false} />;
  const c = build.placing; const odd = build.rot % 2; const it = { ...c, kind: c.small ? 'object' : 'furniture', size: odd ? [c.size[2], c.size[1], c.size[0]] : c.size };
  return (
    <group ref={ghost} visible={false} userData={{ ghost: true }}>
      <Model it={it} face={build.rot * Math.PI / 2} />
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} userData={{ ghost: true }}><ringGeometry args={[1, 1.08, 40]} /><meshBasicMaterial color="#3fb950" /></mesh>
    </group>
  );
}

function Projector() {
  const v = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    const list = anchorList(useStore.getState()); const out = {};
    for (const a of list) { v.current.set(...a.pos).project(camera); out[a.id] = { x: (v.current.x + 1) / 2 * size.width, y: (1 - v.current.y) / 2 * size.height, vis: v.current.z < 1 && v.current.z > -1 }; }
    live.anchors = out;
  });
  return null;
}
// Smooth arrow-key motion: held keys set a target speed, actual speed eases toward it.
const mv = { fwd: 0, turn: 0, px: 0, pz: 0 };
function MoveDriver() {
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05); const k = live.keys || new Set(); const st = useStore.getState();
    const ease = (cur, tgt, rate) => cur + (tgt - cur) * Math.min(1, dt * rate);
    const ax = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0), ay = (k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0);
    if (st.build || st.stage === 'overview') {
      mv.px = ease(mv.px, (-ax - ay) * 4, 6); mv.pz = ease(mv.pz, (-ax + ay) * 4, 6);
      live.pan = [live.pan[0] + mv.px * dt, live.pan[1] + mv.pz * dt]; return;
    }
    if (!['enter', 'command', 'result'].includes(st.stage) || !st.roomId) { mv.fwd = 0; mv.turn = 0; return; }
    mv.fwd = ease(mv.fwd, ax * 1.4, 7); mv.turn = ease(mv.turn, ay * 1.8, 9);
    live.yaw += mv.turn * dt;
    if (Math.abs(mv.fwd) < 0.005) return;
    const r = roomById(st.roomId); const p = charPos(r); const items = getItems(r.id, st.clutter[r.id], st.seed[r.id]);
    const free = (x, z) => x > 0.3 && z > 0.3 && x < ROOM_W - 0.3 && z < ROOM_D - 0.3 && !items.some(i => i.kind === 'furniture' && Math.abs(i.pos[0] - x) < i.size[0] / 2 + 0.22 && Math.abs(i.pos[2] - z) < i.size[2] / 2 + 0.22);
    const dx = -Math.sin(live.yaw) * mv.fwd * dt, dz = -Math.cos(live.yaw) * mv.fwd * dt;
    let nx = p[0], nz = p[1];
    if (free(nx + dx, nz)) nx += dx; if (free(nx, nz + dz)) nz += dz; // slide along obstacles
    live.charPos[r.id] = [nx, nz];
  });
  return null;
}
// 3D portraits for profile cards, rendered from the same character models used in the house.
const portRT = new THREE.WebGLRenderTarget(128, 128); const portBuf = new Uint8Array(128 * 128 * 4);
function Portraits() {
  const { gl, scene } = useThree(); const ver = useStore(s => s.roomsVer);
  useEffect(() => {
    const t = setTimeout(() => {
      const out = { ...useStore.getState().portraits }; const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
      const shoot = (layer, pos, look, key, bg) => {
        cam.layers.set(layer); cam.position.set(...pos); cam.lookAt(...look); cam.updateMatrixWorld();
        const prevBg = scene.background; scene.background = new THREE.Color(bg);
        gl.setRenderTarget(portRT); gl.render(scene, cam); gl.readRenderTargetPixels(portRT, 0, 0, 128, 128, portBuf); gl.setRenderTarget(null); scene.background = prevBg;
        const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d'); const im = ctx.createImageData(128, 128);
        for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const si = ((127 - y) * 128 + x) * 4, di = (y * 128 + x) * 4; for (let k = 0; k < 3; k++) im.data[di + k] = 255 * Math.pow(portBuf[si + k] / 255, 1 / 2.2); im.data[di + 3] = 255; }
        ctx.putImageData(im, 0, 0); out[key] = c.toDataURL('image/png');
      };
      ROOMS.forEach((r, i) => { const p = charPos(r); const x = r.offset[0] + p[0], z = r.offset[1] + p[1]; shoot(1 + (i % 28), [x + 0.18, 1.62, z - 1.25], [x, 1.5, z], r.id, '#dff1f7'); });
      const r0 = ROOMS[0]; const rb = live.robot[r0.id] || { x: r0.dock[0], z: r0.dock[1], yaw: 0 }; const rx = r0.offset[0] + rb.x, rz = r0.offset[1] + rb.z;
      shoot(30, [rx - Math.sin(rb.yaw) * 1.6 + 0.4, 1.4, rz - Math.cos(rb.yaw) * 1.6], [rx, 0.95, rz], 'robot', '#0b1220');
      useStore.setState({ portraits: out });
    }, 700);
    return () => clearTimeout(t);
  }, [ver]);
  return null;
}
function Rooms() { useStore(s => s.roomsVer); return <>{ROOMS.map(r => <RoomGroup key={r.id} room={r} />)}</>; }

export default function Scene() {
  return (
    <>
      <color attach="background" args={['#a9c79b']} />
      <hemisphereLight args={['#fff8ee', '#8a9a7a', 0.95]} onUpdate={l => l.layers.enableAll()} />
      <directionalLight onUpdate={l => l.layers.enableAll()} position={[HOUSE_C[0] + 6, 14, HOUSE_C[2] + 9]} intensity={1.7} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-far={60} shadow-camera-near={1} target-position={HOUSE_C} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HOUSE_C[0], -0.05, HOUSE_C[2]]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#8fb37a" /></mesh>
      <primitive object={new THREE.Object3D()} position={HOUSE_C} />
      <Rooms />
      <Markers />
      <CameraRig />
      <Projector />
      <BuildController />
      <MoveDriver />
      <Portraits />
      <Capture />
      <NavDriver />
    </>
  );
}
