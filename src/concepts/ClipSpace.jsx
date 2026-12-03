// CLIP: images and text are encoded into one vector space; a dot product measures how well they match.
import { useEffect, useMemo, useState } from 'react';
import { S, NeedsScan, VecBars } from './kit.jsx';

function pca2(vs) { // two principal directions by power iteration (small, fine for ~30 vectors)
  const d = vs[0].length; const mean = Array(d).fill(0); vs.forEach(v => v.forEach((x, k) => (mean[k] += x / vs.length))); const X = vs.map(v => v.map((x, k) => x - mean[k]));
  const mulC = (u) => { const out = Array(d).fill(0); for (const r of X) { const s = r.reduce((a, x, k) => a + x * u[k], 0); r.forEach((x, k) => (out[k] += x * s)); } return out; };
  const comp = (orth) => { let u = Array.from({ length: d }, (_, k) => Math.sin(k + 1 + orth.length)); for (let it = 0; it < 60; it++) { u = mulC(u); for (const o of orth) { const p = u.reduce((a, x, k) => a + x * o[k], 0); u = u.map((x, k) => x - p * o[k]); } const n = Math.hypot(...u) || 1; u = u.map(x => x / n); } return u; };
  const a = comp([]), b = comp([a]); return v => { const c = v.map((x, k) => x - mean[k]); return [c.reduce((s, x, k) => s + x * a[k], 0), c.reduce((s, x, k) => s + x * b[k], 0)]; };
}
export default function ClipSpace({ scan }) {
  const crops = useCrops(scan);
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
    <div className="c-side">
      <ClipDiagram crops={crops} />
      <p>CLIP consists of two encoders trained together: an image encoder, usually a ViT, and a Transformer text encoder. Each maps its input to a vector of the same length, and both vectors are normalized so that their dot product measures how similar they are.</p>
      <p>Training uses a contrastive objective. For each batch of N image–caption pairs, the model computes the N × N grid of dot products between every image and every caption. The N correct pairs lie on the diagonal. The loss raises their scores and lowers the scores of every mismatched pair, so the model learns what belongs together by contrasting each pair with all the others in the batch. CLIP was trained this way on 400 million image–text pairs collected from the internet.</p>
      <p>After training, CLIP can sort images into categories it was never explicitly taught. Each category name is placed in a sentence such as "a photo of a mug" and passed through the text encoder, and an image is assigned to the category whose vector best matches its own. OK-Robot uses the same idea in the other direction: the command is the text, and the image vectors stored in its memory are the candidates.</p>
      <p>Below, pick or type a query to see which objects in the room match it most closely.</p>
      <div className="c-chips">{['mug', 'cup', 'pillow', 'something to drink from', 'book'].map(x => <button key={x} className={x === q ? 'on' : ''} onClick={() => setQ(x)}>"{x}"</button>)}</div>
      <form className="c-input" onSubmit={e => { e.preventDefault(); if (txt.trim()) setQ(txt.trim().toLowerCase()); }}><input value={txt} onChange={e => setTxt(e.target.value)} placeholder="Type any query" aria-label="Query" /><button>Encode</button></form>
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} className="c-plot" role="img" aria-label="CLIP space projected to 2D">
          {pts.filter(([l]) => top3.includes(l)).map(([l, p]) => <line key={'l' + l} x1={sx(qp[0])} y1={sy(qp[1])} x2={sx(p[0])} y2={sy(p[1])} stroke="#f28c28" strokeWidth="1.5" strokeDasharray="4 3" />)}
          {pts.map(([l, p]) => <g key={l}><circle cx={sx(p[0])} cy={sy(p[1])} r="6" fill={S.labelColor(l)} stroke="#fffaf0" /><text x={sx(p[0]) + 8} y={sy(p[1]) + 4} fontSize="11" fill="#14202b">{l}</text></g>)}
          <g><rect x={sx(qp[0]) - 7} y={sy(qp[1]) - 7} width="14" height="14" transform={`rotate(45 ${sx(qp[0])} ${sy(qp[1])})`} fill="#f28c28" stroke="#fffaf0" /><text x={sx(qp[0]) + 10} y={sy(qp[1]) - 8} fontSize="12" fontWeight="700" fill="#f28c28">"{q}"</text></g>
        </svg>
        <p className="c-note">Circles: image embeddings of the objects in your room. Diamond: the text query. This 2D view is a projection (PCA) of high-dimensional embedding vectors, so distances are only approximate; the ranking below uses the true dot products.</p>
      </div>
      <p>Query vector:</p><VecBars v={qe} col="#f28c28" />
      <div className="c-rank">{ranked.slice(0, 6).map(([l, s]) => <div key={l}><span>{l}</span><i><b style={{ width: Math.max(0, s) * 100 + '%', background: S.labelColor(l) }} /></i><em>{s.toFixed(2)}</em></div>)}</div>
      <p className="c-note">Simulated: this demo's vectors are built from hand-made groups (so "mug" and "cup" are close). Phrases it doesn't know get a random vector and match nothing well; real CLIP would understand "something to drink from".</p>
    </div>
  );
}

// Best detection per label across the scan's keyframes, cropped to small data-URL thumbnails (same idea as the embed step's crop gallery).
function useCrops(scan, n = 4) {
  const [crops, setCrops] = useState([]);
  useEffect(() => {
    if (!scan) return; let dead = false;
    const best = {}; scan.frames.forEach((f, fi) => f.detections.forEach(d => { if (d.label === 'object') return; if (!best[d.label] || best[d.label].d.score < d.score) best[d.label] = { d, fi }; }));
    const pick = Object.values(best).sort((a, b) => b.d.score - a.d.score).slice(0, n);
    Promise.all(pick.map(c => new Promise(res => {
      const im = new Image(); im.onload = () => {
        const [x1, y1, x2, y2] = c.d.box, w = Math.max(1, x2 - x1), h = Math.max(1, y2 - y1), s = Math.min(48 / w, 48 / h);
        const cv = document.createElement('canvas'); cv.width = cv.height = 48; const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 48, 48);
        ctx.drawImage(im, x1, y1, w, h, (48 - w * s) / 2, (48 - h * s) / 2, w * s, h * s); res({ label: c.d.label, url: cv.toDataURL() });
      }; im.onerror = () => res({ label: c.d.label, url: '' }); im.src = scan.images[c.fi].rgb;
    }))).then(r => { if (!dead) setCrops(r); });
    return () => { dead = true; };
  }, [scan]);
  return crops;
}

const trunc = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;

// Three-panel CLIP sketch: contrastive pre-training, class names as text vectors, zero-shot prediction.
function ClipDiagram({ crops }) {
  const arrow = (x1, y1, x2, y2) => <path className="ln" d={`M${x1} ${y1}L${x2} ${y2}`} markerEnd="url(#clip-ar)" />;
  const img = (c, x, y, s) => c && c.url ? <g><image href={c.url} x={x} y={y} width={s} height={s} /><rect className="frame" x={x} y={y} width={s} height={s} /></g> : <rect className="box" x={x} y={y} width={s} height={s} />;
  const cell = (x, y, w, h, cls, t) => <g><rect className={cls} x={x} y={y} width={w} height={h} /><text className="tx sm" x={x + w / 2} y={y + h / 2 + 3.5}>{t}</text></g>;
  const labels = [0, 1, 2, 3].map(k => crops[k]?.label || '…');
  const nm = ['1', '2', '3', '…', 'N'];
  const score = j => S.dot(S.embed(labels[0]), S.embed(labels[j]));
  const sc = [0, 1, 2, 3].map(score); const bi = sc.indexOf(Math.max(...sc));
  const B = 216, C = 354;
  return (
    <svg className="vit-svg" viewBox="0 0 360 480" role="img" aria-label="CLIP: contrastive pre-training of an image and a text encoder, class names encoded as text vectors, and zero-shot prediction by the highest dot product">
      <defs><marker id="clip-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink)" /></marker></defs>
      {/* a) contrastive pre-training */}
      <text className="ttl" x="2" y="14">1 · Contrastive pre-training</text>
      {[2, 1, 0].map(k => <g key={k}><rect className="lil" x={2 + 4 * k} y={26 + 4 * k} width="106" height="18" rx="3" />{k === 0 && <text className="mono" x="6" y="38">{trunc('a photo of a ' + labels[0], 17)}</text>}</g>)}
      {arrow(112, 40, 118, 42)}
      <polygon className="lil" points="118,22 178,34 178,50 118,62" /><text className="tx sm" x="142" y="38">Text</text><text className="tx sm" x="142" y="50">encoder</text>
      {arrow(178, 42, 195, 42)}
      {nm.map((n, k) => <g key={k}>{cell(196 + 32 * k, 30, 32, 24, 'lil', n === '…' ? '…' : 'T' + n)}</g>)}
      {[2, 1, 0].map(k => <g key={k}>{img(crops[k], 2 + 5 * k, 96 + 5 * k, 34)}</g>)}
      {arrow(44, 120, 52, 120)}
      <polygon className="grn" points="52,84 116,96 116,144 52,156" /><text className="tx sm" x="82" y="117">Image</text><text className="tx sm" x="82" y="129">encoder</text>
      {arrow(116, 120, 158, 120)}
      {nm.map((n, r) => <g key={r}>{cell(160, 60 + 24 * r, 34, 24, 'grn', n === '…' ? '…' : 'I' + n)}</g>)}
      {nm.map((_, r) => nm.map((_, c) => <g key={r + '-' + c}>{cell(196 + 32 * c, 60 + 24 * r, 32, 24, r === c ? 'blu' : 'box', nm[r] === '…' || nm[c] === '…' ? '…' : 'I' + nm[r] + '·T' + nm[c])}</g>))}
      <text className="tx sm" x="180" y="204">Matching pairs (diagonal) pulled up, all others pushed down</text>
      <path className="frame" d="M0 212H360" />
      {/* b) class names become text vectors */}
      <g transform={`translate(0 ${B})`}>
        <text className="ttl" x="2" y="22">2 · Class names become text vectors</text>
        {labels.map((l, k) => <g key={k}><text className="mono" x="2" y={46 + 24 * k}>{trunc(l, 12)}</text>{arrow(76, 42 + 24 * k, 99, 42 + 24 * k)}</g>)}
        <rect className="yel" x="100" y="30" width="90" height="96" rx="4" /><text className="mono" x="145" y="76" style={{ textAnchor: 'middle' }}>a photo of</text><text className="mono" x="145" y="88" style={{ textAnchor: 'middle' }}>a {'{object}'}.</text>
        {arrow(190, 78, 206, 78)}
        <polygon className="lil" points="206,30 266,36 266,120 206,126" /><text className="tx sm" x="233" y="75">Text</text><text className="tx sm" x="233" y="87">encoder</text>
        {labels.map((_, k) => <g key={k}>{arrow(266, 42 + 24 * k, 287, 42 + 24 * k)}{cell(288, 30 + 24 * k, 34, 24, 'lil', 'T' + (k + 1))}</g>)}
      </g>
      <path className="frame" d={`M0 ${C - 6}H360`} />
      {/* c) zero-shot prediction */}
      <g transform={`translate(0 ${C})`}>
        <text className="ttl" x="2" y="14">3 · Zero-shot prediction</text>
        {img(crops[0], 2, 34, 40)}{arrow(44, 54, 52, 54)}
        <polygon className="grn" points="52,34 112,42 112,66 52,74" /><text className="tx sm" x="80" y="51">Image</text><text className="tx sm" x="80" y="63">encoder</text>
        {arrow(112, 54, 123, 54)}{cell(124, 44, 30, 20, 'grn', 'I1')}{arrow(155, 54, 168, 54)}
        {sc.map((v, j) => <g key={j}>
          <text className="mono" x={192 + 46 * j} y="31" style={{ textAnchor: 'middle' }}>{trunc(labels[j], 7)}</text>
          <rect className={j === bi ? 'blu' : 'box'} x={170 + 46 * j} y="36" width="44" height="36" /><text className="tx sm" x={192 + 46 * j} y="52">{'I1·T' + (j + 1)}</text><text className="tx sm" x={192 + 46 * j} y="66">{v.toFixed(2)}</text>
        </g>)}
        {arrow(192 + 46 * bi, 72, 192 + 46 * bi, 90)}
        <rect className="yel" x="130" y="91" width="220" height="24" rx="4" /><text className="mono" x="240" y="106" style={{ textAnchor: 'middle' }}>{'a photo of a ' + labels[bi] + '.'}</text>
        <text className="tx sm" x="2" y="106" style={{ textAnchor: 'start' }}>predicted label →</text>
      </g>
    </svg>
  );
}
