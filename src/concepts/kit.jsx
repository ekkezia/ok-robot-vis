// Shared helpers for concept overlays. Concept files may import from here, from '../sim/sim.js',
// and from react. Nothing else in the app needs to change to add a concept.
import { useEffect, useRef, useState } from 'react';
import * as S from '../sim/sim.js';
export { S };

// Pick one of the recorded keyframes (24 per scan). Returns [index, setIndex, frame, image].
export function useKeyframe(scan, start = 0) {
  const [i, setI] = useState(start);
  const n = scan?.images?.length || 0;
  return [Math.min(i, Math.max(0, n - 1)), setI, scan?.frames?.[i], scan?.images?.[i]];
}

// Draw a keyframe's RGB image into a canvas, then let `paint(ctx)` draw on top. Re-runs when deps change.
export function FrameCanvas({ image, paint, deps = [], onPointer, className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current; if (!c || !image) return; const ctx = c.getContext('2d'); const im = new Image();
    im.onload = () => { ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, S.IMG_W, S.IMG_H); paint && paint(ctx); };
    im.src = image.rgb;
  }, [image, ...deps]);
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * S.IMG_W), Math.floor((e.clientY - r.top) / r.height * S.IMG_H)]; };
  return <canvas ref={ref} width={S.IMG_W} height={S.IMG_H} className={'c-frame ' + className}
    onPointerDown={e => onPointer && onPointer('down', pos(e), e)} onPointerMove={e => onPointer && onPointer('move', pos(e), e)} onPointerUp={e => onPointer && onPointer('up', pos(e), e)} />;
}

// Row of keyframe thumbnails to switch frames.
export function FramePicker({ scan, i, setI }) {
  if (!scan) return null;
  return <div className="c-strip">{scan.images.map((im, j) => <button key={j} className={j === i ? 'on' : ''} onClick={() => setI(j)} aria-label={`Keyframe ${j}`}><img src={im.rgb} alt="" /></button>)}</div>;
}

// Shown when a concept needs a recorded room but none exists yet.
export function NeedsScan() { return <p className="c-note">Record a room first: this explanation uses the keyframes you captured.</p>; }

// Small labelled value, e.g. <Stat k="Tokens" v="300" />
export const Stat = ({ k, v }) => <div className="c-stat"><span>{k}</span><b>{v}</b></div>;

// Horizontal bar chart of a vector (positive = colour, negative = grey).
export function VecBars({ v, col = '#7cf0ff', h = 56 }) {
  return <div className="c-vec" style={{ height: h }}>{v.map((x, i) => <i key={i} style={{ height: Math.min(50, Math.abs(x) * 160) + '%', background: x > 0 ? col : '#64748b', alignSelf: x > 0 ? 'flex-end' : 'flex-start' }} />)}</div>;
}

export const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
