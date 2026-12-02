// OWL-ViT: every output patch token predicts a box and an embedding; text queries score each patch.
import { useEffect, useMemo, useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat } from './kit.jsx';

const P = 16;
export default function OwlVitHeads({ scan }) {
  const [i, setI, frame, image] = useKeyframe(scan, 2);
  const labels = useMemo(() => scan ? [...new Set(scan.items.filter(t => t.kind === 'object').map(t => t.label))].slice(0, 10) : [], [scan]);
  const [q, setQ] = useState(null); const [th, setTh] = useState(0.55);
  const thumbs = useThumbs(image);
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
    <div className="c-side">
      <OwlVitDiagram thumbs={thumbs} labels={labels} />
      <p>OWL-ViT is built in two stages. First, an image encoder and a text encoder are trained together on a large collection of image-caption pairs, in the same way as CLIP. The image encoder is a ViT whose output tokens are pooled into a single image embedding. Training pulls each image's embedding toward the embedding of its own caption and away from the captions of the other images in the batch (contrastive learning).</p>
      <p>Second, the model is adapted for detection. The pooling step is removed, so every output token of the image encoder is kept, and two small heads are attached to each token. One predicts a bounding box, and the other projects the token into the same space as the text embeddings. Each box is labelled by comparing its embedding with the embedding of every text query, and this stage is fine-tuned on standard detection datasets.</p>
      <p>Because labels come from comparing embeddings with text rather than from a fixed set of output classes, the queries can be changed at any time without retraining. OK-Robot uses the 200 ScanNet200 category names. Below, choose a query and adjust the score threshold: patches that score above it light up and report their boxes.</p>
      <FrameCanvas image={image} paint={paint} deps={[query, th, i]} />
      <FramePicker scan={scan} i={i} setI={setI} />
      <div className="c-chips">{labels.map(l => <button key={l} className={l === query ? 'on' : ''} onClick={() => setQ(l)}>"{l}"</button>)}</div>
      <label className="c-range">Score threshold <b>{th.toFixed(2)}</b><input type="range" min="0.3" max="0.95" step="0.01" value={th} onChange={e => setTh(+e.target.value)} /></label>
      <Stat k="Patches scoring above threshold" v={patches.filter(p => p.it && p.sim >= th).length} />
      <Stat k="Boxes reported" v={boxes.length} />
      <p className="c-note">Orange patches match the query. Lower the threshold and look-alikes (cup vs mug) start to appear. Simulated: patch scores come from the scene's ground truth and the demo's 48-d vectors.</p>
    </div>
  );
}

// Crops the current keyframe into four quadrants (for the 2×2 thumbnail grids in the diagram), via an offscreen canvas.
function useThumbs(image) {
  const [t, setT] = useState([]);
  useEffect(() => {
    if (!image) return; const im = new Image();
    im.onload = () => {
      const w = S.IMG_W / 2, h = S.IMG_H / 2;
      setT([0, 1, 2, 3].map(k => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, S.IMG_W, S.IMG_H, -(k % 2) * w, -Math.floor(k / 2) * h, S.IMG_W, S.IMG_H); return c.toDataURL(); }));
    };
    im.src = image.rgb;
  }, [image]);
  return t;
}

const trunc = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;

// Two-stage OWL-ViT architecture sketch: contrastive pre-training, then open-vocabulary detection.
function OwlVitDiagram({ thumbs, labels }) {
  const th = 22 * S.IMG_H / S.IMG_W; // thumbnail cell height at width 22
  const arrow = (x1, y1, x2, y2) => <path className="ln" d={`M${x1} ${y1}L${x2} ${y2}`} markerEnd="url(#owl-ar)" />;
  const box = (x, y, w, h, lines, cls = 'box') => <g><rect className={cls} x={x} y={y} width={w} height={h} rx="4" />{lines.map((t, k) => <text key={k} className="tx sm" x={x + w / 2} y={y + h / 2 + 3.5 + (k - (lines.length - 1) / 2) * 12}>{t}</text>)}</g>;
  const quad = (x, cy) => { const y0 = cy - th - 1; return thumbs.map((t, k) => <g key={k}><image href={t} x={x + (k % 2) * 24} y={y0 + Math.floor(k / 2) * (th + 2)} width="22" height={th} style={{ imageRendering: 'pixelated' }} /><rect className="frame" x={x + (k % 2) * 24} y={y0 + Math.floor(k / 2) * (th + 2)} width="22" height={th} /></g>); };
  const stubs = (x, cy) => [0, 1, 2, 3].map(k => <rect key={k} className="box" x={x} y={cy - 17 + k * 9} width="10" height="7" rx="1.5" />);
  const sq = (x, y, cls, t) => <g><rect className={cls} x={x} y={y} width="14" height="14" rx="2" />{t && <text className="tx sm" x={x + 7} y={y + 10.5}>{t}</text>}</g>;
  const q = [0, 1, 2].map(k => labels[k] || '…');
  const objs = [labels[0], labels[1], labels[2], null];
  const score = (r, c) => r === 3 ? [0.08, 0.12, 0.05][c] : Math.max(0, S.dot(S.embed(objs[r] || ''), S.embed(q[c])));
  const rc = k => 112 + 26 * k; const O = 196;
  const scores = [0, 1, 2, 3].map(r => [0, 1, 2].map(c => score(r, c)));
  const pred = scores.map(row => { const m = Math.max(...row); return m >= 0.5 ? trunc(q[row.indexOf(m)], 9) : 'no object'; });
  return (
    <svg className="vit-svg" viewBox="0 0 360 440" role="img" aria-label="OWL-ViT architecture: contrastive pre-training of image and text encoders, then open-vocabulary detection with per-token box and embedding heads">
      <defs><marker id="owl-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink)" /></marker></defs>
      {/* Stage 1 */}
      <text className="ttl" x="2" y="14">Stage 1 · Contrastive pre-training</text>
      <text className="mono" x="2" y="54">a cup on a table</text>{arrow(98, 50, 105, 50)}
      {box(106, 34, 100, 32, ['Text Transformer', 'encoder'])}{arrow(206, 50, 273, 50)}{sq(274, 43, 'lil')}
      {quad(2, 140)}{arrow(50, 140, 55, 140)}
      {box(56, 124, 108, 32, ['Vision Transformer', 'encoder'])}{arrow(164, 140, 169, 140)}
      {stubs(170, 140)}{arrow(181, 140, 185, 140)}
      {box(186, 124, 80, 32, ['Token pooling', '+ projection'], 'org')}{arrow(266, 140, 273, 140)}{sq(274, 133, 'grn')}
      <path className="ln" d="M288 50H328V73" markerEnd="url(#owl-ar)" /><path className="ln" d="M288 140H328V123" markerEnd="url(#owl-ar)" />
      {[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => <g key={r + '-' + c}><rect className={r === c ? 'tint' : 'box'} x={304 + c * 12} y={74 + r * 12} width="12" height="12" /><text className="tx sm" x={310 + c * 12} y={83 + r * 12}>{r === c ? '+' : '−'}</text></g>))}
      <text className="tx sm" x="356" y="176" style={{ textAnchor: 'end' }}>Contrastive loss over images in a batch</text>
      <path className="frame" d="M0 188H360" />
      {/* Stage 2 */}
      <g transform={`translate(0 ${O})`}>
        <text className="ttl" x="2" y="22">Stage 2 · Open-vocabulary detection</text>
        {q.map((t, k) => <text key={k} className="mono" x="2" y={42 + 12 * k}>{k + 1} {trunc(t, 8)}</text>)}
        <path className="ln" d="M62 49H67" />{box(68, 32, 104, 36, ['Text Transformer', 'encoder'])}
        {[96, 120, 144].map((cx, k) => <g key={k}>{arrow(cx, 68, cx, 80)}{sq(cx - 7, 81, 'lil', String(k + 1))}</g>)}
        {quad(296, 50)}{arrow(294, 50, 263, 50)}
        {box(186, 32, 76, 36, ['Vision', 'Transformer', 'encoder'])}
        {arrow(225, 68, 225, 104)}
        {/* score table */}
        {[0, 1, 2, 3, 4].map(r => <path key={'h' + r} className="frame" d={`M84 ${99 + 26 * r}H156`} />)}{[0, 1, 2, 3].map(c => <path key={'v' + c} className="frame" d={`M${84 + 24 * c} 99V203`} />)}
        {scores.map((row, r) => <g key={r}>
          {row.map((v, c) => <text key={c} className="tx sm" x={96 + 24 * c} y={rc(r) + 3.5}>{v.toFixed(2)}</text>)}
          <text className="tx sm" x="80" y={rc(r) + 3.5} style={{ textAnchor: 'end' }}>{pred[r]}</text>
          {sq(164, rc(r) - 7, 'grn')}<path className="ln" d={`M163 ${rc(r)}H157`} markerEnd="url(#owl-ar)" />
          <rect className="box" x="220" y={rc(r) - 8} width="10" height="16" rx="2" />
          {arrow(220, rc(r), 207, rc(r))}{arrow(231, rc(r), 245, rc(r))}{arrow(192, rc(r), 179, rc(r))}
          {sq(270, rc(r) - 7, 'box')}{arrow(260, rc(r), 269, rc(r))}
          <text className="tx sm" x="290" y={rc(r) + 3.5} style={{ textAnchor: 'start' }}>(x, y, w, h)</text>
        </g>)}
        <rect className="org" x="192" y="98" width="14" height="106" rx="3" /><text className="tx sm" transform="translate(203 151) rotate(-90)">Linear projection</text>
        <rect className="org" x="246" y="98" width="14" height="106" rx="3" /><text className="tx sm" transform="translate(257 151) rotate(-90)">MLP head</text>
        {/* legend */}
        {sq(4, 214, 'lil')}<text className="tx sm" x="22" y="225" style={{ textAnchor: 'start' }}>query embedding</text>
        {sq(120, 214, 'grn')}<text className="tx sm" x="138" y="225" style={{ textAnchor: 'start' }}>object embedding</text>
        {sq(246, 214, 'box')}<text className="tx sm" x="264" y="225" style={{ textAnchor: 'start' }}>box</text>
      </g>
    </svg>
  );
}
