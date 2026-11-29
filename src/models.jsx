// Procedural "dollhouse" models. Every model fits inside its item's bounding box (size w,h,d, centred),
// so the simulation (boxes, masks, voxels) stays valid. Local frame: front = +z, back = -z.
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { tex } from './textures.js';

const M = ({ c, r = 0.7, m = 0, map, e }) => <meshStandardMaterial color={c} roughness={r} metalness={m} map={map || null} emissive={e || '#000'} />;
const RB = ({ s, p = [0, 0, 0], c, r = 0.02, map, rough, rot }) => <RoundedBox args={s} radius={Math.min(r, ...s.map(v => v / 2 - 0.001))} smoothness={3} position={p} rotation={rot} castShadow receiveShadow><M c={c} map={map} r={rough} /></RoundedBox>;
const Bx = ({ s, p = [0, 0, 0], c, map, rough, rot }) => <mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s} /><M c={c} map={map} r={rough} /></mesh>;
const Cy = ({ r1, r2, h, p = [0, 0, 0], c, seg = 20, rot, rough, m }) => <mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r1, r2 ?? r1, h, seg]} /><M c={c} r={rough} m={m} /></mesh>;
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const legs4 = (w, d, h, y, c, inset = 0.05, r = 0.025) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <Cy key={i} r1={r} r2={r * 0.8} h={h} p={[a * (w / 2 - inset), y, b * (d / 2 - inset)]} c={c} seg={10} />);
function lathe(points, c, p = [0, 0, 0], rough = 0.4) { const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24); return <mesh geometry={g} position={p} castShadow receiveShadow><M c={c} r={rough} /></mesh>; }

// ---------------- furniture ----------------
function Table({ w, h, d, c, top = 0.04 }) { return <group><RB s={[w, top, d]} p={[0, h / 2 - top / 2, 0]} c={c} map={tex.wood} r={0.015} />{legs4(w, d, h - top, -top / 2, shade(c, 0.8))}</group>; }
function Cabinet({ w, h, d, c, top, drawers = 2, doors = 0 }) {
  const fr = shade(c, 1.08);
  return <group>
    <RB s={[w, h - (top ? 0.04 : 0), d]} p={[0, top ? -0.02 : 0, 0]} c={c} map={tex.wood} r={0.012} />
    {top && <RB s={[w + 0.02, 0.04, d + 0.02]} p={[0, h / 2 - 0.02, 0]} c={top} r={0.01} rough={0.35} />}
    {Array.from({ length: drawers }, (_, i) => { const dh = (h * 0.8) / Math.max(1, drawers + doors); const y = h / 2 - 0.1 - dh / 2 - i * dh; return <group key={i}><Bx s={[w - 0.06, dh - 0.03, 0.01]} p={[0, y, d / 2 + 0.002]} c={fr} /><Bx s={[w * 0.25, 0.015, 0.02]} p={[0, y, d / 2 + 0.015]} c="#c9ccd1" /></group>; })}
    {doors > 0 && [-1, 1].map(s => <group key={s}><Bx s={[w / 2 - 0.04, h * 0.45, 0.01]} p={[s * w / 4, -h * 0.2, d / 2 + 0.002]} c={fr} /><Bx s={[0.015, 0.12, 0.02]} p={[s * 0.04, -h * 0.12, d / 2 + 0.015]} c="#c9ccd1" /></group>)}
  </group>;
}
function Counter({ w, h, d, c }) { return <Cabinet w={w} h={h} d={d} c={c} top="#e9e4da" drawers={1} doors={1} />; }
function Stove({ w, h, d }) {
  return <group><RB s={[w, h - 0.03, d]} p={[0, -0.015, 0]} c="#d9dde2" r={0.01} rough={0.3} /><Bx s={[w, 0.03, d]} p={[0, h / 2 - 0.015, 0]} c="#1e2125" rough={0.2} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <mesh key={i} position={[a * w / 4.5, h / 2 + 0.003, b * d / 4.5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.07, 0.008, 6, 20]} /><M c="#55595f" m={0.5} /></mesh>)}
    <Bx s={[w * 0.75, h * 0.38, 0.01]} p={[0, -h * 0.12, d / 2 + 0.003]} c="#2a2e33" rough={0.1} /><Bx s={[w * 0.6, 0.02, 0.03]} p={[0, h * 0.12, d / 2 + 0.02]} c="#b8bcc2" />
    {[-0.3, -0.1, 0.1, 0.3].map((x, i) => <Cy key={i} r1={0.018} h={0.02} p={[x * w, h * 0.36, d / 2 + 0.01]} rot={[Math.PI / 2, 0, 0]} c="#2a2e33" />)}</group>;
}
function Sink({ w, h, d, c }) {
  return <group><Cabinet w={w} h={h} d={d} c={c} top="#e9e4da" drawers={0} doors={1} />
    <Bx s={[w * 0.62, 0.02, d * 0.6]} p={[0, h / 2 + 0.001, 0.02]} c="#9aa6ae" rough={0.2} />
    <Cy r1={0.015} h={0.22} p={[0, h / 2 + 0.11, -d / 2 + 0.08]} c="#cfd4d9" m={0.8} rough={0.2} />
    <Cy r1={0.012} h={0.14} p={[0, h / 2 + 0.21, -d / 2 + 0.14]} rot={[Math.PI / 2, 0, 0]} c="#cfd4d9" m={0.8} rough={0.2} /></group>;
}
function Fridge({ w, h, d }) {
  return <group><RB s={[w, h, d]} c="#eef2f4" r={0.04} rough={0.25} /><Bx s={[w - 0.02, 0.008, 0.01]} p={[0, h * 0.15, d / 2 + 0.001]} c="#c9d0d4" />
    <RB s={[0.03, 0.35, 0.04]} p={[w / 2 - 0.08, h * 0.32, d / 2 + 0.03]} c="#b8bec4" r={0.012} /><RB s={[0.03, 0.25, 0.04]} p={[w / 2 - 0.08, -h * 0.05, d / 2 + 0.03]} c="#b8bec4" r={0.012} />
    <Bx s={[0.12, 0.09, 0.005]} p={[-w * 0.2, h * 0.3, d / 2 + 0.004]} c="#f2c14e" /><Bx s={[0.08, 0.11, 0.005]} p={[-w * 0.05, h * 0.34, d / 2 + 0.004]} c="#e0664f" /></group>;
}
function DishRack({ w, h, d }) {
  return <group><Bx s={[w, 0.02, d]} p={[0, -h / 2 + 0.01, 0]} c="#9fb0bb" />{Array.from({ length: 8 }, (_, i) => <Bx key={i} s={[0.006, h * 0.9, d * 0.85]} p={[-w / 2 + 0.04 + i * (w - 0.08) / 7, 0, 0]} c="#cfd8de" m={0.6} />)}
    <Cy r1={0.09} h={0.01} p={[-w * 0.15, 0.02, 0]} rot={[0, 0, Math.PI / 2]} c="#ffffff" /><Cy r1={0.09} h={0.01} p={[w * 0.05, 0.02, 0]} rot={[0, 0, Math.PI / 2]} c="#f6d8a8" /></group>;
}
function Chair({ w, h, d, c }) {
  const sh = h * 0.5; return <group><RB s={[w, 0.05, d]} p={[0, -h / 2 + sh, 0]} c={c} map={tex.wood} r={0.015} />{legs4(w, d, sh, -h / 2 + sh / 2, shade(c, 0.8), 0.04, 0.018)}
    <RB s={[w, h - sh, 0.04]} p={[0, -h / 2 + sh + (h - sh) / 2, -d / 2 + 0.02]} c={c} map={tex.wood} r={0.015} /></group>;
}
function OfficeChair({ w, h, d, c }) {
  const sh = h * 0.48; return <group><RB s={[w, 0.09, d * 0.9]} p={[0, -h / 2 + sh, 0]} c={c} r={0.04} /><RB s={[w * 0.9, h - sh - 0.05, 0.08]} p={[0, -h / 2 + sh + (h - sh) / 2, -d / 2 + 0.06]} c={c} r={0.04} />
    <Cy r1={0.025} h={sh - 0.08} p={[0, -h / 2 + (sh - 0.08) / 2 + 0.05, 0]} c="#8a9099" m={0.6} />
    {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <group key={i}><Bx s={[0.03, 0.025, w / 2]} p={[Math.sin(a) * w / 4, -h / 2 + 0.05, Math.cos(a) * w / 4]} rot={[0, a, 0]} c="#2b2f36" /><mesh position={[Math.sin(a) * w / 2.1, -h / 2 + 0.025, Math.cos(a) * w / 2.1]}><sphereGeometry args={[0.025, 10, 8]} /><M c="#111" /></mesh></group>; })}</group>;
}
function Sofa({ w, h, d, c, arm = 0.18 }) {
  const seatY = -h / 2 + 0.25; const n = w > 1.2 ? 3 : 1; const cw = (w - arm * 2) / n;
  return <group><RB s={[w, 0.2, d]} p={[0, -h / 2 + 0.13, 0]} c={shade(c, 0.85)} r={0.05} />
    {[-1, 1].map(s => <RB key={s} s={[arm, h * 0.62, d]} p={[s * (w / 2 - arm / 2), -h / 2 + h * 0.31 + 0.03, 0]} c={c} r={0.07} />)}
    <RB s={[w - 0.02, h * 0.55, d * 0.25]} p={[0, -h / 2 + h * 0.55, -d / 2 + d * 0.125]} c={c} r={0.08} />
    {Array.from({ length: n }, (_, i) => <RB key={i} s={[cw - 0.02, 0.13, d * 0.7]} p={[-w / 2 + arm + cw / 2 + i * cw, seatY + 0.05, d * 0.1]} c={shade(c, 1.08)} r={0.05} />)}
    {legs4(w, d, 0.05, -h / 2 + 0.025, '#3a2a1e', 0.06, 0.02)}</group>;
}
function Bed({ w, h, d, c }) {
  return <group><RB s={[w, 0.2, d]} p={[0, -h / 2 + 0.15, 0]} c="#8a6a4a" map={tex.wood} r={0.02} />
    <RB s={[w - 0.04, 0.18, d - 0.06]} p={[0, -h / 2 + 0.34, 0.02]} c="#f4f1e8" r={0.05} />
    <RB s={[w + 0.01, 0.06, d * 0.68]} p={[0, -h / 2 + 0.44, d * 0.15]} c={c} r={0.03} />
    <RB s={[w, h * 1.5, 0.06]} p={[0, -h / 2 + h * 0.75, -d / 2 + 0.03]} c="#8a6a4a" map={tex.wood} r={0.02} />
    {legs4(w, d, 0.06, -h / 2 + 0.03, '#5a4636', 0.05, 0.025)}</group>;
}
function Shelf({ w, h, d, c, books = true, levels = 4, R }) {
  const t = 0.025; const items = [];
  for (let l = 0; l < levels; l++) { const y = -h / 2 + t + (l * (h - t)) / levels; items.push(<Bx key={'s' + l} s={[w - 0.04, t, d - 0.02]} p={[0, y, 0]} c={c} map={tex.wood} />);
    if (books && l > 0) { let x = -w / 2 + 0.05; let k = 0; while (x < w / 2 - 0.08) { const bw = 0.025 + ((l * 7 + k * 3) % 5) * 0.008; const bh = (h / levels) * (0.55 + ((l + k) % 4) * 0.08); if ((l * 13 + k * 7) % 9 === 0) { x += 0.08; k++; continue; } items.push(<Bx key={`b${l}-${k}`} s={[bw, bh, d * 0.75]} p={[x + bw / 2, y + t / 2 + bh / 2, 0.01]} c={BOOK[(l * 5 + k) % BOOK.length]} />); x += bw + 0.004; k++; } } }
  return <group>{[-1, 1].map(s => <Bx key={s} s={[t, h, d]} p={[s * (w / 2 - t / 2), 0, 0]} c={c} map={tex.wood} />)}<Bx s={[w, t, d]} p={[0, h / 2 - t / 2, 0]} c={c} map={tex.wood} /><Bx s={[w, h, 0.01]} p={[0, 0, -d / 2 + 0.005]} c={shade(c, 0.7)} />{items}</group>;
}
const BOOK = ['#b5443b', '#2f6f8f', '#e0b84a', '#3f8f5f', '#6b4f9a', '#d9d0b8', '#c26a3d', '#22313f'];
function Wardrobe({ w, h, d, c }) { return <group><RB s={[w, h, d]} c={c} map={tex.wood} r={0.015} />{[-1, 1].map(s => <group key={s}><Bx s={[w / 2 - 0.03, h - 0.12, 0.01]} p={[s * w / 4, 0.02, d / 2 + 0.002]} c={shade(c, 1.07)} map={tex.wood} /><Cy r1={0.012} h={0.2} p={[s * 0.05, 0.05, d / 2 + 0.025]} c="#c9a24b" m={0.7} /></group>)}</group>; }
function Bin({ w, h, d, c, round, weave }) {
  if (round) return <group>{lathe([[0, -h / 2], [w / 2 * 0.85, -h / 2], [w / 2, h / 2], [w / 2 * 0.94, h / 2], [w / 2 * 0.8, -h / 2 + 0.02]], c, [0, 0, 0], 0.5)}</group>;
  const t = 0.02; return <group><Bx s={[w, t, d]} p={[0, -h / 2 + t / 2, 0]} c={shade(c, 0.8)} map={weave ? tex.weave : null} />{[[0, -1], [0, 1]].map(([a, b], i) => <Bx key={i} s={[w, h, t]} p={[0, 0, b * (d / 2 - t / 2)]} c={c} map={weave ? tex.weave : null} />)}{[-1, 1].map(s => <Bx key={s} s={[t, h, d]} p={[s * (w / 2 - t / 2), 0, 0]} c={c} map={weave ? tex.weave : null} />)}</group>;
}
function Monitor({ w, h, d }) { return <group><RB s={[w, h * 0.78, 0.03]} p={[0, h * 0.1, 0]} c="#1f2329" r={0.01} /><Bx s={[w - 0.03, h * 0.7, 0.002]} p={[0, h * 0.1, 0.017]} c="#2b5f8f" /><Bx s={[0.04, h * 0.2, 0.04]} p={[0, -h * 0.35, -0.01]} c="#2b2f36" /><Bx s={[0.2, 0.015, d]} p={[0, -h / 2 + 0.008, 0]} c="#2b2f36" /></group>; }
function TV({ w, h, d }) { return <group><RB s={[w, h, d]} c="#5a4636" map={tex.wood} r={0.015} /><RB s={[w * 0.85, 0.55, 0.04]} p={[0, h / 2 + 0.3, -d / 4]} c="#15171a" r={0.01} /><Bx s={[w * 0.8, 0.5, 0.002]} p={[0, h / 2 + 0.3, -d / 4 + 0.022]} c="#24405e" /></group>; }

// ---------------- small objects ----------------
function Mug({ w, h, c }) { return <group><Cy r1={w / 2} h={h} c={c} rough={0.35} seg={24} /><Cy r1={w / 2 - 0.006} h={0.004} p={[0, h / 2 - 0.004, 0]} c="#4a2c1a" /><mesh position={[w / 2 + 0.008, 0, 0]} rotation={[0, 0, 0]}><torusGeometry args={[h * 0.28, 0.007, 8, 16, Math.PI]} /><M c={c} r={0.35} /></mesh></group>; }
const Cup = ({ w, h, c }) => <Cy r1={w / 2} r2={w * 0.38} h={h} c={c} rough={0.35} seg={24} />;
const Bowl = ({ w, h, c }) => lathe([[0.001, -h / 2], [w * 0.25, -h / 2], [w * 0.45, -h / 4], [w / 2, h / 2], [w * 0.46, h / 2], [w * 0.4, -h / 4 + 0.008], [0.001, -h / 2 + 0.008]], c);
const Plate = ({ w, h, c }) => lathe([[0.001, -h / 2], [w * 0.36, -h / 2], [w / 2, h / 2], [w * 0.47, h / 2], [w * 0.34, -h / 2 + 0.006], [0.001, -h / 2 + 0.006]], c, [0, 0, 0], 0.3);
const Bottle = ({ w, h, c }) => <group>{lathe([[0.001, -h / 2], [w / 2, -h / 2], [w / 2, h * 0.12], [w * 0.2, h * 0.32], [w * 0.18, h / 2 - 0.02], [0.001, h / 2 - 0.02]], c, [0, 0, 0], 0.15)}<Cy r1={w * 0.2} h={0.03} p={[0, h / 2 - 0.015, 0]} c="#f2f2f2" /><Cy r1={w / 2 + 0.001} h={h * 0.25} p={[0, -h * 0.1, 0]} c="#f6f1e6" /></group>;
function Pot({ w, h, c }) { return <group><Cy r1={w / 2} h={h} c={c} m={0.5} rough={0.35} seg={24} />{[-1, 1].map(s => <Bx key={s} s={[0.05, 0.02, 0.03]} p={[s * (w / 2 + 0.02), h * 0.3, 0]} c="#222" />)}<Cy r1={w / 2 + 0.005} h={0.015} p={[0, h / 2, 0]} c={shade(c, 1.2)} m={0.5} /><mesh position={[0, h / 2 + 0.025, 0]}><sphereGeometry args={[0.02, 10, 8]} /><M c="#222" /></mesh></group>; }
function Kettle({ w, h, c }) { return <group>{lathe([[0.001, -h / 2], [w * 0.45, -h / 2], [w / 2, -h / 4], [w * 0.42, h * 0.25], [w * 0.15, h * 0.4], [0.001, h * 0.42]], c, [0, 0, 0], 0.3)}<Cy r1={0.012} r2={0.02} h={w * 0.5} p={[w * 0.45, 0, 0]} rot={[0, 0, -1.0]} c={c} /><mesh position={[-w * 0.05, h * 0.38, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[w * 0.28, 0.01, 6, 16, Math.PI]} /><M c="#222" /></mesh></group>; }
const Book = ({ w, h, d, c }) => <group><Bx s={[w, h, d]} c={c} /><Bx s={[w - 0.01, h - 0.008, d + 0.002]} p={[0.004, 0, 0]} c="#f3eee0" /><Bx s={[0.008, h + 0.002, d]} p={[-w / 2 + 0.004, 0, 0]} c={shade(c, 0.8)} /></group>;
const Soft = ({ w, h, d, c, map }) => <RB s={[w, h, d]} c={c} r={Math.min(0.06, h / 2.1)} map={map} rough={0.95} />;
function Remote({ w, h, d, c }) { return <group><RB s={[w, h, d]} c={c} r={0.01} />{[0, 1, 2, 3].map(i => <Bx key={i} s={[w * 0.5, 0.004, 0.012]} p={[0, h / 2 + 0.001, -d / 3 + i * 0.03]} c={i === 0 ? '#e0664f' : '#666'} />)}</group>; }
function Backpack({ w, h, d, c }) { return <group><RB s={[w, h, d * 0.8]} p={[0, 0, -d * 0.1]} c={c} r={0.07} rough={0.9} /><RB s={[w * 0.75, h * 0.45, d * 0.3]} p={[0, -h * 0.15, d * 0.3]} c={shade(c, 1.15)} r={0.05} rough={0.9} /><mesh position={[0, h / 2, -d * 0.1]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[w * 0.18, 0.012, 6, 12, Math.PI]} /><M c="#222" /></mesh></group>; }
function Laptop({ w, h, d, c }) { return <group><RB s={[w, 0.015, d]} p={[0, -h / 2 + 0.008, 0]} c={c} r={0.005} m={0.4} /><group position={[0, -h / 2 + 0.015, -d / 2]} rotation={[-1.8, 0, 0]}><RB s={[w, 0.01, d]} p={[0, 0, d / 2]} c={c} r={0.004} m={0.4} /><Bx s={[w - 0.02, 0.002, d - 0.03]} p={[0, -0.006, d / 2]} c="#2b5f8f" /></group></group>; }
function Shoe({ w, h, d, c }) { return <group><RB s={[w, h * 0.35, d]} p={[0, -h / 2 + h * 0.17, 0]} c="#f2f2f2" r={0.02} /><RB s={[w * 0.95, h * 0.7, d * 0.75]} p={[0, h * 0.05, -d * 0.1]} c={c} r={0.04} /></group>; }
function Plant({ w, h, c }) { return <group><Cy r1={w / 2} r2={w * 0.35} h={h * 0.35} p={[0, -h / 2 + h * 0.175, 0]} c="#c26a3d" />{Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * w * 0.18, h * 0.05 + (i % 3) * 0.04, Math.cos(a) * w * 0.18]} rotation={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]} castShadow><coneGeometry args={[0.035, h * 0.55, 5]} /><M c={i % 2 ? c : shade(c, 1.25)} /></mesh>; })}</group>; }
function Headphones({ w, h, c }) { return <group><mesh position={[0, -h / 2 + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[w * 0.38, 0.012, 8, 20, Math.PI]} /><M c={c} /></mesh>{[-1, 1].map(s => <RB key={s} s={[0.06, 0.04, 0.07]} p={[s * w * 0.38, -h / 2 + 0.02, 0]} c="#333" r={0.015} />)}</group>; }
function Keyboard({ w, h, d, c }) { return <group><RB s={[w, h, d]} c={c} r={0.008} />{Array.from({ length: 4 }, (_, r) => <Bx key={r} s={[w * 0.9, 0.006, 0.018]} p={[0, h / 2 + 0.002, -d / 2 + 0.03 + r * 0.027]} c="#bfc3c8" />)}</group>; }
const Mouse = ({ w, h, d, c }) => <mesh scale={[w / 2, h, d / 2]} castShadow><sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={c} r={0.3} /></mesh>;
function Cardboard({ w, h, d, c }) { return <group><Bx s={[w, h, d]} c={c} map={tex.cardboard} rough={0.95} /><Bx s={[w + 0.002, 0.004, 0.05]} p={[0, h / 2, 0]} c="#d9c39a" /></group>; }
function Bag({ w, h, d, c }) { return <group><RB s={[w, h, d]} c={c} r={0.03} rough={0.9} /><mesh position={[0, h / 2, 0]} rotation={[0, 0, 0]}><torusGeometry args={[w * 0.22, 0.008, 6, 12, Math.PI]} /><M c={shade(c, 0.7)} /></mesh></group>; }
const Roll = ({ w, h, c }) => <group><Cy r1={w / 2} h={h} c={c} rough={0.95} /><Cy r1={w * 0.18} h={h + 0.002} c="#b98a4e" /></group>;
const Paper = ({ w, h, d }) => <Bx s={[w, Math.max(h, 0.004), d]} c="#ffffff" />;

const FURN = {
  'kitchen counter': p => <Counter {...p} />, stove: p => <Stove {...p} />, sink: p => <Sink {...p} />, refrigerator: p => <Fridge {...p} />,
  table: p => <Table {...p} />, 'coffee table': p => <Table {...p} top={0.05} />, desk: p => <Cabinet {...p} top={p.c} drawers={3} />,
  chair: p => <Chair {...p} />, 'office chair': p => <OfficeChair {...p} />, couch: p => <Sofa {...p} />, armchair: p => <Sofa {...p} arm={0.16} />,
  'dish rack': p => <DishRack {...p} />, 'tv stand': p => <TV {...p} />, 'storage bin': p => <Bin {...p} />, bookshelf: p => <Shelf {...p} levels={5} />,
  bed: p => <Bed {...p} />, nightstand: p => <Cabinet {...p} drawers={2} />, 'laundry hamper': p => <Bin {...p} weave />, wardrobe: p => <Wardrobe {...p} />,
  shelf: p => <Shelf {...p} levels={3} />, 'file cabinet': p => <Cabinet {...p} drawers={3} />, 'trash can': p => <Bin {...p} round />, monitor: p => <Monitor {...p} />,
};
const OBJ = {
  mug: Mug, cup: Cup, bowl: Bowl, plate: Plate, bottle: Bottle, pot: Pot, kettle: Kettle, book: Book, remote: Remote, backpack: Backpack, laptop: Laptop,
  shoe: Shoe, plant: Plant, headphones: Headphones, keyboard: Keyboard, mouse: Mouse, box: Cardboard, bag: Bag, 'paper towel roll': Roll, paper: Paper,
  pillow: p => <Soft {...p} />, blanket: p => <Soft {...p} map={tex.knit} />, clothes: p => <Soft {...p} map={tex.knit} />, towel: p => <Soft {...p} />, basket: p => <Bin {...p} weave />,
};

function Stool({ w, h, d, c }) { return <group><Cy r1={w / 2} h={0.05} p={[0, h / 2 - 0.025, 0]} c={c} />{legs4(w * 0.8, d * 0.8, h - 0.05, -0.025, shade(c, 0.75), 0.03, 0.015)}</group>; }
function Lamp({ w, h, c }) { return <group><Cy r1={w * 0.35} h={0.03} p={[0, -h / 2 + 0.015, 0]} c="#2b2b2b" /><Cy r1={0.015} h={h * 0.75} p={[0, -h / 2 + h * 0.38, 0]} c="#8a9099" m={0.6} /><mesh position={[0, h / 2 - h * 0.12, 0]} castShadow><cylinderGeometry args={[w * 0.3, w / 2, h * 0.24, 20, 1, true]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} emissive={c} emissiveIntensity={0.25} /></mesh></group>; }
function Toilet({ w, h, d }) { return <group><RB s={[w * 0.7, h * 0.5, d * 0.55]} p={[0, -h / 4, d * 0.12]} c="#f6f6f6" r={0.08} rough={0.2} /><RB s={[w, h * 0.12, d * 0.65]} p={[0, h * 0.05, d * 0.15]} c="#ffffff" r={0.06} rough={0.2} /><RB s={[w * 0.9, h * 0.45, d * 0.25]} p={[0, h * 0.25, -d * 0.37]} c="#f6f6f6" r={0.04} rough={0.2} /></group>; }
function Tub({ w, h, d }) { return <group><RB s={[w, h, d]} c="#f6f6f6" r={0.08} rough={0.2} /><Bx s={[w - 0.12, 0.02, d - 0.12]} p={[0, h / 2 - 0.005, 0]} c="#cfe8ff" rough={0.1} /></group>; }
function Appliance({ w, h, d, c }) { const dark = new THREE.Color(c).getHSL({}).l < 0.4; return <group><RB s={[w, h, d]} c={c} r={0.02} rough={0.3} /><Bx s={[w * 0.75, h * 0.55, 0.01]} p={[-w * 0.06, -h * 0.05, d / 2 + 0.002]} c={dark ? '#3a4048' : '#2a2e33'} rough={0.1} />{[0, 1, 2].map(i => <Cy key={i} r1={Math.min(w, h) * 0.04} h={0.02} p={[w * 0.38, h * 0.3 - i * h * 0.15, d / 2 + 0.01]} rot={[Math.PI / 2, 0, 0]} c="#9aa3ad" />)}</group>; }
function Screen({ w, h, d }) { return <group><RB s={[w, h * 0.9, Math.min(d, 0.05)]} p={[0, h * 0.05, 0]} c="#15171a" r={0.01} /><Bx s={[w - 0.04, h * 0.82, 0.002]} p={[0, h * 0.05, Math.min(d, 0.05) / 2 + 0.001]} c="#24405e" /><Bx s={[w * 0.3, 0.02, Math.max(d, 0.15)]} p={[0, -h / 2 + 0.01, 0]} c="#2b2f36" /></group>; }
const Ball = ({ w, c }) => <mesh castShadow><sphereGeometry args={[w / 2, 20, 14]} /><M c={c} r={0.5} /></mesh>;
const Flat = ({ w, h, d, c }) => <RB s={[w, Math.max(h, 0.008), d]} c={c} r={0.004} />;
const Box = ({ w, h, d, c }) => <RB s={[w, h, d]} c={c} r={Math.min(0.02, Math.min(w, h, d) / 4)} />;
const CylT = ({ w, h, c }) => <Cy r1={w / 2} h={h} c={c} seg={24} rough={0.4} />;
const TYPE = {
  table: p => <Table {...p} />, desk: p => <Cabinet {...p} top={p.c} drawers={3} />, counter: p => <Counter {...p} />, cabinet: p => <Cabinet {...p} drawers={2} />, tvstand: p => <Cabinet {...p} drawers={0} doors={1} />,
  shelf: p => <Shelf {...p} levels={3} />, bookshelf: p => <Shelf {...p} levels={5} />, wardrobe: p => <Wardrobe {...p} />, chair: p => <Chair {...p} />, officechair: p => <OfficeChair {...p} />,
  sofa: p => <Sofa {...p} />, armchair: p => <Sofa {...p} arm={0.16} />, stool: p => <Stool {...p} />, bed: p => <Bed {...p} />, fridge: p => <Fridge {...p} />, stove: p => <Stove {...p} />, sink: p => <Sink {...p} />,
  dishrack: p => <DishRack {...p} />, appliance: p => <Appliance {...p} />, screen: p => <Screen {...p} />, lamp: p => <Lamp {...p} />, toilet: p => <Toilet {...p} />, tub: p => <Tub {...p} />,
  bin: p => <Bin {...p} />, weave: p => <Bin {...p} weave />, round: p => <Bin {...p} round />, soft: p => <Soft {...p} />, knit: p => <Soft {...p} map={tex.knit} />, flat: p => <Flat {...p} />, box: p => <Box {...p} />,
  cyl: p => <CylT {...p} />, ball: p => <Ball {...p} />, plant: p => <Plant {...p} />, laptop: p => <Laptop {...p} />, keyboard: p => <Keyboard {...p} />, mouse: p => <Mouse {...p} />, headphones: p => <Headphones {...p} />,
  bottle: p => <Bottle {...p} />, cup: p => <Cup {...p} />, bowl: p => Bowl(p), plate: p => Plate(p), kettle: p => <Kettle {...p} />, paper: p => <Paper {...p} />, roll: p => <Roll {...p} />, book: p => <Book {...p} />,
  cardboard: p => <Cardboard {...p} />, bag: p => <Bag {...p} />, backpack: p => <Backpack {...p} />, shoe: p => <Shoe {...p} />,
};

// facing: which way the "front" points, as a rotation about y. Size is given in world axes.
export function Model({ it, face = 0 }) {
  let [w, h, d] = it.size; const swap = Math.abs(Math.sin(face)) > 0.5; const lw = swap ? d : w, ld = swap ? w : d;
  const f = (it.type && TYPE[it.type]) || (it.kind === 'furniture' ? FURN[it.label] : OBJ[it.label]);
  const node = f ? (typeof f === 'function' && f.length === 1 && it.kind === 'furniture' ? f({ w: lw, h, d: ld, c: it.color }) : f({ w: lw, h, d: ld, c: it.color })) : <RB s={[lw, h, ld]} c={it.color} r={0.01} />;
  return <group rotation={[0, face, 0]}>{node}</group>;
}
