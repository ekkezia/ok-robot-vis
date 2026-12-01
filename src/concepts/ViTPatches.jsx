// Vision Transformer: the image is cut into p×p patches; each patch becomes one token.
import { useMemo, useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat } from './kit.jsx';

export default function ViTPatches({ scan }) {
  const [i, setI, , image] = useKeyframe(scan, 3);
  const [p, setP] = useState(16); const [sel, setSel] = useState([8, 6]); const [attn, setAttn] = useState(false);
  const [px, setPx] = useState(null);
  if (!scan) return <NeedsScan />;
  const cols = Math.floor(S.IMG_W / p), rows = Math.floor(S.IMG_H / p), n = cols * rows;
  const [sx, sy] = [Math.min(sel[0], cols - 1), Math.min(sel[1], rows - 1)];
  const onPointer = (t, [x, y]) => { if (t !== 'up') setSel([Math.floor(x / p), Math.floor(y / p)]); };
  const paint = (ctx) => {
    const data = ctx.getImageData(0, 0, S.IMG_W, S.IMG_H).data; const mean = (cx, cy) => { let r = 0, g = 0, b = 0, k = 0; for (let y = cy * p; y < cy * p + p; y += 2) for (let x = cx * p; x < cx * p + p; x += 2) { const q = (y * S.IMG_W + x) * 4; r += data[q]; g += data[q + 1]; b += data[q + 2]; k++; } return [r / k, g / k, b / k]; };
    if (attn) { // illustrative attention: similar colour + same object => attends more
      const m0 = mean(sx, sy), id0 = image.idMap[(sy * p + p / 2) * S.IMG_W + sx * p + p / 2]; const w = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const m = mean(x, y); const d = Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]); const same = id0 && image.idMap[(y * p + p / 2) * S.IMG_W + x * p + p / 2] === id0; w.push(Math.exp(-d / 40) * (same ? 2.5 : 1)); }
      const mx = Math.max(...w); w.forEach((v, k) => { ctx.fillStyle = `rgba(255,200,40,${0.65 * v / mx})`; ctx.fillRect((k % cols) * p, Math.floor(k / cols) * p, p, p); });
    }
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.6;
    for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * p, 0); ctx.lineTo(x * p, rows * p); ctx.stroke(); }
    for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * p); ctx.lineTo(cols * p, y * p); ctx.stroke(); }
    ctx.strokeStyle = '#7cf0ff'; ctx.lineWidth = 2; ctx.strokeRect(sx * p, sy * p, p, p);
    // enlarged patch preview
    const c = document.createElement('canvas'); c.width = c.height = p; c.getContext('2d').drawImage(ctx.canvas, sx * p, sy * p, p, p, 0, 0, p, p); setPx(c.toDataURL());
  };
  return (
    <div className="c-grid">
      <div>
        <FrameCanvas image={image} paint={paint} deps={[p, sx, sy, attn]} onPointer={onPointer} />
        <FramePicker scan={scan} i={i} setI={setI} />
      </div>
      <div className="c-side">
        <p>A Vision Transformer never sees "an image". It cuts it into a grid of <b>{p}×{p}</b> pixel patches and treats each patch like a word in a sentence.</p>
        <div className="c-chips">{[8, 16, 32].map(v => <button key={v} className={v === p ? 'on' : ''} onClick={() => setP(v)}>{v} px patches</button>)}</div>
        <div className="c-patch">{px && <img src={px} alt="selected patch" />}<div>
          <p>This patch has {p}×{p}×3 = <b>{(p * p * 3).toLocaleString()}</b> numbers. A learned linear layer turns them into one <b>token</b> vector (768 numbers in ViT-B), and a <b>position embedding</b> is added so the model knows where the patch was.</p></div></div>
        <Stat k="Tokens in this image" v={`${cols} × ${rows} = ${n}`} />
        <Stat k="Selected token" v={`#${sy * cols + sx} (row ${sy}, col ${sx})`} />
        <p>Transformer layers then let every token look at every other token (self-attention), so a patch of mug can "talk to" the rest of the mug. Smaller patches keep more detail but give more tokens, and cost grows with the square of the token count.</p>
        <label className="c-check"><input type="checkbox" checked={attn} onChange={e => setAttn(e.target.checked)} /> Show which patches this one attends to <em>(illustrative, not a real model)</em></label>
        <p className="c-note">OWL-ViT and CLIP both use a ViT image encoder. Tap any patch on the image.</p>
      </div>
    </div>
  );
}
