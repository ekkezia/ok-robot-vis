import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { ROOMS } from './data/rooms.js';
import { DIALOGUE, SHARED_LINES, ROBOT_LINES } from './data/dialogue.js';
import { EXPLAIN } from './data/explainer.js';
import { useStore, STAGES, SERVER_STEPS, live, getItems, chipsFor, charPos, roomById } from './store.js';
import { CATALOG, CATS } from './data/catalog.js';
import * as S from './sim/sim.js';
import { anchorList } from './anchors.js';

const A_COL = '#f28c28', B_COL = '#3b82f6', C_COL = '#9b5de5';
const room = (id) => roomById(id);

export function Stepper() {
  const stage = useStore(s => s.stage); const idx = STAGES.findIndex(s => s[0] === stage); const toOverview = useStore(s => s.toOverview);
  return (
    <div className="stepper">
      <button className="home" onClick={toOverview} aria-label="Back to house">⌂</button>
      <ol>{STAGES.map(([k, l], i) => <li key={k} className={i === idx ? 'on' : i < idx ? 'done' : ''}><span>{i + 1}</span><em>{l}</em></li>)}</ol>
      <div className="now">{STAGES[idx]?.[1]}</div>
    </div>
  );
}

function explainKey(s) { if (s.build) return 'build'; if (s.stage === 'server') return s.serverStep; if (s.stage === 'upload') return 'upload'; return s.stage; }

export function Explainer() {
  const s = useStore(); const k = explainKey(s); const e = EXPLAIN[k] || EXPLAIN.overview;
  const { sheet, setSheet, sidebarOpen, toggleSidebar } = s;
  return (
    <aside className={`explainer sheet-${sheet} ${sidebarOpen ? 'open' : 'closed'}`}>
      <button className="handle" onClick={() => setSheet(sheet === 'peek' ? 'half' : sheet === 'half' ? 'full' : 'peek')} aria-label="Resize explainer"><i /></button>
      <button className="collapse" onClick={toggleSidebar} aria-label="Toggle explainer">{sidebarOpen ? '›' : 'i'}</button>
      <div className="inner">
        <p className="kicker">How it works</p>
        <h2>{e.title}</h2>
        {e.body.map((p, i) => <p key={i}>{p}</p>)}
        {e.facts && <dl>{e.facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
        {s.stage === 'server' && <ServerLegend />}
        <p className="src">Source: Liu et al., OK-Robot (NYU, AI at Meta, 2024). Perception here is simulated with ground truth plus noise.</p>
      </div>
    </aside>
  );
}
function ServerLegend() { const scan = useStore(s => s.scan); if (!scan) return null; const n = scan.frames.reduce((a, f) => a + f.detections.length, 0); return <dl><div><dt>Detections</dt><dd>{n}</dd></div><div><dt>Voxels</dt><dd>{scan.voxels.length.toLocaleString()}</dd></div></dl>; }

// Render [[kind|text]] as a coloured button reference that matches the on-screen button.
export function Rich({ text }) {
  const parts = String(text).split(/(\[\[[a-z]+\|[^\]]+\]\])/g);
  return <>{parts.map((p, i) => { const m = p.match(/^\[\[([a-z]+)\|([^\]]+)\]\]$/); return m ? <span key={i} className={'btnref ref-' + m[1]}>{m[2]}</span> : <span key={i}>{p}</span>; })}</>;
}

export function Chat() {
  const s = useStore(); if (!s.roomId || s.stage === 'server' || s.stage === 'overview') return null;
  const r = room(s.roomId); const d = DIALOGUE[r.id]; let line = d.hi;
  if (s.stage === 'scan') line = SHARED_LINES.scan; if (s.stage === 'upload') line = s.uploading ? SHARED_LINES.uploading : SHARED_LINES.saved;
  if (s.stage === 'command') line = s.listening ? SHARED_LINES.listening : s.chip ? SHARED_LINES.confirmA(s.chip.a) : d.cmd;
  if (s.stage === 'nav') line = navLine(s.nav, s.chip);
  if (s.stage === 'result') line = s.result?.ok ? SHARED_LINES.resultOk : SHARED_LINES.resultFail;
  const speaker = s.stage === 'nav' ? 'Robot' : r.character.name;
  return <div className="chat"><b style={{ color: s.stage === 'nav' ? '#0e7490' : r.character.color }}>{speaker}</b><span><Rich text={line} /></span></div>;
}
function navLine(nav, chip) {
  if (!nav || !chip) return '…'; const obj = nav.leg === 'C' ? chip.c : chip.a;
  const f = ROBOT_LINES[nav.phase]; return f ? f({ obj, missing: nav.missing, picked: nav.picked, c: chip.c }) : '…';
}

export function RoomPanel() {
  const s = useStore(); if (!s.roomId || !['enter', 'result', 'command'].includes(s.stage)) return null;
  const r = room(s.roomId); const v = s.clutter[r.id];
  const label = v < 20 ? 'Organized' : v < 60 ? 'Lived-in' : v < 85 ? 'Messy' : 'Truly cluttered';
  return (
    <div className="roompanel">
      <div className="who"><b style={{ color: r.character.color }}>{r.character.name}</b><span>{r.character.persona}</span></div>
      <label>Clutter <em>{label}</em><input type="range" min="0" max="100" value={v} onChange={e => s.setClutter(+e.target.value)} /></label>
      <button className="ghost" onClick={s.shuffle}>Shuffle room</button>
      <BuildButton onClick={() => s.openBuild(r.id)} />
      {s.stage === 'enter' && <button className="primary" onClick={s.startScan}>Start scan</button>}
      {s.stage !== 'enter' && <button className="ghost" onClick={s.startScan}>Rescan</button>}
    </div>
  );
}

export function StalePrompt() {
  const s = useStore(); if (!s.stalePrompt || !['command', 'result'].includes(s.stage)) return null;
  return (
    <div className="modal"><div className="card">
      <h3>Your map is out of date</h3>
      <p>The room changed after the scan. OK-Robot's map stays fixed after the first scan, so the robot still believes the old layout.</p>
      <div className="row"><button className="primary" onClick={s.startScan}>Rescan</button><button className="ghost" onClick={() => { s.setUseOldMap(true); s.toCommand(); }}>Use the old map</button></div>
    </div></div>
  );
}

const Tabs = ({ on }) => <nav className="r3d-tabs">{[['Library', 'M4 20h16M6 17V9M10 17V9M14 17V9M18 17V9M3 8l9-5 9 5z'], ['Record', 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'], ['Settings', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1']].map(([n, d]) => <span key={n} className={n === on ? 'on' : ''}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>{n}</span>)}</nav>;
export function Phone() {
  const s = useStore(); const cv = useRef(null);
  useEffect(() => { live.phoneCanvas = cv.current; return () => { if (live.phoneCanvas === cv.current) live.phoneCanvas = null; }; });
  if (!s.roomId || s.build || !['enter', 'scan', 'upload', 'command', 'result'].includes(s.stage)) return null;
  const lowered = ['command', 'result'].includes(s.stage); const rec = s.stage === 'scan'; const lib = s.stage === 'upload';
  const secs = Math.floor((s.scanProgress || 0) * 7.5); const f = s.lastFrame;
  return (
    <div className={'phonewrap' + (lowered ? ' lowered' : '')}>
      <div className="hand" />
      <div className="phone r3d">
        <div className="notch" />
        <div className="app">
          <div className="r3d-top">{rec ? <span className="rtime"><i />00:0{secs}</span> : lib ? <b>3D video · just now</b> : <b>Record3D</b>}<span>LiDAR depth</span></div>
          <div className="feed">{lib && f ? <img src={f.depth} alt="" /> : <canvas ref={cv} width="120" height="160" />}{lib && <span className="ready">Ready to play back · no processing</span>}</div>
          {!lib && <div className="ticks">{Array.from({ length: 22 }, (_, i) => <i key={i} className={i % 4 === 0 ? 'big' : ''} />)}<b style={{ left: rec ? `${8 + (s.scanProgress || 0) * 84}%` : '50%' }} /></div>}
          {!lib && <div className="r3d-ctl">
            {s.stage === 'enter' && <button className="recbtn glow" onClick={s.startScan} aria-label="Record"><i /></button>}
            {rec && <button className="recbtn recording" aria-label="Recording"><i /></button>}
            {lowered && <><small>{s.scan?.roomId === s.roomId ? 'Saved in Library' : 'Not recorded yet'}</small><button className="recbtn small" onClick={s.startScan} aria-label="Record again"><i /></button></>}
          </div>}
          {lib && <Upload />}
          <Tabs on={lib ? 'Library' : 'Record'} />
        </div>
      </div>
    </div>
  );
}
function Upload() {
  const s = useStore(); const [p, setP] = useState(-1);
  useEffect(() => { if (p < 0 || p >= 100) return; const t = setTimeout(() => setP(Math.min(100, p + 7)), 70); return () => clearTimeout(t); }, [p]);
  useEffect(() => { if (p >= 100) { const t = setTimeout(s.toServer, 500); return () => clearTimeout(t); } }, [p]);
  return (
    <div className="upload">
      {p < 0 ? <><p>RGB + depth + pose per frame · 24 keyframes for the robot</p><button className="primary pulse" onClick={() => { setP(0); useStore.setState({ uploading: true }); }}>Export &amp; upload</button><small>Demo shortcut: SSH from the phone. In the paper, the file is exported and moved to the server separately.</small></>
        : <><code>$ scp scan.r3d robot-gpu:~/okrobot/</code><div className="pbar"><i style={{ width: p + '%' }} /></div><code>{p}% {p >= 100 ? '· done' : ''}</code></>}
    </div>
  );
}

// ---------------- server view ----------------
export function ServerView() {
  const s = useStore(); if (s.stage !== 'server' || !s.scan) return null;
  const i = SERVER_STEPS.indexOf(s.serverStep);
  const next = () => (i < SERVER_STEPS.length - 1 ? s.setServerStep(SERVER_STEPS[i + 1]) : s.toCommand());
  return (
    <div className="server">
      <header><b>robot-gpu</b><span>okrobot / build_map.py</span><nav>{SERVER_STEPS.map((k, j) => <button key={k} className={j === i ? 'on' : j < i ? 'done' : ''} onClick={() => s.setServerStep(k)}>{['OWL-ViT', 'SAM', 'CLIP', 'VoxelMap', 'Obstacles'][j]}</button>)}</nav></header>
      <div className="body">
        {s.serverStep === 'detect' && <FramePanel mode="detect" />}
        {s.serverStep === 'segment' && <FramePanel mode="segment" />}
        {s.serverStep === 'embed' && <EmbedPanel />}
        {s.serverStep === 'voxel' && <VoxelPanel />}
        {s.serverStep === 'obstacle' && <ObstaclePanel />}
      </div>
      <footer><Log step={s.serverStep} /><button className="primary arrowbtn" onClick={next} aria-label={i < SERVER_STEPS.length - 1 ? 'Next step' : 'Back to the room'} data-tip={i < SERVER_STEPS.length - 1 ? 'Next step' : 'Back to the room'}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button></footer>
    </div>
  );
}
function Log({ step }) {
  const scan = useStore(s => s.scan); const n = scan.frames.reduce((a, f) => a + f.detections.length, 0);
  const t = { detect: `[owl-vit] 24 frames × 200 ScanNet200 queries → ${n} boxes`, segment: `[sam] ${n} box prompts → ${n} masks`, embed: `[clip] ${n} crops → ${n} × ${S.EMB_D}-d vectors (simulated)`, voxel: `[voxelmap] back-projected → ${scan.voxels.length.toLocaleString()} voxels @ 5 cm`, obstacle: `[navgrid] ${S.GW}×${S.GD} cells @ 10 cm, inflated 20 cm` }[step];
  return <code className="log">{t}</code>;
}
function useTicker(n, ms, on = true) { const [i, setI] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => setI(v => (v + 1) % n), ms); return () => clearInterval(t); }, [n, ms, on]); return [i, setI]; }

function FramePanel({ mode }) {
  const scan = useStore(s => s.scan); const [auto, setAuto] = useState(true); const [i, setI] = useTicker(S.KF, 900, auto);
  const cv = useRef(); const f = scan.frames[i]; const img = scan.images[i];
  useEffect(() => {
    const c = cv.current; if (!c || !img) return; const ctx = c.getContext('2d'); const im = new Image();
    im.onload = () => {
      ctx.drawImage(im, 0, 0, S.IMG_W, S.IMG_H);
      if (mode === 'segment') {
        const ov = ctx.getImageData(0, 0, S.IMG_W, S.IMG_H);
        for (const d of f.detections) { const id = img.idIndex[d.trueId]; const col = hex(S.labelColor(d.label)); const [x1, y1, x2, y2] = d.box; for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) { const p = y * S.IMG_W + x; if (img.idMap[p] === id) { const k = p * 4; ov.data[k] = ov.data[k] * 0.4 + col[0] * 0.6; ov.data[k + 1] = ov.data[k + 1] * 0.4 + col[1] * 0.6; ov.data[k + 2] = ov.data[k + 2] * 0.4 + col[2] * 0.6; } } }
        ctx.putImageData(ov, 0, 0);
      }
      ctx.font = '9px system-ui'; ctx.lineWidth = 1.5;
      for (const d of f.detections) { const col = S.labelColor(d.label); const [x1, y1, x2, y2] = d.box; ctx.strokeStyle = col; ctx.setLineDash(mode === 'segment' ? [3, 2] : []); ctx.strokeRect(x1 + 0.5, y1 + 0.5, x2 - x1, y2 - y1); const t = `${d.label} ${d.score.toFixed(2)}`; const w = ctx.measureText(t).width + 6; ctx.fillStyle = col; ctx.fillRect(x1, Math.max(0, y1 - 11), w, 11); ctx.fillStyle = '#000'; ctx.fillText(t, x1 + 3, Math.max(8, y1 - 3)); }
    };
    im.src = img.rgb;
  }, [i, mode, scan]);
  const swapped = f.detections.filter(d => { const it = scan.items.find(x => x.id === d.trueId); return it && it.label !== d.label; });
  return (
    <div className="framepanel">
      <div className="main"><canvas ref={cv} width={S.IMG_W} height={S.IMG_H} /><div className="frameinfo"><b>{f.id}</b> · {f.detections.length} {mode === 'detect' ? 'boxes' : 'masks'}{swapped.length > 0 && <em> · {swapped.length} label swap{swapped.length > 1 ? 's' : ''}</em>}<button onClick={() => setAuto(!auto)}>{auto ? 'Pause' : 'Play'}</button></div></div>
      <div className="strip">{scan.images.map((im, j) => <button key={j} className={j === i ? 'on' : ''} onClick={() => { setAuto(false); setI(j); }}><img src={im.rgb} alt={`keyframe ${j}`} /></button>)}</div>
    </div>
  );
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

function EmbedPanel() {
  const scan = useStore(s => s.scan);
  const crops = useMemo(() => { const best = {}; scan.frames.forEach((f, fi) => f.detections.forEach(d => { if (!best[d.trueId] || best[d.trueId].d.score < d.score) best[d.trueId] = { d, fi }; })); return Object.values(best).sort((a, b) => b.d.score - a.d.score).slice(0, 12); }, [scan]);
  const [hi, setHi] = useTicker(crops.length, 1300);
  return (
    <div className="embed">
      <div className="crops">{crops.map((c, j) => <Crop key={c.d.id} c={c} img={scan.images[c.fi]} on={j === hi} onClick={() => setHi(j)} />)}</div>
      <div className="clip"><div className="box">CLIP image encoder</div>
        {crops[hi] && <div className="vec"><b>{crops[hi].d.label}</b><Bars v={S.embed(crops[hi].d.label)} col={S.labelColor(crops[hi].d.label)} />
          <p>Most similar labels in this room:</p><ul>{nearestLabels(crops[hi].d.label, scan).map(([l, sim]) => <li key={l}><span>{l}</span><i style={{ width: Math.max(0, sim) * 100 + '%', background: S.labelColor(l) }} /><em>{sim.toFixed(2)}</em></li>)}</ul></div>}
      </div>
    </div>
  );
}
function nearestLabels(label, scan) { const ls = [...new Set(scan.items.map(i => i.label))].filter(l => l !== label); const q = S.embed(label); return ls.map(l => [l, S.dot(S.embed(l), q)]).sort((a, b) => b[1] - a[1]).slice(0, 4); }
function Crop({ c, img, on, onClick }) {
  const cv = useRef();
  useEffect(() => { const im = new Image(); im.onload = () => { const [x1, y1, x2, y2] = c.d.box; const ctx = cv.current.getContext('2d'); const w = x2 - x1, h = y2 - y1, s = Math.min(72 / w, 72 / h); ctx.clearRect(0, 0, 72, 72); ctx.drawImage(im, x1, y1, w, h, (72 - w * s) / 2, (72 - h * s) / 2, w * s, h * s); }; im.src = img.rgb; }, [c]);
  return <button className={'crop' + (on ? ' on' : '')} onClick={onClick}><canvas ref={cv} width="72" height="72" /><span>{c.d.label}</span></button>;
}
function Bars({ v, col }) { return <div className="bars">{v.map((x, i) => <i key={i} style={{ height: Math.abs(x) * 160 + '%', background: x > 0 ? col : '#64748b', alignSelf: x > 0 ? 'flex-end' : 'flex-start' }} />)}</div>; }

function VoxelPanel() {
  const scan = useStore(s => s.scan); const [colorBy, setColorBy] = useState('label');
  return (
    <div className="voxelpanel">
      <Canvas camera={{ position: [6, 5, 6], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={['#0b1220']} /><ambientLight intensity={0.8} /><directionalLight position={[4, 8, 3]} intensity={1.2} />
        <Voxels voxels={scan.voxels} colorBy={colorBy} />
        <gridHelper args={[6, 12, '#1e3a5f', '#14243a']} position={[2.5, 0, 2]} />
        <OrbitControls target={[2.5, 0.4, 2]} enablePan={false} />
      </Canvas>
      <div className="vtools"><button className={colorBy === 'label' ? 'on' : ''} onClick={() => setColorBy('label')}>Colour by top label</button><button className={colorBy === 'weight' ? 'on' : ''} onClick={() => setColorBy('weight')}>Colour by confidence</button><small>Drag to orbit</small></div>
    </div>
  );
}
function Voxels({ voxels, colorBy }) {
  const ref = useRef(); const t = useRef(0); const n = voxels.length; const maxW = useMemo(() => Math.max(...voxels.map(v => v.w)), [voxels]);
  const order = useMemo(() => voxels.map((v, i) => [v.j, i]).sort((a, b) => a[0] - b[0]).map(p => p[1]), [voxels]);
  useEffect(() => { t.current = 0; }, [voxels]);
  useEffect(() => { const m = ref.current; const c = new THREE.Color(); voxels.forEach((v, i) => { c.set(colorBy === 'label' ? S.labelColor(v.label) : new THREE.Color().setHSL(0.62 - 0.55 * Math.min(1, v.w / maxW), 0.85, 0.55)); m.setColorAt(i, c); }); m.instanceColor.needsUpdate = true; }, [voxels, colorBy]);
  useFrame((_, dt) => { const m = ref.current; if (!m) return; t.current = Math.min(1, t.current + dt / 2.5); const k = Math.floor(t.current * n); const o = new THREE.Object3D(); for (let q = 0; q < n; q++) { const v = voxels[order[q]]; const [x, y, z] = S.voxCenter(v); o.position.set(x, y, z); o.scale.setScalar(q < k ? 1 : 0.0001); o.updateMatrix(); m.setMatrixAt(order[q], o.matrix); } m.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[null, null, n]}><boxGeometry args={[S.VOXEL * 0.9, S.VOXEL * 0.9, S.VOXEL * 0.9]} /><meshStandardMaterial /></instancedMesh>;
}

function ObstaclePanel() {
  const scan = useStore(s => s.scan); const cv = useRef(); const [show, setShow] = useState(true);
  useEffect(() => { const c = cv.current, ctx = c.getContext('2d'); const k = c.width / S.GW; ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, c.width, c.height);
    for (let z = 0; z < S.GD; z++) for (let x = 0; x < S.GW; x++) { const i = z * S.GW + x; if (scan.raw[i]) ctx.fillStyle = '#e2e8f0'; else if (show && scan.infl[i]) ctx.fillStyle = '#f59e0b66'; else continue; ctx.fillRect(x * k, z * k, k - 0.5, k - 0.5); }
    ctx.strokeStyle = '#1e3a5f'; for (let x = 0; x <= S.GW; x += 10) { ctx.beginPath(); ctx.moveTo(x * k, 0); ctx.lineTo(x * k, c.height); ctx.stroke(); } for (let z = 0; z <= S.GD; z += 10) { ctx.beginPath(); ctx.moveTo(0, z * k); ctx.lineTo(c.width, z * k); ctx.stroke(); }
  }, [scan, show]);
  return <div className="obstacle"><canvas ref={cv} width={S.GW * 10} height={S.GD * 10} /><div className="vtools"><span className="key"><i style={{ background: '#e2e8f0' }} />Obstacle</span><span className="key"><i style={{ background: '#f59e0b' }} />20 cm margin</span><button className={show ? 'on' : ''} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} inflation</button><small>1 square = 1 m</small></div></div>;
}

// ---------------- minimap ----------------
export function Minimap() {
  const s = useStore(); const cv = useRef(); const full = s.mapFull; const [layers, setLayers] = useState({ heat: true, stand: true, astar: true });
  const show = s.scan && s.roomId === s.scan.roomId && ['command', 'nav', 'result'].includes(s.stage);
  useEffect(() => {
    if (!show) return; let raf; const draw = () => { const c = cv.current; if (c) paint(c, useStore.getState(), layers); raf = requestAnimationFrame(draw); }; draw(); return () => cancelAnimationFrame(raf);
  }, [show, layers]);
  if (!show) return null;
  return (
    <div className={'minimap' + (full ? ' full' : '')}>
      <canvas ref={cv} width={S.GW * (full ? 12 : 4)} height={S.GD * (full ? 12 : 4)} onClick={() => !full && s.setMapFull(true)} />
      {full && <div className="maptools"><b>Robot's map</b>{Object.keys(layers).map(k => <label key={k}><input type="checkbox" checked={layers[k]} onChange={() => setLayers({ ...layers, [k]: !layers[k] })} />{{ heat: 'CLIP match', stand: 'Standing score', astar: 'A* search' }[k]}</label>)}<Candidates /><button className="ghost" onClick={() => s.setMapFull(false)}>Close</button></div>}
      {!full && <button className="expand" onClick={() => s.setMapFull(true)} aria-label="Full-screen map">⤢</button>}
    </div>
  );
}
function Candidates() {
  const { scan, retrieval, chip } = useStore(); if (!retrieval || !chip) return <p className="muted">Pick a command to see match scores.</p>;
  const seen = {}; const rows = [];
  for (const i of retrieval.idxA) { const v = scan.voxels[i]; const key = v.label + Math.round(v.i / 6) + ',' + Math.round(v.k / 6); if (seen[key]) continue; seen[key] = 1; rows.push([v.label, retrieval.scoresA[i], i === retrieval.chosen]); if (rows.length >= 5) break; }
  return <div className="cands"><p>Top matches for <b style={{ color: A_COL }}>{chip.a}</b></p>{rows.map(([l, sc, on], j) => <div key={j} className={on ? 'on' : ''}><span>{l}</span><em>{sc.toFixed(3)}</em></div>)}</div>;
}
function paint(c, s, layers) {
  const ctx = c.getContext('2d'); const k = c.width / S.GW; const { scan, nav, retrieval, roomId } = s; const r = room(roomId);
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, c.width, c.height);
  for (let z = 0; z < S.GD; z++) for (let x = 0; x < S.GW; x++) { const i = z * S.GW + x; if (scan.raw[i]) { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(x * k, z * k, k, k); } else if (scan.infl[i]) { ctx.fillStyle = '#334155'; ctx.fillRect(x * k, z * k, k, k); } }
  const phase = nav?.phase; const leg = nav?.leg;
  if (layers.heat && retrieval && (s.stage === 'command' || phase === 'retrieve')) {
    const sc = leg === 'C' ? S.scoreVoxels(scan.voxels, s.chip.c) : retrieval.scoresA; const col = leg === 'C' ? C_COL : A_COL;
    scan.voxels.forEach((v, i) => { const t = sc[i]; if (t < 0.55) return; ctx.globalAlpha = Math.min(1, (t - 0.55) * 2.2); ctx.fillStyle = col; ctx.fillRect(Math.floor((v.i * S.VOXEL) / S.CELL) * k, Math.floor((v.k * S.VOXEL) / S.CELL) * k, k, k); }); ctx.globalAlpha = 1;
  }
  if (layers.stand && nav?.stand && ['stand', 'astar'].includes(phase)) { const sc = nav.stand.scores; let mx = 0; sc.forEach(v => { if (!isNaN(v)) mx = Math.max(mx, v); }); for (let i = 0; i < sc.length; i++) { if (isNaN(sc[i])) continue; ctx.fillStyle = `hsla(${140 - 140 * (sc[i] / mx)},80%,55%,0.55)`; ctx.fillRect((i % S.GW) * k, Math.floor(i / S.GW) * k, k, k); } if (nav.stand.best) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(nav.stand.best[0] * k - 2, nav.stand.best[1] * k - 2, k + 4, k + 4); } }
  if (layers.astar && nav?.order && phase === 'astar') { const n = Math.floor((s.navProg || 0) * nav.order.length); for (let q = 0; q < n; q++) { const i = nav.order[q]; ctx.fillStyle = q > n - 40 ? '#7dd3fc' : '#0e7490'; ctx.fillRect((i % S.GW) * k, Math.floor(i / S.GW) * k, k, k); } }
  const path = nav?.path; if (path && (phase !== 'astar' || (s.navProg || 0) > 0.95)) { ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = Math.max(2, k * 0.5); ctx.beginPath(); path.forEach(([x, z], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, (x + 0.5) * k, (z + 0.5) * k)); ctx.stroke(); }
  if (retrieval && s.chip) { const dot = (p, col, L) => { const x = p[0] / S.CELL * k, z = p[2] / S.CELL * k; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, z, Math.max(5, k * 1.4), 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(8, k * 1.6)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(L, x, z + 0.5); };
    dot(S.voxCenter(scan.voxels[retrieval.chosen]), A_COL, 'A'); dot(S.voxCenter(scan.voxels[retrieval.target]), C_COL, 'C');
    if (retrieval.idxB.length) { const pts = retrieval.idxB.slice(0, 20).map(i => S.voxCenter(scan.voxels[i])); dot([0, 1, 2].map(q => pts.reduce((a, p) => a + p[q], 0) / pts.length), B_COL, 'B'); } }
  const rb = live.robot[roomId]; if (rb) { ctx.save(); ctx.translate(rb.x / S.CELL * k, rb.z / S.CELL * k); ctx.rotate(-rb.yaw); ctx.fillStyle = '#7cf0ff'; ctx.beginPath(); ctx.moveTo(0, -k * 2.2); ctx.lineTo(k * 1.4, k * 1.4); ctx.lineTo(-k * 1.4, k * 1.4); ctx.fill(); ctx.restore(); }
  const ch = r.character; const cp = charPos(r); ctx.fillStyle = ch.color; ctx.beginPath(); ctx.arc(cp[0] / S.CELL * k, cp[1] / S.CELL * k, Math.max(3, k * 1.2), 0, 7); ctx.fill();
}

// ---------------- command + nav + result ----------------
export function CommandBar() {
  const s = useStore(); if (s.stage !== 'command' || !s.scan) return null; const r = room(s.roomId); const chips = chipsFor(r, s.scan.items);
  return (
    <div className="command">
      {s.useOldMap && <p className="warn">Using the old map from before the room changed.</p>}
      <Voice />
      <p className="or">Or tap a suggestion:</p>
      <div className="chips">{chips.length === 0 && <span className="muted">No movable objects yet. Add some in Build mode.</span>}{chips.map((c, i) => <button key={i} className={'chip' + (s.chip === c ? ' on' : '')} onClick={() => { s.pickChip(c); useStore.setState({ transcript: '' }); }}>Move the <b style={{ color: A_COL }}>{c.a}</b> from the <b style={{ color: B_COL }}>{c.b}</b> to the <b style={{ color: C_COL }}>{c.c}</b></button>)}</div>
      <button className="primary go" disabled={!s.chip} onClick={s.go}>Send to robot</button>
    </div>
  );
}
const chipText = c => `Move the ${c.a}${c.b ? ` from the ${c.b}` : ''} to the ${c.c}`;
export function parseCommand(text, labels) {
  const t = ' ' + text.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const L = [...new Set([...labels, 'floor'])].sort((a, b) => b.length - a.length);
  const find = (from) => { let best = null; for (const l of L) { const i = t.indexOf(' ' + l, from); if (i >= 0 && (!best || i < best.i)) best = { l, i }; } return best; };
  const iFrom = t.indexOf(' from '), iTo = t.lastIndexOf(' to ');
  const a = find(0); const b = iFrom >= 0 ? find(iFrom) : null; const c = iTo >= 0 ? find(iTo) : null;
  if (!a || !c || a.l === c.l) return null; return { a: a.l, b: b && b.i < (iTo >= 0 ? iTo : 1e9) ? b.l : null, c: c.l };
}
function Voice() {
  const s = useStore(); const [mode, setMode] = useState('idle'); const [note, setNote] = useState(''); const bars = useRef([]); const stop = useRef(null);
  useEffect(() => () => stop.current && stop.current(), []);
  const finish = (text) => {
    useStore.setState({ listening: false }); setMode('idle'); if (stop.current) { stop.current(); stop.current = null; }
    const labels = s.scan.items.map(i => i.label); const cmd = parseCommand(text, labels);
    if (!cmd) { setNote('Didn\'t catch an object and a destination. Try: "Move the mug to the sink".'); return; }
    setNote(''); const r = room(s.roomId); const known = chipsFor(r, s.scan.items).find(c => c.a === cmd.a && c.c === cmd.c && (!cmd.b || c.b === cmd.b));
    s.pickChip(known || { a: cmd.a, b: cmd.b, c: cmd.c, free: true });
  };
  const animate = (getLevel) => { let raf; const tick = () => { bars.current.forEach((el, i) => { if (el) el.style.transform = `scaleY(${0.15 + getLevel(i)})`; }); raf = requestAnimationFrame(tick); }; tick(); return () => cancelAnimationFrame(raf); };
  const simulate = () => {
    const r = room(s.roomId); const first = s.chip || chipsFor(r, s.scan.items)[0]; if (!first) { finish(''); return; } const target = chipText(first); let k = 0; useStore.setState({ transcript: '' });
    const stopAnim = animate(i => 0.5 + 0.5 * Math.abs(Math.sin(performance.now() / 120 + i * 0.7)) * Math.random());
    const id = setInterval(() => { k += 2; useStore.setState({ transcript: target.slice(0, k) }); if (k >= target.length) { clearInterval(id); setTimeout(() => finish(target), 350); } }, 45);
    stop.current = () => { clearInterval(id); stopAnim(); };
  };
  const start = async () => {
    if (mode === 'listening') { finish(useStore.getState().transcript); return; }
    setMode('listening'); setNote(''); useStore.setState({ listening: true, transcript: '' });
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      if (!SR || !navigator.mediaDevices) throw new Error('no speech');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 64; ctx.createMediaStreamSource(stream).connect(an); const data = new Uint8Array(an.frequencyBinCount);
      const stopAnim = animate(i => { an.getByteFrequencyData(data); return data[(i % data.length)] / 255; });
      const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; let final = '';
      rec.onresult = e => { let txt = ''; for (const res of e.results) txt += res[0].transcript; final = txt; useStore.setState({ transcript: txt }); };
      rec.onend = () => finish(final); rec.onerror = () => { stop.current && stop.current(); stop.current = null; simulate(); };
      stop.current = () => { stopAnim(); try { rec.stop(); } catch {} stream.getTracks().forEach(t => t.stop()); ctx.close(); };
      rec.start();
    } catch { setNote('Microphone not available here, so this is a simulated voice command.'); simulate(); }
  };
  return (
    <div className={'voice ' + mode}>
      <button className="mic" onClick={start} aria-label={mode === 'listening' ? 'Stop listening' : 'Speak a command'}>
        <svg viewBox="0 0 24 24" width="26" height="26"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
      </button>
      <div className="vbody">
        <div className="wave">{Array.from({ length: 28 }, (_, i) => <i key={i} ref={el => (bars.current[i] = el)} />)}</div>
        <p className="transcript">{s.transcript ? <>“{s.transcript}”</> : mode === 'listening' ? 'Listening…' : 'Tap the mic and say: "Move the … from the … to the …"'}</p>
        {note && <small>{note}</small>}
      </div>
    </div>
  );
}

export function NavCard() {
  const s = useStore(); if (s.stage !== 'nav' || !s.nav) return null;
  if (s.nav.phase === 'grasp') return <div className="navcard"><b>{s.nav.missing ? 'Nothing to grasp' : 'Grasp skipped in this version'}</b><span>{s.nav.missing ? 'The map says the object is here, but it is not.' : 'In the paper: AnyGrasp proposes grasps from one RGB-D view, LangSam keeps those on the right object.'}</span></div>;
  return null;
}
export function Result() {
  const s = useStore(); if (s.stage !== 'result' || !s.result) return null; const r = s.result;
  return (
    <div className={'result ' + (r.ok ? 'ok' : 'bad')}>
      <b>{r.type}</b><p>{r.why}</p>
      <div className="row"><button className="primary" onClick={() => { live.robot[s.roomId] = null; s.toCommand(); }}>New command</button><button className="ghost" onClick={s.toOverview}>Back to house</button></div>
    </div>
  );
}
export function Intro() {
  const stage = useStore(s => s.stage); const b = useStore(s => s.build); const openBuild = useStore(s => s.openBuild); if (stage !== 'overview' || b) return null;
  return <div className="intro"><h1>OK-Robot House</h1><p>Tap someone in the house to scan their room, watch the robot build its memory, then send it on a job.</p><BuildButton onClick={() => openBuild()} /></div>;
}

export function Anchors() {
  const s = useStore(); const list = anchorList(s); const refs = useRef({});
  useEffect(() => { let raf; const tick = () => { const a = live.anchors || {}; for (const [id, el] of Object.entries(refs.current)) { if (!el) continue; const p = a[id]; if (!p || !p.vis) { el.style.visibility = 'hidden'; continue; } el.style.visibility = 'visible'; el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`; } raf = requestAnimationFrame(tick); }; tick(); return () => cancelAnimationFrame(raf); }, []);
  return <div className="anchors">{list.map(a => a.kind === 'tag'
    ? <button key={a.id} ref={el => (refs.current[a.id] = el)} className="tag" style={{ '--c': a.room.character.color }} onClick={() => s.enterRoom(a.room.id)}><b>{a.room.character.name}</b><span>{a.room.name}</span></button>
    : <div key={a.id} ref={el => (refs.current[a.id] = el)} className="pin" style={{ '--c': a.col }}><b>{a.letter}</b>{a.text}</div>)}</div>;
}

function Avatar({ r }) {
  const pic = useStore(s => s.portraits[r.id]); if (pic) return <img className="avatar" src={pic} alt="" style={{ background: '#dff1f7' }} />;
  const hair = ['#3b2a20', '#c9a24b', '#1d1d1d', '#7a3b2a'][ROOMS.indexOf(r) % 4];
  return <svg viewBox="0 0 64 64" className="avatar"><circle cx="32" cy="32" r="31" fill="#dff1f7" /><path d="M10 62c2-14 11-20 22-20s20 6 22 20z" fill={r.character.color} /><circle cx="32" cy="27" r="13" fill="#e8b98f" /><path d="M19 25c0-9 6-14 13-14s13 5 13 14c-4-5-9-6-13-6s-9 1-13 6z" fill={hair} /><circle cx="27" cy="28" r="1.6" fill="#1d1d1d" /><circle cx="37" cy="28" r="1.6" fill="#1d1d1d" /><path d="M28 34q4 3 8 0" stroke="#9a5b3a" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>;
}
const ShuffleIcon = () => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 7h4c4 0 6 10 10 10h4M3 17h4c1.6 0 2.8-1.6 3.8-3.5M14 7.8C14.9 7.3 15.9 7 17 7h4M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const RobotAvatar = () => { const pic = useStore(s => s.portraits.robot); if (pic) return <img className="avatar" src={pic} alt="" style={{ background: '#0b1220' }} />; return <svg viewBox="0 0 64 64" className="avatar"><circle cx="32" cy="32" r="31" fill="#0b1220" /><rect x="29" y="14" width="5" height="34" fill="#d7dbe0" /><rect x="22" y="12" width="20" height="10" rx="3" fill="#20242a" stroke="#7cf0ff" /><circle cx="32" cy="17" r="2.5" fill="#7cf0ff" /><rect x="34" y="30" width="16" height="4" fill="#f2c14e" /><ellipse cx="32" cy="50" rx="13" ry="5" fill="#2b2f36" /></svg>; };
export function Profile() {
  const s = useStore(); const [open, setOpen] = useState(false);
  if (!s.roomId || ['overview', 'server'].includes(s.stage) || s.build) return null;
  const r = room(s.roomId);
  if (s.stage === 'nav') {
    const phases = ['retrieve', 'stand', 'astar', 'drive', 'face', 'grasp', 'drop', 'done']; const leg = s.nav?.leg === 'C' ? 0.5 : 0; const k = Math.max(0, phases.indexOf(s.nav?.phase));
    const prog = Math.round(Math.min(1, leg + (k / phases.length) * 0.5) * 100); const top = s.retrieval ? Math.round(Math.max(0, s.retrieval.scoresA[s.retrieval.chosen]) * 100) : 0;
    return (
      <div className={'profile robot' + (open ? ' open' : '')}>
        <button className="pf-head" onClick={() => setOpen(!open)} aria-expanded={open}><RobotAvatar /><span><b>OK-Robot</b><em>Mobile manipulator · head RGB-D camera</em></span></button>
        <div className="pf-body">
          <div className="stats">{[['Task', prog], ['Match score', top], ['Battery', 82]].map(([a, v]) => <div key={a}><span>{a}</span><i><b style={{ width: v + '%', background: '#7cf0ff' }} /></i></div>)}</div>
          <p className="why"><b>Current job:</b> move the {s.chip?.a}{s.chip?.b ? ` from the ${s.chip.b}` : ''} to the {s.chip?.c}. It only knows the room through the voxel map built from {r.character.name}'s scan.</p>
        </div>
      </div>
    );
  }
  const pf = r.profile; const v = s.clutter[r.id]; const label = v < 20 ? 'Organized' : v < 60 ? 'Lived-in' : v < 85 ? 'Messy' : 'Truly cluttered';
  return (
    <div className={'profile' + (open ? ' open' : '')}>
      <button className="pf-head" onClick={() => setOpen(!open)} aria-expanded={open}><Avatar r={r} /><span><b>{r.character.name}</b><em>{pf.job}</em></span></button>
      <div className="pf-body">
        <div className="stats">{pf.stats.map(([k, v]) => <div key={k}><span>{k}</span><i><b style={{ width: v + '%', background: v < 34 ? '#e5484d' : v < 60 ? '#f2b33d' : '#3fb950' }} /></i></div>)}</div>
        <p className="why"><b>Why OK-Robot:</b> {pf.why}</p>
        {['enter', 'command', 'result'].includes(s.stage) && <div className="pf-room">
          <label className="clutter"><span>Clutter <em>{label}</em></span><input type="range" min="0" max="100" value={v} onChange={e => s.setClutter(+e.target.value)} aria-label="Clutter level" /></label>
          <div className="pf-tools">
            <button className="iconbtn" onClick={s.shuffle} data-tip="Shuffle: rearrange objects at this clutter level" aria-label="Shuffle room"><ShuffleIcon /></button>
            <button className="iconbtn" onClick={() => s.openBuild(r.id)} data-tip="Build: design your own room and test with OK-Robot" aria-label="Build: design your own room and test with OK-Robot"><BuildIcon /></button>
          </div>
        </div>}
      </div>
    </div>
  );
}

// ---------------- Build Mode panel (Sims-style catalogue) ----------------
function Thumb({ c }) {
  const [w, h, d] = c.size; const m = Math.max(w + d, h * 1.6, 0.4); const k = 46 / m; const W = w * k, D = d * k, H = h * k;
  const cx = 32, by = 52; const A = [cx - W * 0.87 * 0.5 + D * 0.87 * 0.5, by]; const col = c.color;
  const p = (x, y, z) => [cx + (x - z) * 0.87, by - (x + z) * 0.5 - y];
  const top = [p(0, H, 0), p(W, H, 0), p(W, H, D), p(0, H, D)], left = [p(0, 0, D), p(W, 0, D), p(W, H, D), p(0, H, D)], right = [p(W, 0, 0), p(W, 0, D), p(W, H, D), p(W, H, 0)];
  const pts = a => a.map(q => q.join(',')).join(' ');
  return <svg viewBox="0 0 64 60" className="thumb"><ellipse cx="32" cy="54" rx="22" ry="4" fill="rgba(0,0,0,.12)" /><g transform={`translate(${(W - D) * 0.0},${-(W + D) * 0.0 + (by - 52)})`}><polygon points={pts(left)} fill={col} style={{ filter: 'brightness(.8)' }} /><polygon points={pts(right)} fill={col} style={{ filter: 'brightness(.65)' }} /><polygon points={pts(top)} fill={col} /></g></svg>;
}
export function BuildPanel() {
  const s = useStore(); const b = s.build; const [q, setQ] = useState(''); if (!b) return null;
  const list = CATALOG.filter(c => (q ? c.label.includes(q.toLowerCase()) : c.cat === b.cat));
  const r = room(b.roomId);
  return (
    <div className="buildpanel">
      <div className="bp-rooms">
        <b>Rooms</b>
        <div className="roomtabs">{ROOMS.map(x => <button key={x.id} className={x.id === b.roomId ? 'on' : ''} onClick={() => { s.setBuild({ roomId: x.id, selected: null }); live.pan = [0, 0]; }}>{x.name}</button>)}<button className="add" onClick={s.addRoom} title="Add a room">+ Room</button></div>
        <div className="styles"><span>Floor</span>{['planks', 'tile', 'carpet'].map(k => <button key={k} className={(r.floorKind || '') === k ? 'on' : ''} onClick={() => s.setRoomStyle({ floorKind: k })}>{k}</button>)}</div>
        <div className="styles"><span>Walls</span>{['plain', 'stripe', 'dots'].map(k => <button key={k} className={(r.wallKind || '') === k ? 'on' : ''} onClick={() => s.setRoomStyle({ wallKind: k })}>{k}</button>)}</div>
        <button className="primary done" onClick={s.closeBuild}>Done</button>
      </div>
      <div className="bp-cats">{CATS.map(c => <button key={c} className={!q && c === b.cat ? 'on' : ''} onClick={() => { setQ(''); s.setBuild({ cat: c }); }}>{c}</button>)}</div>
      <div className="bp-items">
        <div className="bp-search"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search ScanNet200 classes" aria-label="Search classes" /><span>{list.length} items</span></div>
        <div className="grid">{list.map(c => <button key={c.label} className={'tile' + (b.placing?.label === c.label && !b.placing.keepId ? ' on' : '')} onClick={() => s.startPlace(c)}><Thumb c={c} /><span>{c.label}</span></button>)}</div>
      </div>
    </div>
  );
}
export function BuildToolbar() {
  const s = useStore(); const b = s.build; if (!b) return null;
  const it = b.selected ? getItems(b.roomId, s.clutter[b.roomId], s.seed[b.roomId]).find(i => i.id === b.selected) : null;
  if (b.placing) return <div className="buildbar"><span>Placing <b>{b.placing.label}</b>. Tap to drop{b.placing.small ? ' (on floor or a surface)' : ''}.</span><button onClick={s.rotate}>Rotate (R)</button><button onClick={() => s.setBuild({ placing: null })}>Cancel (Esc)</button></div>;
  if (it) return <div className="buildbar"><span>Selected <b>{it.label}</b></span><button onClick={s.moveSelected}>Move</button><button onClick={s.rotate}>Rotate</button><button className="danger" onClick={s.deleteSelected}>Delete</button></div>;
  return <div className="buildbar hint"><span>Build mode: pick an item below, or tap something in the room to edit it.</span></div>;
}

// ---------------- POV cues ----------------
export function povOf(s) { if (s.build || s.stage === 'overview') return 'house'; if (s.stage === 'server') return 'server'; if (s.stage === 'nav') return 'robot'; return 'char'; }
function povText(s, pov) { const r = s.roomId && room(s.roomId); return { house: ['House view', 'Pick a person or build'], server: ["Robot's computer", 'Processing your scan'], robot: ["Robot's head camera", 'You are seeing what the robot sees'], char: [r ? (r.character.name === 'You' ? 'Your eyes' : `${r.character.name}'s eyes`) : 'First person', 'First-person view'] }[pov]; }
export function PovBadge() {
  const s = useStore(); const pov = povOf(s); if (pov === 'house') return null; const [t, sub] = povText(s, pov); const r = s.roomId && room(s.roomId);
  return <div className={'povbadge pov-' + pov} style={{ '--c': pov === 'char' ? r?.character.color : undefined }}><i />{'Viewing as: '}<b>{t}</b></div>;
}
export function PovTransition() {
  const s = useStore(); const pov = povOf(s); const prev = useRef(pov); const [show, setShow] = useState(null);
  useEffect(() => { if (prev.current !== pov) { if (pov !== 'house') { setShow(pov); const t = setTimeout(() => setShow(null), 1700); prev.current = pov; return () => clearTimeout(t); } prev.current = pov; } }, [pov]);
  if (!show) return null; const r = s.roomId && room(s.roomId);
  const msg = { robot: ['You are now the robot', "Everything from here is the robot's head camera"], server: ["Switching to the robot's computer", 'The heavy models run here, not on the phone'], char: r?.character.name === 'You' ? ['This is your view', 'First person, in your test room'] : [`You are ${r?.character.name || 'the character'}`, 'Seeing through their eyes'] }[show];
  return <div className={'povflash pov-' + show} style={{ '--c': r?.character.color }}><div><b>{msg[0]}</b><span>{msg[1]}</span></div></div>;
}
export function RobotHUD() {
  const stage = useStore(s => s.stage); if (stage !== 'nav') return null;
  return <div className="robothud" aria-hidden="true"><i className="c1" /><i className="c2" /><i className="c3" /><i className="c4" /><span className="rec">ROBOT CAM · head camera</span><span className="cross" /></div>;
}

const BuildIcon = () => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M5.5 10v9.5h5v-5h3v5h5V10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="m17 3 4 4-1.5 1.5-4-4z" fill="currentColor" /></svg>;
export function BuildButton({ onClick, className = 'ghost' }) {
  return <button className={className + ' buildbtn'} onClick={onClick} data-tip="Design your own room and test with OK-Robot" aria-label="Build: design your own room and test with OK-Robot"><BuildIcon /><span>Build</span></button>;
}
