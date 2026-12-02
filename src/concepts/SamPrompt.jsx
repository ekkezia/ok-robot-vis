// SAM: give it a prompt (box or point), get the object's exact mask back.
import { useEffect, useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat, hexRGB } from './kit.jsx';

// Simulated SAM: the object id under the prompt, restricted to the box for box prompts.
function idUnder(image, prompt) {
  if (prompt.pt) return image.idMap[prompt.pt[1] * S.IMG_W + prompt.pt[0]];
  const [x1, y1, x2, y2] = prompt.box; const cnt = {};
  for (let y = y1; y < y2; y += 2) for (let x = x1; x < x2; x += 2) { const v = image.idMap[y * S.IMG_W + x]; if (v) cnt[v] = (cnt[v] || 0) + 1; }
  return +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 0);
}

export default function SamPrompt({ scan }) {
  const [i, setI, frame, image] = useKeyframe(scan, 4);
  const [mode, setMode] = useState('box'); const [box, setBox] = useState(null); const [drag, setDrag] = useState(null); const [pt, setPt] = useState(null); const [k, setK] = useState(-1);
  if (!scan) return <NeedsScan />;
  const dets = frame.detections; const prompt = k >= 0 && dets[k] ? { box: dets[k].box } : mode === 'box' ? (box ? { box } : null) : (pt ? { pt } : null);
  // simulated SAM: the object id under the prompt, restricted to the box for box prompts
  let mask = null, label = null, area = 0;
  if (prompt) {
    const id = idUnder(image, prompt);
    if (id) { mask = id; const itemId = Object.entries(image.idIndex).find(([, v]) => v === id)?.[0]; label = scan.items.find(t => t.id === itemId)?.label; for (let p = 0; p < image.idMap.length; p++) if (image.idMap[p] === id) area++; }
  }
  const boxArea = prompt?.box ? (prompt.box[2] - prompt.box[0]) * (prompt.box[3] - prompt.box[1]) : 0;
  const onPointer = (t, [x, y]) => {
    setK(-1);
    if (mode === 'point') { if (t === 'down') setPt([x, y]); return; }
    if (t === 'down') setDrag([x, y]); else if (t === 'move' && drag) setBox([Math.min(drag[0], x), Math.min(drag[1], y), Math.max(drag[0], x), Math.max(drag[1], y)]); else if (t === 'up') setDrag(null);
  };
  const paint = (ctx) => {
    if (mask) { const im = ctx.getImageData(0, 0, S.IMG_W, S.IMG_H); const [r, g, b] = hexRGB('#9b5de5'); for (let p = 0; p < image.idMap.length; p++) if (image.idMap[p] === mask) { const q = p * 4; im.data[q] = im.data[q] * 0.35 + r * 0.65; im.data[q + 1] = im.data[q + 1] * 0.35 + g * 0.65; im.data[q + 2] = im.data[q + 2] * 0.35 + b * 0.65; } ctx.putImageData(im, 0, 0); }
    if (prompt?.box) { const [x1, y1, x2, y2] = prompt.box; ctx.setLineDash([4, 3]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x1, y1, x2 - x1, y2 - y1); ctx.setLineDash([]); }
    if (prompt?.pt) { ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(prompt.pt[0], prompt.pt[1], 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); }
  };
  const thumbMask = mask || (dets[0] ? idUnder(image, { box: dets[0].box }) : 0);
  return (
    <div className="c-side">
      <SamDiagram image={image} maskId={thumbMask} />
      <p>SAM has three parts. A large image encoder (ViT) processes the image once and produces an image embedding. A prompt encoder turns points, boxes or a rough mask into embeddings of its own, and a lightweight mask decoder combines the two to predict the mask. Because the expensive encoder runs only once per image, each new prompt needs only a pass through the small decoder, which takes milliseconds, so multiple segmentations on the same image are fast (amortized cost). When a prompt is ambiguous, such as a point on a mug's handle that could mean the handle or the whole mug, SAM returns several candidate masks, each with a confidence score.</p>
      <p>Training such a model requires large datasets annotated with masks. Due to lack of such datasets, the authors built a data engine in which the model and the dataset improved together. At first, annotators drew masks with SAM's help, and the model was retrained on what they produced. Next, SAM labelled the objects it was confident about and annotators filled in the rest. Finally, SAM segmented images on its own, prompted by a regular grid of points. The result, SA-1B, contains over a billion masks on 11 million licensed, privacy-respecting images, and nearly all of its masks were generated automatically.</p>
      <p>Below, draw a box, click a point, or choose one of OWL-ViT's detections as the prompt.</p>
      <FrameCanvas image={image} paint={paint} deps={[mask, JSON.stringify(prompt), i]} onPointer={onPointer} className="crosshair" />
      <FramePicker scan={scan} i={i} setI={(j) => { setI(j); setK(-1); setBox(null); setPt(null); }} />
      <div className="c-chips"><button className={mode === 'box' && k < 0 ? 'on' : ''} onClick={() => { setMode('box'); setK(-1); }}>Draw a box</button><button className={mode === 'point' && k < 0 ? 'on' : ''} onClick={() => { setMode('point'); setK(-1); }}>Click a point</button></div>
      <p className="c-note">Or use the detector's boxes, as OK-Robot does:</p>
      <div className="c-chips">{dets.slice(0, 8).map((d, j) => <button key={d.id} className={j === k ? 'on' : ''} onClick={() => setK(j)}>{d.label}</button>)}</div>
      <Stat k="Mask belongs to" v={label || '—'} />
      {prompt?.box && <Stat k="Box pixels / mask pixels" v={`${boxArea.toLocaleString()} / ${area.toLocaleString()}`} />}
    </div>
  );
}

// Keyframe and keyframe-with-mask thumbnails (blue overlay) for the diagram.
function useSamThumbs(image, maskId) {
  const [t, setT] = useState({ img: '', msk: '' });
  useEffect(() => {
    const im = new Image();
    im.onload = () => {
      const W = S.IMG_W, H = S.IMG_H, c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.drawImage(im, 0, 0, W, H);
      const small = () => { const d = document.createElement('canvas'); d.width = 120; d.height = Math.round(120 * H / W); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); return d.toDataURL(); };
      const img = small();
      if (maskId) { const d = ctx.getImageData(0, 0, W, H); const [r, g, b] = hexRGB('#3b82f6'); for (let p = 0; p < image.idMap.length; p++) if (image.idMap[p] === maskId) { const q = p * 4; d.data[q] = d.data[q] * 0.35 + r * 0.65; d.data[q + 1] = d.data[q + 1] * 0.35 + g * 0.65; d.data[q + 2] = d.data[q + 2] * 0.35 + b * 0.65; } ctx.putImageData(d, 0, 0); }
      setT({ img, msk: small() });
    };
    im.src = image.rgb;
  }, [image, maskId]);
  return t;
}

// Panel a: SAM model (collapsed or expanded); panel b: the data engine loop.
function SamDiagram({ image, maskId }) {
  const [open, setOpen] = useState(false);
  const { img, msk } = useSamThumbs(image, maskId);
  const r = S.IMG_H / S.IMG_W;
  const arrow = (d) => <path className="ln" d={d} markerEnd="url(#sam-ar)" />;
  const box = (x, y, w, h, lines, cls = 'box') => <g><rect className={cls} x={x} y={y} width={w} height={h} rx="4" />{lines.map((t, k) => <text key={k} className="tx sm" x={x + w / 2} y={y + h / 2 + 3.5 + (k - (lines.length - 1) / 2) * 12}>{t}</text>)}</g>;
  const thumb = (src, x, cy, w) => <g><image href={src} x={x} y={cy - w * r / 2} width={w} height={w * r} /><rect className="frame" x={x} y={cy - w * r / 2} width={w} height={w * r} /></g>;
  const toggle = (x, y, t, anchor) => <text className="tx sm tog" x={x} y={y} style={{ textAnchor: anchor, fontWeight: 700 }}>{t}</text>;
  const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o); } };
  const defs = (id) => <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink)" /></marker></defs>;
  const sc = ['0.93', '0.81', '0.64'];
  return (
    <>
      <svg className="vit-svg" viewBox={`0 0 360 ${open ? 240 : 156}`} role="group" aria-label="Segment Anything model diagram">
        {defs('sam-ar')}
        <text className="ttl" x="2" y="14">Model</text>
        {!open ? <>
          {/* prompt icons */}
          <circle cx="14" cy="46" r="4" fill="var(--ink)" /><circle cx="30" cy="46" r="4" fill="var(--ink)" />
          <rect x="44" y="38" width="18" height="16" fill="none" stroke="var(--ink)" strokeDasharray="3 2" /><path d="M76 48q3-12 13-7q10 4 2 12q-8 5-15-5z" fill="#9aa8b8" stroke="var(--ink)" strokeWidth="1" />
          <text className="tx sm" x="52" y="70">prompt</text>
          {thumb(img, 2, 108, 64)}<text className="tx sm" x="34" y="140">image</text>
          {arrow('M100 46H128V84H146')}{arrow('M68 108H146')}
          <g role="button" tabIndex="0" aria-expanded="false" aria-label="Expand SAM" onClick={() => setOpen(true)} onKeyDown={key} style={{ cursor: 'pointer' }}>
            <rect className="yel" x="148" y="66" width="76" height="72" rx="6" /><text className="tx" x="186" y="96" style={{ fontWeight: 700 }}>SAM</text>{toggle(186, 126, '+ Expand', 'middle')}
          </g>
          {arrow('M224 102H250')}{thumb(msk, 252, 102, 72)}<text className="tx sm" x="288" y="140">valid mask</text>
        </> : <>
          <rect className="yel" x="2" y="22" width="356" height="212" rx="8" />
          <text className="tx" x="10" y="40" style={{ textAnchor: 'start', fontWeight: 700 }}>SAM</text>
          <g role="button" tabIndex="0" aria-expanded="true" aria-label="Collapse SAM" onClick={() => setOpen(false)} onKeyDown={key} style={{ cursor: 'pointer' }}><rect x="270" y="26" width="86" height="18" fill="transparent" />{toggle(350, 40, '− Collapse', 'end')}</g>
          {thumb(img, 8, 96, 40)}{arrow('M49 96H55')}
          {box(56, 66, 50, 60, ['image', 'encoder'], 'grn')}{arrow('M106 96H113')}
          <text className="tx sm" x="120" y="50">image</text><text className="tx sm" x="120" y="61">embedding</text>
          {[0, 1, 2, 3].map(k => <rect key={k} className="grn" x="114" y={68 + k * 14} width="12" height="12" />)}
          {arrow('M127 96H140')}<circle className="box" cx="148" cy="96" r="7" /><path className="ln" d="M144 96H152M148 92V100" />
          {arrow('M155 96H165')}
          {box(166, 72, 58, 48, ['mask', 'decoder'], 'org')}
          <polygon className="lil" points="133,160 163,160 156,134 140,134" /><text className="tx sm" x="148" y="150">conv</text>
          {arrow('M148 133V104')}<text className="tx sm" x="148" y="186">mask</text>{arrow('M148 174V162')}
          {box(166, 150, 58, 32, ['prompt', 'encoder'], 'lil')}{arrow('M195 150V122')}
          <text className="tx sm" x="176" y="208">points</text><text className="tx sm" x="214" y="208">box</text>{arrow('M176 197V184')}{arrow('M214 197V184')}
          {[0, 1, 2].map(k => { const cy = 58 + k * 38; return <g key={k}>{arrow(`M225 96L238 ${cy}`)}{thumb(msk, 240, cy, 30)}
            <text className="tx sm" x="274" y={cy - 2} style={{ textAnchor: 'start' }}>, score</text><text className="tx sm" x="274" y={cy + 10} style={{ textAnchor: 'start' }}>{sc[k]} (sim.)</text></g>; })}
        </>}
      </svg>
      <svg className="vit-svg" viewBox="0 0 360 150" role="img" aria-label="SAM data engine: the model and the dataset improve each other in a loop, producing SA-1B">
        {defs('sam-ar2')}
        <text className="ttl" x="2" y="14">Data engine</text>
        {box(6, 62, 70, 36, ['model'], 'yel')}
        <rect className="blu" x="128" y="62" width="70" height="36" rx="18" /><text className="tx sm" x="163" y="84">data</text>
        <path className="ln" d="M41 62V44H163V60" markerEnd="url(#sam-ar2)" /><text className="tx sm" x="102" y="38">annotate</text>
        <path className="ln" d="M163 98V116H41V100" markerEnd="url(#sam-ar2)" /><text className="tx sm" x="102" y="132">train</text>
        <path className="ln" d="M199 80H236" strokeDasharray="4 3" markerEnd="url(#sam-ar2)" />
        <rect className="blu" x="238" y="30" width="120" height="100" rx="14" />
        <text className="tx sm" x="298" y="50" style={{ fontWeight: 700 }}>SA-1B</text>
        {['over 1 billion masks', '11 million images', 'licensed,', 'privacy-respecting'].map((t, k) => <text key={k} className="tx sm" x="298" y={70 + k * 15}>{t}</text>)}
      </svg>
    </>
  );
}
