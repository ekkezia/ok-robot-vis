// SAM: give it a prompt (box or point), get the object's exact mask back.
import { useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat, hexRGB } from './kit.jsx';

export default function SamPrompt({ scan }) {
  const [i, setI, frame, image] = useKeyframe(scan, 4);
  const [mode, setMode] = useState('box'); const [box, setBox] = useState(null); const [drag, setDrag] = useState(null); const [pt, setPt] = useState(null); const [k, setK] = useState(-1);
  if (!scan) return <NeedsScan />;
  const dets = frame.detections; const prompt = k >= 0 && dets[k] ? { box: dets[k].box } : mode === 'box' ? (box ? { box } : null) : (pt ? { pt } : null);
  // simulated SAM: the object id under the prompt, restricted to the box for box prompts
  let mask = null, label = null, area = 0;
  if (prompt) {
    let id = 0;
    if (prompt.pt) id = image.idMap[prompt.pt[1] * S.IMG_W + prompt.pt[0]];
    else { const [x1, y1, x2, y2] = prompt.box; const cnt = {}; for (let y = y1; y < y2; y += 2) for (let x = x1; x < x2; x += 2) { const v = image.idMap[y * S.IMG_W + x]; if (v) cnt[v] = (cnt[v] || 0) + 1; } id = +(Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || 0); }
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
  return (
    <div className="c-grid">
      <div><FrameCanvas image={image} paint={paint} deps={[mask, JSON.stringify(prompt), i]} onPointer={onPointer} className="crosshair" /><FramePicker scan={scan} i={i} setI={(j) => { setI(j); setK(-1); setBox(null); setPt(null); }} /></div>
      <div className="c-side">
        <p><b>Segment Anything</b> is "promptable": you tell it roughly where, and it returns the exact outline of the object there. OK-Robot uses OWL-ViT's boxes as the prompts.</p>
        <div className="c-chips"><button className={mode === 'box' && k < 0 ? 'on' : ''} onClick={() => { setMode('box'); setK(-1); }}>Draw a box</button><button className={mode === 'point' && k < 0 ? 'on' : ''} onClick={() => { setMode('point'); setK(-1); }}>Click a point</button></div>
        <p className="c-note">Or use the detector's boxes, as OK-Robot does:</p>
        <div className="c-chips">{dets.slice(0, 8).map((d, j) => <button key={d.id} className={j === k ? 'on' : ''} onClick={() => setK(j)}>{d.label}</button>)}</div>
        <Stat k="Mask belongs to" v={label || '—'} />
        {prompt?.box && <Stat k="Box pixels / mask pixels" v={`${boxArea.toLocaleString()} / ${area.toLocaleString()}`} />}
        <p>The box contains counter, wall and other objects too; the mask keeps only the object. That is why OK-Robot back-projects <b>mask</b> pixels, not box pixels, into its map.</p>
        <p className="c-note">Simulated: masks come from the scene's object-ID render. The real SAM predicts them from pixels with an image encoder, a prompt encoder and a small mask decoder.</p>
      </div>
    </div>
  );
}
