// The full OK-Robot pipeline as two vertical lanes. Boxes jump to their step when it is reachable.
import { useStore } from '../store.js';

const OFF = [
  ['Scan the home', 'iPhone + Record3D → posed RGB-D frames', 'scan'], ['Detect objects', 'OWL-ViT → boxes + labels', 'detect'],
  ['Segment objects', 'SAM → masks', 'segment'], ['Represent objects', 'CLIP → object vectors', 'embed'],
  ['Build 3D semantic map', 'back-projection + voxels → VoxelMap', 'voxel'], ['Build navigation map', 'floor projection + 20 cm padding → 2D grid', 'obstacle'],
];
const ON = [
  ['Give a command', 'natural language → A, (B), C', 'command'], ['Locate the objects', 'CLIP text encoder + dot product → target voxels', 'command'],
  ['Choose where to stand', 's = s₁ + 8s₂ + 8s₃ → standing point', 'nav'], ['Plan the route', 'A* → path', 'nav'],
  ['Pick up the object', 'AnyGrasp + LangSAM → object in gripper', 'nav'], ['Go to the destination', 'same query + A* → at C', 'nav'],
  ['Drop the object', 'LangSAM + height heuristic → object placed', 'nav'],
];
const BX = 60, BW = 240, GAP = 16, PAD = 34;
const wrap = (t, max = 38) => { const out = []; let cur = ''; t.split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); out.push(cur); return out; };
// box geometry for a lane starting at y0: [{y, h, lines}]
const geom = (items, y0) => { let y = y0 + PAD; return items.map(([, out]) => { const lines = wrap(out), h = 26 + lines.length * 12; const g = { y, h, lines }; y += h + GAP; return g; }); };
const laneH = (g) => PAD + g[g.length - 1].y - g[0].y + g[g.length - 1].h + 12;

export default function Pipeline() {
  const s = useStore();
  const jump = (step) => {
    if (['detect', 'segment', 'embed', 'voxel', 'obstacle'].includes(step)) { if (!s.canGo('server')) return; s.goStage('server'); s.setServerStep(step); }
    else if (s.canGo(step)) s.goStage(step);
  };
  const can = (step) => s.canGo(['detect', 'segment', 'embed', 'voxel', 'obstacle'].includes(step) ? 'server' : step);
  const L1 = 8, G1 = geom(OFF, L1), h1 = laneH(G1), L2 = L1 + h1 + 14, G2 = geom(ON, L2), h2 = laneH(G2), H = L2 + h2 + 8;
  const ctr = (G, i) => G[i].y + G[i].h / 2;

  const lane = (items, G, prefix) => items.map(([name, , step], i) => {
    const { y, h, lines } = G[i], ok = can(step);
    const props = ok ? { role: 'button', tabIndex: 0, className: 'go', 'aria-label': `${name}: go to this step`, onClick: () => jump(step), onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(step); } } } : {};
    return (
      <g key={prefix + i} {...props}>
        <rect className="box" x={BX} y={y} width={BW} height={h} rx={7} />
        <text className="tx" x={BX + BW / 2} y={y + 16} style={{ fontWeight: 700 }}>{name}</text>
        <text className="tx sm" x={BX + BW / 2} y={y + 30} style={{ fill: 'var(--muted)' }}>{lines.map((l, j) => <tspan key={j} x={BX + BW / 2} dy={j ? 12 : 0}>{l}</tspan>)}</text>
        {i < items.length - 1 && <line className="ln" x1={BX + BW / 2} x2={BX + BW / 2} y1={y + h} y2={G[i + 1].y - 1} markerEnd="url(#pl-arr)" />}
      </g>
    );
  });
  const link = (x, y0, y1, side) => { const e = side > 0 ? BX + BW : BX; return <path className="ln" d={`M${e},${y0} H${x} V${y1} H${e + (side > 0 ? 1 : -1)}`} strokeDasharray="5 4" markerEnd="url(#pl-arr)" fill="none" />; };

  return (
    <div className="c-side">
      <svg className="vit-svg" viewBox={`0 0 420 ${H}`} role="group" aria-label="OK-Robot pipeline: offline scan processing, then online command execution.">
        <defs><marker id="pl-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#14202b" /></marker></defs>
        <rect className="frame" x={4} y={L1} width={412} height={h1} rx={8} />
        <text className="ttl lbl" x={BX} y={L1 + 21}>Before any command (offline)</text>
        <rect className="frame" x={4} y={L2} width={412} height={h2} rx={8} />
        <text className="ttl lbl" x={BX} y={L2 + 21}>For each command (online)</text>
        {lane(OFF, G1, 'a')}{lane(ON, G2, 'b')}
        {link(360, ctr(G1, 4), ctr(G2, 1), 1)}
        {link(30, ctr(G1, 5), ctr(G2, 3), -1)}
      </svg>
      <p>The paper points to several ways the system could improve. The most important is detecting and recovering from failure. Each stage currently hands its result to the next without checking it, so errors multiply: even if every component succeeds more than 80% of the time, the whole task can succeed less than 60% of the time. A robot that checked each step and retried a failed grasp or a wrong object could recover from many single-stage errors.</p>
      <p>Many navigation failures start with an ambiguous query, where the memory returns a similar but wrong object. Asking the user to confirm the retrieved object, or to rephrase the request, would resolve many of these. The map could also be kept up to date. Homes change throughout the day, and a semantic memory and obstacle map that update as the robot moves would remove the need to rescan.</p>
      <p>Finally, manipulation would benefit from grasping models that plan a full trajectory accounting for the robot's body, rather than proposing a single grasp pose. It would also benefit from sturdier hardware with longer reach, a higher payload and more precise calibration.</p>
    </div>
  );
}
