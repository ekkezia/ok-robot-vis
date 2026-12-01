// Renders Arya's overlay cards (src/data/overlays.js) inside the explainer sidebar.
// Content lives in overlays.js; this file only decides which scene/beat is showing,
// fills {field} readouts from the simulation, and highlights pinned elements.
import { useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import { OVERLAYS } from './data/overlays.js';
import { SCANNET200 } from './data/catalog.js';
import { useStore, live } from './store.js';
import * as S from './sim/sim.js';

const BY_KEY = Object.fromEntries(OVERLAYS.map(o => [o.key, o]));

// Which overlay scene matches the app right now.
export function overlayKey(s) {
  if (s.build) return null;
  if (s.stage === 'server') return s.serverStep;
  if (s.stage === 'nav') { const p = s.nav?.phase; if (!p) return 'nav.retrieve'; return 'nav.' + (p === 'face' ? 'drive' : p === 'done' ? 'drop' : p); }
  if (s.stage === 'upload' && !s.uploading) return 'scan'; // recording just stopped: the scan's "saved" beat
  return s.stage;
}
// Beats that follow the animation instead of the pager (grasp/drop sub-steps, scan → saved).
function autoBeat(key, s) {
  const t = s.navProg || 0;
  if ((key === 'nav.grasp' || key === 'nav.drop') && !s.nav?.head) return 0;
  if (key === 'nav.grasp') return [0, 0.15, 0.33, 0.5, 0.62].filter(x => t >= x).length - 1;
  if (key === 'nav.drop') return t >= 0.3 ? 1 : 0;
  if (key === 'scan') return s.stage === 'upload' ? 1 : 0;
  return null;
}

// MathML output: no fonts or CSS to bundle; Chrome, Safari and Firefox render it natively.
const texCache = new Map();
function tex(src) { if (!texCache.has(src)) texCache.set(src, katex.renderToString(src, { output: 'mathml', displayMode: true, throwOnError: false })); return texCache.get(src); }

const f2 = (x, n = 2) => (x == null || Number.isNaN(x) ? null : Number(x).toFixed(n));
const sim = (v) => (v == null ? null : `${v} (sim.)`);
const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };

// Values for {field} placeholders, per scene. Anything missing shows as "—".
function fields(key, s) {
  const scan = s.scan; const nav = s.nav || {};
  switch (key) {
    case 'scan': { const d = live.depthStats; if (s.stage === 'upload') return { n: S.KF, w: S.IMG_W, h: S.IMG_H }; return { k: Math.min(S.KF, Math.round((s.scanProgress || 0) * S.KF)), dmin: f2(d?.dmin), dmax: f2(d?.dmax), n: S.KF, w: S.IMG_W, h: S.IMG_H }; }
    case 'detect': case 'segment': {
      if (!scan) return {}; const fi = s.viewFrame || 0; const f = scan.frames[fi]; const img = scan.images[fi];
      const det = f?.detections.slice().sort((a, b) => b.score - a.score)[0];
      const cos = f2(S.dot(unit(S.embed('cup')), unit(S.embed('mug'))));
      if (!det) return { cos: sim(cos) };
      const [x1, y1, x2, y2] = det.box; let mask = 0; const id = img?.idIndex?.[det.trueId];
      if (img && id) for (let y = Math.max(0, y1); y < Math.min(S.IMG_H, y2); y++) for (let x = Math.max(0, x1); x < Math.min(S.IMG_W, x2); x++) if (img.idMap[y * S.IMG_W + x] === id) mask++;
      return { label: det.label, score: f2(det.score), x1, y1, x2, y2, cos: sim(cos), mask_px: mask, box_px: Math.max(0, x2 - x1) * Math.max(0, y2 - y1) };
    }
    case 'embed': {
      const c = s.viewCrop; if (!c) return { d: sim(S.EMB_D) }; const e = unit(S.embed(c.d.clipLabel || c.d.label));
      let best = null, bs = -2; for (const l of SCANNET200) { const v = S.dot(e, unit(S.embed(l))); if (v > bs) { bs = v; best = l; } }
      return { d: sim(S.EMB_D), label: best, sim: sim(f2(bs)) };
    }
    case 'voxel': {
      if (!scan) return {}; const v = scan.voxels.reduce((a, b) => (b.w > a.w ? b : a), scan.voxels[0]); if (!v) return {};
      return { i: v.i, j: v.j, k: v.k, n: v.n, w: f2(v.w), label: v.label };
    }
    case 'nav.retrieve': {
      const r = s.retrieval; if (!r || !scan) return {}; const leg = nav.leg || 'A';
      if (leg === 'A') return { score: sim(f2(r.scoresA?.[r.chosen])) };
      const sc = S.scoreVoxels(scan.voxels, s.chip?.c); return { score: sim(f2(sc[r.target])) };
    }
    case 'nav.stand': { const i = nav.stand?.info; return i ? { d: Math.round(i.d), dobs: i.dobs >= 60 ? '60+' : Math.round(i.dobs), s: f2(i.s, 1) } : {}; }
    case 'nav.astar': return nav.path ? { len: f2(nav.path.length * S.CELL, 1), expanded: nav.order?.length } : {};
    case 'nav.grasp': { const h = nav.head; const g = h && h.best != null ? h.grasps[h.best] : null; return g ? { S: sim(f2(g.S)), theta: Math.round(g.theta * 180 / Math.PI), final: f2(g.final) } : {}; }
    case 'nav.drop': { const h = nav.head; return h && !h.none ? { xm: f2(h.xm), ym: f2(h.ym), zmax: f2(h.zmax) } : {}; }
    default: return {};
  }
}
const fill = (line, F) => line.replace(/\{(\w+)\}/g, (_, k) => (F[k] ?? '—'));
function caption(text, s) {
  const c = s.chip; if (!c) return text; const q = s.nav?.leg === 'C' ? c.c : c.a;
  return text.replace(/\{A\}/g, c.a).replace(/\{B\}/g, c.b).replace(/\{C\}/g, c.c).replace(/(['"])remote\1/g, (m, qt) => qt + q + qt);
}

// Outline the on-screen element a pin card refers to (elements carry data-anchor="a b c").
function useAnchor(anchor) {
  useEffect(() => {
    if (!anchor) return; const els = [...document.querySelectorAll(`[data-anchor~="${anchor}"]`)];
    els.forEach(el => el.classList.add('anchor-hi')); return () => els.forEach(el => el.classList.remove('anchor-hi'));
  }, [anchor]);
}

function Card({ c, F }) {
  const [hover, setHover] = useState(false); useAnchor(hover ? c.pin?.anchor : null);
  return (
    <div className={'ocard k-' + c.kind} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)} tabIndex={c.pin ? 0 : undefined}>
      {c.kind === 'oncall'
        ? <div className="oc-call"><i>{c.initials}</i><div><span>On call</span><b>{c.title}</b><em>{c.role}</em></div></div>
        : <><span className="oc-kind">{c.kind === 'math' ? 'The math' : c.kind === 'pin' ? 'Pinned' : c.kind === 'token' ? 'Tokens' : 'Note'}</span>
          {!(c.kind === 'math' && c.title === 'The math') && <b className="oc-title" dangerouslySetInnerHTML={{ __html: c.title }} />}</>}
      {c.tex && <div className="oc-tex" dangerouslySetInnerHTML={{ __html: tex(c.tex) }} />}
      {c.svg && <div className="oc-fig" dangerouslySetInnerHTML={{ __html: c.svg }} />}
      {c.text && <p>{c.text}</p>}
      {c.readout && <div className="oc-read">{c.readout.map((l, i) => <div key={i}>{fill(l, F)}</div>)}</div>}
      {c.src && <small className="oc-src">{c.src}</small>}
    </div>
  );
}

export function OverlayCards() {
  const s = useStore(); const key = overlayKey(s); const o = key && BY_KEY[key];
  const [manual, setManual] = useState(0); const [, tick] = useState(0);
  useEffect(() => setManual(0), [key]);
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(id); }, []); // live readouts
  const auto = o ? autoBeat(key, s) : null; const n = o?.beats.length || 0;
  const bi = Math.max(0, Math.min(n - 1, auto ?? manual)); const beat = o?.beats[bi];
  const F = useMemo(() => (o ? fields(key, s) : {}), [key, s, s.navProg, s.viewFrame, s.viewCrop, s.scanProgress, Math.floor(Date.now() / 500)]);
  if (!o || !beat) return null;
  return (
    <section className="ocards" aria-label="Up close">
      <header>
        <div><span>Up close</span><b>{o.title}</b></div>
        {n > 1 && <nav>
          <button onClick={() => setManual(Math.max(0, bi - 1))} disabled={auto != null || bi === 0} aria-label="Previous card set">‹</button>
          <em>{bi + 1}/{n}</em>
          <button onClick={() => setManual(Math.min(n - 1, bi + 1))} disabled={auto != null || bi === n - 1} aria-label="Next card set">›</button>
        </nav>}
      </header>
      <p className="oc-cap">{caption(beat.caption, s)}{auto != null && n > 1 && <i> · follows the animation</i>}</p>
      {beat.cards.map((c, i) => <Card key={key + beat.id + i} c={c} F={F} />)}
    </section>
  );
}
