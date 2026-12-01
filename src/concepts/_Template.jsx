// Copy this file to make a new concept, then register it in ./index.js.
// Props: scan (current recording or null), room (current room), close() to dismiss.
import { useState } from 'react';
import { S, useKeyframe, FrameCanvas, FramePicker, NeedsScan, Stat } from './kit.jsx';

export default function MyConcept({ scan }) {
  const [i, setI, frame, image] = useKeyframe(scan);
  const [t, setT] = useState(0.5);
  if (!scan) return <NeedsScan />;
  return (
    <div className="c-grid">
      <div>
        <FrameCanvas image={image} deps={[t]} paint={ctx => { ctx.fillStyle = `rgba(124,240,255,${t})`; ctx.fillRect(10, 10, 60, 40); }} />
        <FramePicker scan={scan} i={i} setI={setI} />
      </div>
      <div className="c-side">
        <p>Explain one idea here, in two or three short sentences.</p>
        <label className="c-range">Something to vary <input type="range" min="0" max="1" step="0.01" value={t} onChange={e => setT(+e.target.value)} /></label>
        <Stat k="Detections in this frame" v={frame.detections.length} />
      </div>
    </div>
  );
}
