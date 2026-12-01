// OWL-ViT: every output patch token predicts a box and an embedding; text queries score each patch.
import { useMemo, useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat } from './kit.jsx';

const P = 16;
export default function OwlVitHeads({ scan }) {
  const [i, setI, frame, image] = useKeyframe(scan, 2);
  const labels = useMemo(() => scan ? [...new Set(scan.items.filter(t => t.kind === 'object').map(t => t.label))].slice(0, 10) : [], [scan]);
  const [q, setQ] = useState(null); const [th, setTh] = useState(0.55);
  if (!scan) return <NeedsScan />;
  const query = q || labels[0]; const qe = S.embed(query);
  const byVal = Object.fromEntries(Object.entries(image.idIndex).map(([id, v]) => [v, id])); const items = Object.fromEntries(scan.items.map(t => [t.id, t]));
  const cols = S.IMG_W / P, rows = S.IMG_H / P;
  const patches = []; // per patch: dominant object and its similarity to the query
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const cnt = {}; for (let yy = y * P; yy < y * P + P; yy += 2) for (let xx = x * P; xx < x * P + P; xx += 2) { const v = image.idMap[yy * S.IMG_W + xx]; if (v) cnt[v] = (cnt[v] || 0) + 1; }
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; const it = top && items[byVal[top[0]]];
    patches.push(it && top[1] > 6 ? { x, y, it, sim: S.dot(S.embed(it.label), qe) } : { x, y, it: null, sim: 0 });
  }
  const hits = {}; patches.forEach(pt => { if (pt.it && pt.sim >= th) (hits[pt.it.id] = hits[pt.it.id] || []).push(pt); });
  const boxes = Object.entries(hits).map(([id, pts]) => { const d = frame.detections.find(d => d.trueId === id); return d ? { d, n: pts.length, sim: Math.max(...pts.map(p => p.sim)) } : null; }).filter(Boolean);
  const paint = (ctx) => {
    for (const pt of patches) { if (!pt.it || pt.sim < 0.3) continue; const a = Math.max(0, (pt.sim - 0.3) / 0.7); ctx.fillStyle = pt.sim >= th ? `rgba(242,140,40,${0.25 + 0.5 * a})` : `rgba(148,163,184,${0.35 * a})`; ctx.fillRect(pt.x * P, pt.y * P, P, P); }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 0.5; for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * P, 0); ctx.lineTo(x * P, S.IMG_H); ctx.stroke(); } for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * P); ctx.lineTo(S.IMG_W, y * P); ctx.stroke(); }
    ctx.font = 'bold 10px system-ui'; for (const b of boxes) { const [x1, y1, x2, y2] = b.d.box; ctx.strokeStyle = '#f28c28'; ctx.lineWidth = 2; ctx.strokeRect(x1, y1, x2 - x1, y2 - y1); const t = `${b.d.label} ${b.sim.toFixed(2)}`; ctx.fillStyle = '#f28c28'; ctx.fillRect(x1, Math.max(0, y1 - 12), ctx.measureText(t).width + 6, 12); ctx.fillStyle = '#000'; ctx.fillText(t, x1 + 3, Math.max(9, y1 - 3)); }
  };
  return (
    <div className="c-grid">
      <div><FrameCanvas image={image} paint={paint} deps={[query, th, i]} /><FramePicker scan={scan} i={i} setI={setI} /></div>
      <div className="c-side">
        <p>OWL-ViT starts from a ViT image encoder but keeps <b>every patch token</b> instead of pooling them into one. Each token gets two small heads: one predicts a <b>box</b>, the other an <b>embedding</b>.</p>
        <p>Your text query is encoded into the same space. Each patch's embedding is compared with it, and patches that score above the threshold report their box.</p>
        <div className="c-chips">{labels.map(l => <button key={l} className={l === query ? 'on' : ''} onClick={() => setQ(l)}>"{l}"</button>)}</div>
        <label className="c-range">Score threshold <b>{th.toFixed(2)}</b><input type="range" min="0.3" max="0.95" step="0.01" value={th} onChange={e => setTh(+e.target.value)} /></label>
        <Stat k="Patches scoring above threshold" v={patches.filter(p => p.it && p.sim >= th).length} />
        <Stat k="Boxes reported" v={boxes.length} />
        <p className="c-note">Orange patches match the query; grey ones are related but below the threshold. Lower it and look-alikes (cup vs mug) start to appear. Simulated: patch scores come from the scene's ground truth and the demo's 48-d vectors.</p>
      </div>
    </div>
  );
}
