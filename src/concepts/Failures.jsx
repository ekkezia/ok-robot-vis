// Where OK-Robot fails: one vertical Sankey of all 375 home trials, trunk on the left and failure causes fanning out to the right (OK-Robot, Fig. 4).
const K = 0.32, MIN = 2, NW = 8, X0 = 6, TH = 28, XF = 140, XB = 180, XC = 222, XL = 270, FS = 11;
const BLUE = '#8ab8ec', ORG = '#f6b36b', GRN = '#7dc58f', RED = '#e07a76';
const FLOW = { b: 'rgba(74,144,217,.25)', o: 'rgba(242,140,40,.28)', g: 'rgba(63,155,87,.28)', r: 'rgba(217,83,79,.24)' };

const T = (name, n, x, kids) => ({ name, n, x, kids });
const TREES = [
  T('Navigation failure', 42, XF, [T('Localized wrong or no object', 35, XL), T('Navigated to suboptimal position', 7, XL)]),
  T('Manipulation failure', 73, XF, [
    T('Hardware', 28, XB, [T('Bad robot calibration', 9, XL), T('Unreachable joint position', 8, XL), T('Arm/lift too short', 6, XL), T('RealSense gave bad depth', 5, XL)]),
    T('Model', 45, XB, [
      T('AnyGrasp failure', 30, XC, [T('Gripper collision with env.', 8, XL), T('Unstable grasp', 6, XL), T('Unreachable grasp', 6, XL), T('Object too small', 5, XL), T('Gripper collision with surface', 5, XL)]),
      T('LangSAM detected wrong object', 15, XL)]),
  ]),
  T('Placing failure', 6, XF, [T('LangSAM detected wrong object', 2, XL), T('Place location too high', 2, XL), T('Place location not centered', 1, XL), T('Gripper collision with env.', 1, XL)]),
];

const wrap = (txt, max = 22) => { const out = []; let cur = ''; txt.split(' ').forEach(w => { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); out.push(cur); return out; };

// Vertical positions: leaves are stacked top to bottom, parents sit at the middle of their children.
function layout(node, cur) {
  if (!node.kids) {
    node.thick = Math.max(node.n * K, MIN); node.lines = wrap(`${node.name} ${node.n}`);
    const h = Math.max(node.lines.length * 12 + 4, node.thick + 4);
    node.cy = cur.y + h / 2; node.y = node.cy - node.thick / 2; cur.y += h; return;
  }
  node.kids.forEach((k, i) => { if (i && node.name === 'Manipulation failure') cur.y += 6; layout(k, cur); });
  node.thick = node.kids.reduce((a, k) => a + k.thick, 0);
  node.cy = (node.kids[0].cy + node.kids[node.kids.length - 1].cy) / 2; node.y = node.cy - node.thick / 2;
}

// horizontal ribbon: [x0, y0, h0] to [x1, y1, h1]
const ribbon = (x0, y0, h0, x1, y1, h1) => { const m = (x0 + x1) / 2; return `M${x0},${y0} C${m},${y0} ${m},${y1} ${x1},${y1} L${x1},${y1 + h1} C${m},${y1 + h1} ${m},${y0 + h0} ${x0},${y0 + h0} Z`; };
// trunk slice [xl..xr] at y=ya turns right into a node at x1 (y1..y1+h1)
const peel = (xl, xr, ya, x1, y1, h1) => { const m = (xr + x1) / 2, ml = (xl + x1) / 2; return `M${xl},${ya} C${xl},${y1 + h1} ${ml},${y1 + h1} ${x1},${y1 + h1} L${x1},${y1} C${m},${y1} ${xr},${y1} ${xr},${ya} Z`; };

function Sankey() {
  const cur = { y: 44 }; TREES.forEach((t, i) => { if (i) cur.y += 8; layout(t, cur); });
  const W = [375, 333, 260, 254].map(n => n * K);
  const Y = [4, 70, 150, 238];
  const trunk = [['Total trials', '375', BLUE], ['Navigation', 'success 333', BLUE], ['Manipulation', 'success 260', ORG], ['Placing', 'success 254', GRN]];
  const flows = ['b', 'o', 'g'];
  const els = [];
  TREES.forEach((t, i) => {
    const xr = X0 + W[i], ws = Math.max((W[i] - W[i + 1]), MIN), ya = Y[i] + TH;
    els.push(<path key={'p' + i} d={peel(xr - ws, xr, ya, t.x, t.y, t.thick)} fill={FLOW.r} />);
  });
  const walk = (n) => { if (!n.kids) return; let off = 0; n.kids.forEach(k => { els.push(<path key={n.name + k.name + 'r'} d={ribbon(n.x + NW, n.y + off, k.thick, k.x, k.y, k.thick)} fill={FLOW.r} />); off += k.thick; walk(k); }); };
  TREES.forEach(walk);
  const bars = [], labels = [];
  const node = (n) => {
    bars.push(<rect key={n.name + 'b'} x={n.x} y={n.y} width={NW} height={n.thick} fill={RED} />);
    if (n.kids) { { const ls = wrap(`${n.name} ${n.n}`, 14); labels.push(<text key={n.name + 't'} className="sm lbl halo" x={n.x} y={n.y - 4 - (ls.length - 1) * 12} style={{ fontSize: FS, fontWeight: 700 }}>{ls.map((l, i) => <tspan key={i} x={n.x} dy={i ? 12 : 0}>{l}</tspan>)}</text>); } n.kids.forEach(node); }
    else labels.push(<text key={n.name + n.n + 't'} className="sm lbl" x={XL + NW + 6} y={n.cy - (n.lines.length - 1) * 6 + 3.5} style={{ fontSize: FS }}>{n.lines.map((l, i) => <tspan key={i} x={XL + NW + 6} dy={i ? 12 : 0}>{l}</tspan>)}</text>);
  };
  TREES.forEach(node);
  const H = Math.max(cur.y, Y[3] + TH) + 4;
  return (
    <svg className="vit-svg" viewBox={`0 0 420 ${H}`} role="img" aria-label="Vertical Sankey of 375 trials: 333 passed navigation, 260 passed manipulation, 254 passed placing; each failure fans out into its causes.">
      {[0, 1, 2].map(i => <rect key={i} x={X0} y={Y[i] + TH} width={W[i + 1]} height={Y[i + 1] - Y[i] - TH} fill={FLOW[flows[i]]} />)}
      {els}
      {trunk.map(([a, b, col], i) => <g key={a}><rect x={X0} y={Y[i]} width={W[i]} height={TH} fill={col} />
        <text className="sm lbl" x={X0 + 5} y={Y[i] + 12} style={{ fontSize: FS, fontWeight: 700 }}>{a}</text><text className="sm lbl" x={X0 + 5} y={Y[i] + 23} style={{ fontSize: FS }}>{b}</text></g>)}
      {bars}{labels}
    </svg>
  );
}

export default function Failures() {
  return (
    <div className="c-side">
      <Sankey />
      <p className="c-note">Data: OK-Robot, Fig. 4 (all three clean-up rounds combined).</p>
      <p>The figure follows all 375 trials from the paper's home experiments through the three stages of the pipeline, combining the three rounds of clean-up. In total, 254 trials succeeded. Success rose with each round, from 58.5% in the homes as found to 82.4% after the second, because tidying leaves fewer look-alike objects, fewer hidden objects and fewer hard-to-reach places.</p>
      <p>Navigation failed in 42 trials, mostly because the semantic memory returned the wrong object or none at all. Manipulation was the weakest stage. Some failures came from the models: AnyGrasp proposed unstable or unreachable grasps, or LangSAM picked out the wrong object. Others came from the hardware: calibration errors, joint limits and bad depth readings. Placing rarely failed. Because a failure at any stage ends the trial, the whole task succeeds far less often than any single stage.</p>
      <p>To see these failures here, raise the clutter, or rearrange the room after scanning and keep the old map.</p>
    </div>
  );
}
