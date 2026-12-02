// Back-projection: pixel (u,v) + depth Z + camera intrinsics K + pose → 3D point in the room.
import { useState } from 'react';
import * as THREE from 'three';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat } from './kit.jsx';

const f = (S.IMG_H / 2) / Math.tan((S.FOV * Math.PI / 180) / 2), cx = S.IMG_W / 2, cy = S.IMG_H / 2;
export default function BackProjection({ scan, room }) {
  const [i, setI, , image] = useKeyframe(scan, 5);
  const [px, setPx] = useState([200, 150]); const [view, setView] = useState('rgb');
  if (!scan) return <NeedsScan />;
  const [u, v] = px; const Z = S.depthAt(image.depthRaw, u, v);
  const cam = S.makeCamera(image.camPos, image.yaw);
  const pc = Z ? [(u - cx) / f * Z, -(v - cy) / f * Z, -Z] : null; // camera frame (three.js: looks down -Z, y up)
  const pw = pc ? new THREE.Vector3(...pc).applyMatrix4(cam.matrixWorld).toArray() : null;
  const id = image.idMap[v * S.IMG_W + u]; const itemId = Object.entries(image.idIndex).find(([, x]) => x === id)?.[0]; const item = scan.items.find(t => t.id === itemId);
  const fmt = a => a.map(x => x.toFixed(2)).join(', ');
  const paint = (ctx) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(u, v, 6, 0, 7); ctx.stroke(); ctx.strokeStyle = '#f28c28'; ctx.beginPath(); ctx.moveTo(u - 10, v); ctx.lineTo(u + 10, v); ctx.moveTo(u, v - 10); ctx.lineTo(u, v + 10); ctx.stroke(); };
  const shown = view === 'depth' ? { ...image, rgb: image.depth } : image;
  // top-down mini map (room metres → svg)
  const k = 56, W = 5 * k, H = 4 * k; const cp = image.camPos; const dir = [-Math.sin(image.yaw), -Math.cos(image.yaw)];
  return (
    <div className="c-grid">
      <div>
        <FrameCanvas image={shown} paint={paint} deps={[u, v, view]} onPointer={(t, p) => t !== 'move' && setPx(p)} className="crosshair" />
        <div className="c-chips"><button className={view === 'rgb' ? 'on' : ''} onClick={() => setView('rgb')}>Colour</button><button className={view === 'depth' ? 'on' : ''} onClick={() => setView('depth')}>Depth (LiDAR)</button></div>
        <FramePicker scan={scan} i={i} setI={setI} />
      </div>
      <div className="c-side">
        <p>Every Record3D frame is a <b>posed RGB-D frame</b>: a colour image, a depth value for every pixel, and the phone's pose. That is enough to place any pixel in 3D. Tap the image.</p>
        <div className="c-math">
          <div>1 · Pixel and depth: <b>u = {u}, v = {v}</b>, <b>Z = {Z ? Z.toFixed(2) + ' m' : 'no depth'}</b></div>
          <div>2 · Intrinsics K: f = {f.toFixed(1)} px, centre = ({cx}, {cy})</div>
          <div>3 · Camera frame: X = (u − cₓ)·Z / f, Y = −(v − c_y)·Z / f (image rows go down) → <b>{pc ? fmt(pc) : '—'}</b> m</div>
          <div>4 · World frame: p = R·X + t (phone pose) → <b>{pw ? fmt(pw) : '—'}</b> m</div>
        </div>
        <Stat k="Pixel belongs to" v={item ? item.label : id ? 'object' : 'wall / floor'} />
        <svg viewBox={`-10 -10 ${W + 20} ${H + 20}`} className="c-map" role="img" aria-label="Top-down view of the room">
          <rect x="0" y="0" width={W} height={H} fill="#f3ead6" stroke="#e6dcc7" />
          {scan.items.map(t => <rect key={t.id} x={(t.pos[0] - t.size[0] / 2) * k} y={(t.pos[2] - t.size[2] / 2) * k} width={t.size[0] * k} height={t.size[2] * k} fill={t.id === itemId ? '#9b5de5' : t.kind === 'furniture' ? '#cbbfa5' : '#9a9080'} />)}
          <polygon points={`${cp[0] * k},${cp[1] * k} ${(cp[0] + (dir[0] * Math.cos(0.6) - dir[1] * Math.sin(0.6)) * 1.2) * k},${(cp[1] + (dir[0] * Math.sin(0.6) + dir[1] * Math.cos(0.6)) * 1.2) * k} ${(cp[0] + (dir[0] * Math.cos(-0.6) - dir[1] * Math.sin(-0.6)) * 1.2) * k},${(cp[1] + (dir[0] * Math.sin(-0.6) + dir[1] * Math.cos(-0.6)) * 1.2) * k}`} fill="rgba(14,159,184,.2)" />
          {pw && <line x1={cp[0] * k} y1={cp[1] * k} x2={pw[0] * k} y2={pw[2] * k} stroke="#f28c28" strokeWidth="2" />}
          <circle cx={cp[0] * k} cy={cp[1] * k} r="6" fill="#0e9fb8" />{pw && <circle cx={pw[0] * k} cy={pw[2] * k} r="5" fill="#f28c28" stroke="#fffaf0" />}
        </svg>
        <p className="c-note">Top-down view of {room?.name || 'the room'}: phone (cyan), its view, and where your pixel lands (orange). OK-Robot does this for every masked pixel of every frame, then sorts the points into 5 cm voxels.</p>
      </div>
    </div>
  );
}
