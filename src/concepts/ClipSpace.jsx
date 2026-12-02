// CLIP: images and text are encoded into one vector space; a dot product measures how well they match.
import { useMemo, useState } from 'react';
import { S, NeedsScan, VecBars } from './kit.jsx';

function pca2(vs) { // two principal directions by power iteration (small, fine for ~30 vectors)
  const d = vs[0].length; const mean = Array(d).fill(0); vs.forEach(v => v.forEach((x, k) => (mean[k] += x / vs.length))); const X = vs.map(v => v.map((x, k) => x - mean[k]));
  const mulC = (u) => { const out = Array(d).fill(0); for (const r of X) { const s = r.reduce((a, x, k) => a + x * u[k], 0); r.forEach((x, k) => (out[k] += x * s)); } return out; };
  const comp = (orth) => { let u = Array.from({ length: d }, (_, k) => Math.sin(k + 1 + orth.length)); for (let it = 0; it < 60; it++) { u = mulC(u); for (const o of orth) { const p = u.reduce((a, x, k) => a + x * o[k], 0); u = u.map((x, k) => x - p * o[k]); } const n = Math.hypot(...u) || 1; u = u.map(x => x / n); } return u; };
  const a = comp([]), b = comp([a]); return v => { const c = v.map((x, k) => x - mean[k]); return [c.reduce((s, x, k) => s + x * a[k], 0), c.reduce((s, x, k) => s + x * b[k], 0)]; };
}
export default function ClipSpace({ scan }) {
  const labels = useMemo(() => scan ? [...new Set(scan.items.map(t => t.label))] : [], [scan]);
  const [q, setQ] = useState('mug'); const [txt, setTxt] = useState('');
  const proj = useMemo(() => labels.length > 2 ? pca2(labels.map(S.embed)) : null, [labels]);
  if (!scan || !proj) return <NeedsScan />;
  const qe = S.embed(q); const ranked = labels.map(l => [l, S.dot(S.embed(l), qe)]).sort((a, b) => b[1] - a[1]);
  const pts = labels.map(l => [l, proj(S.embed(l))]); const qp = proj(qe);
  const all = [...pts.map(p => p[1]), qp]; const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const W = 460, H = 320, m = 34; const sx = x => m + (x - x0) / (x1 - x0 || 1) * (W - 2 * m), sy = y => H - m - (y - y0) / (y1 - y0 || 1) * (H - 2 * m);
  const top3 = ranked.slice(0, 3).map(r => r[0]);
  return (
    <div className="c-grid">
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="c-plot" role="img" aria-label="CLIP space projected to 2D">
          {pts.filter(([l]) => top3.includes(l)).map(([l, p]) => <line key={'l' + l} x1={sx(qp[0])} y1={sy(qp[1])} x2={sx(p[0])} y2={sy(p[1])} stroke="#f28c28" strokeWidth="1.5" strokeDasharray="4 3" />)}
          {pts.map(([l, p]) => <g key={l}><circle cx={sx(p[0])} cy={sy(p[1])} r="6" fill={S.labelColor(l)} stroke="#fffaf0" /><text x={sx(p[0]) + 8} y={sy(p[1]) + 4} fontSize="11" fill="#14202b">{l}</text></g>)}
          <g><rect x={sx(qp[0]) - 7} y={sy(qp[1]) - 7} width="14" height="14" transform={`rotate(45 ${sx(qp[0])} ${sy(qp[1])})`} fill="#f28c28" stroke="#fffaf0" /><text x={sx(qp[0]) + 10} y={sy(qp[1]) - 8} fontSize="12" fontWeight="700" fill="#f28c28">"{q}"</text></g>
        </svg>
        <p className="c-note">Circles: image embeddings of the objects in your room. Diamond: the text query. This 2D view is a projection (PCA) of {S.EMB_D}-d vectors, so distances are only approximate; the ranking on the right uses the true dot products.</p>
      </div>
      <div className="c-side">
        <p><b>CLIP</b> was trained on hundreds of millions of image–caption pairs to pull matching images and texts together and push others apart. After training, a picture of a mug and the word "mug" land close together.</p>
        <div className="c-chips">{['mug', 'cup', 'pillow', 'something to drink from', 'book'].map(x => <button key={x} className={x === q ? 'on' : ''} onClick={() => setQ(x)}>"{x}"</button>)}</div>
        <form className="c-input" onSubmit={e => { e.preventDefault(); if (txt.trim()) setQ(txt.trim().toLowerCase()); }}><input value={txt} onChange={e => setTxt(e.target.value)} placeholder="Type any query" aria-label="Query" /><button>Encode</button></form>
        <p>Query vector:</p><VecBars v={qe} col="#f28c28" />
        <div className="c-rank">{ranked.slice(0, 6).map(([l, s]) => <div key={l}><span>{l}</span><i><b style={{ width: Math.max(0, s) * 100 + '%', background: S.labelColor(l) }} /></i><em>{s.toFixed(2)}</em></div>)}</div>
        <p className="c-note">Simulated: this demo's vectors are built from hand-made groups (so "mug" and "cup" are close). Phrases it doesn't know get a random vector and match nothing well; real CLIP would understand "something to drink from".</p>
      </div>
    </div>
  );
}
