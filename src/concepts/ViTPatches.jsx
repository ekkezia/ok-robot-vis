// Vision Transformer: the image is cut into 16×16 patches; each patch becomes one token.
import { useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan } from './kit.jsx';

const P = 16;

export default function ViTPatches({ scan }) {
  const [i, setI, , image] = useKeyframe(scan, 3);
  const [sel, setSel] = useState([8, 6]);
  const [px, setPx] = useState(null); const [thumbs, setThumbs] = useState([]);
  if (!scan) return <NeedsScan />;
  const cols = Math.floor(S.IMG_W / P), rows = Math.floor(S.IMG_H / P);
  const [sx, sy] = [Math.min(sel[0], cols - 1), Math.min(sel[1], rows - 1)];
  const onPointer = (t, [x, y]) => { if (t !== 'up') setSel([Math.floor(x / P), Math.floor(y / P)]); };
  const crop = (ctx, cx, cy) => { const c = document.createElement('canvas'); c.width = c.height = P; c.getContext('2d').drawImage(ctx.canvas, cx * P, cy * P, P, P, 0, 0, P, P); return c.toDataURL(); };
  const paint = (ctx) => {
    // thumbnails for the diagram are cropped before the grid is drawn: the selected patch and the next 5 in its row (wrapping)
    const th = Array.from({ length: 6 }, (_, k) => crop(ctx, (sx + k) % cols, sy)); setThumbs(th); setPx(th[0]);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.6;
    for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * P, 0); ctx.lineTo(x * P, rows * P); ctx.stroke(); }
    for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * P); ctx.lineTo(cols * P, y * P); ctx.stroke(); }
    ctx.strokeStyle = '#7cf0ff'; ctx.lineWidth = 2; ctx.strokeRect(sx * P, sy * P, P, P);
  };
  return (
    <div className="c-side">
      <VitDiagram thumbs={thumbs} />
      <p>A Vision Transformer (ViT) cuts the image into a grid of patches (16x16 here) and treats each patch the way a language model treats a word. A learned linear layer turns each patch into an embedding vector called a token. A position embedding is added to each token so the model knows where its patch came from. A stack of transformer layers then lets every token attend to every other token, so a patch showing part of a mug can draw on the patches showing the rest of it. OWL-ViT and CLIP both use a ViT as their image encoder. Tap any patch on the image to see it up close.</p>
      <div className="c-patch">{px && <img src={px} alt="selected patch" />}<span className="c-note">Selected patch (16×16 px), enlarged</span></div>
      <FrameCanvas image={image} paint={paint} deps={[sx, sy]} onPointer={onPointer} />
      <FramePicker scan={scan} i={i} setI={setI} />
      <p className="c-note">OWL-ViT drops the single label head and keeps every output token: each one predicts a box and an embedding.</p>
    </div>
  );
}

// Architecture sketch, bottom to top: patches → embedding (+ position) → L transformer blocks → one output per token.
function VitDiagram({ thumbs }) {
  const D = 70; // main block is shifted down to leave room for the classification head above it
  const xs = Array.from({ length: 7 }, (_, k) => 92 + 40 * k); // [CLS] + 6 patches
  const mid = 210, W = 150, rx = 300; // block stack centre, block width, residual lane
  const arrow = (x1, y1, x2, y2) => <path className="ln" d={`M${x1} ${y1}L${x2} ${y2}`} markerEnd="url(#vit-ar)" />;
  const plus = (x, y) => <g><circle className="box" cx={x} cy={y} r="7" /><path className="ln" d={`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`} /></g>;
  const box = (x, y, w, h, t, tint) => <g><rect className={tint ? 'tint' : 'box'} x={x} y={y} width={w} height={h} rx="4" /><text className="tx" x={x + w / 2} y={y + h / 2 + 4}>{t}</text></g>;
  const rep = (sub) => <>Rep<tspan dy="3" fontSize="8.5">{sub}</tspan></>;
  return (
    <svg className="vit-svg" viewBox="0 0 360 516" role="img" aria-label="Vision Transformer architecture: patches, embedding, transformer blocks, one output per token">
      <defs><marker id="vit-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink)" /></marker></defs>
      {/* classification head above Rep_cls */}
      <text className="tx" x="110" y="12">Label (classification ViT)</text>
      {arrow(xs[0], 34, xs[0], 18)}{box(xs[0] - 38, 34, 76, 22, 'MLP head', true)}
      {arrow(xs[0], 80, xs[0], 58)}{box(xs[0] - 38, 80, 76, 20, 'Norm')}
      {arrow(xs[0], 122, xs[0], 102)}
      <g transform={`translate(0 ${D})`}>
        {/* output row */}
        {xs.map((x, k) => <g key={k}><text className="tx" x={x} y="66">{rep(k === 0 ? 'cls' : k)}</text><path className="ln" d={`M${x} 98V74`} markerEnd="url(#vit-ar)" /></g>)}
        {/* × L block */}
        <rect className="blk" x="66" y="98" width="288" height="198" rx="12" />
        <text className="tx" x="346" y="116" textAnchor="end" style={{ textAnchor: 'end' }}>× L</text>
        <path className="ln" d={`M${mid} 296V104`} />
        {box(mid - W / 2, 272, W, 16, 'Norm')}
        {box(mid - W / 2, 242, W, 22, 'Multi-head attention', true)}
        {plus(mid, 224)}
        <path className="ln" d={`M${mid} 292H${rx}V224H${mid + 7}`} markerEnd="url(#vit-ar)" />
        {box(mid - W / 2, 196, W, 16, 'Norm')}
        {box(mid - W / 2, 164, W, 22, 'MLP', true)}
        {plus(mid, 146)}
        <path className="ln" d={`M${mid} 218H${rx}V146H${mid + 7}`} markerEnd="url(#vit-ar)" />
        {/* one line per token into the block */}
        {xs.map((x, k) => <path key={k} className="ln" d={`M${x} 342V298`} />)}
        {/* position embedding joins by ⊕ */}
        <path className="ln" d={`M63 322H${xs[6] + 8}`} />
        {xs.map((x, k) => <g key={k}>{plus(x, 322)}</g>)}
        <rect className="box" x="0" y="306" width="63" height="32" rx="4" /><text className="tx" x="31.5" y="319">Position</text><text className="tx" x="31.5" y="332">embedding</text>
        {/* patch embedding bar */}
        {box(xs[0] - 22, 342, xs[6] - xs[0] + 44, 24, 'Patch embedding (linear)', true)}
        {xs.map((x, k) => <path key={k} className="ln" d={`M${x} 388V368`} markerEnd="url(#vit-ar)" />)}
        {/* input row: [CLS] + selected patch and the next five in its row */}
        <rect className="box" x={xs[0] - 17} y="388" width="34" height="34" rx="3" /><text className="tx" x={xs[0]} y="409">[CLS]</text>
        {thumbs.map((t, k) => <g key={k}><image href={t} x={xs[k + 1] - 17} y="388" width="34" height="34" style={{ imageRendering: 'pixelated' }} /><rect className={k === 0 ? 'sel' : 'frame'} x={xs[k + 1] - 17} y="388" width="34" height="34" /></g>)}
        <text className="tx" x="210" y="440">image patches (16×16 px)</text>
      </g>
    </svg>
  );
}
