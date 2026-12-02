// Renders Arya's overlay cards (src/data/overlays.js) ON the stage, over the components they explain.
// Content lives in overlays.js; this file decides which scene/beat is showing, fills {field} readouts
// from the simulation, places each card in its `place` slot (tl, tr, ml, mr, bl, br, bc) while
// keeping clear of the minimap, phone, profile card and bottom bar, and draws a leader line from
// every pin card to the element it is pinned to (data-anchor="…" in UI.jsx).
// On screens under 1024px wide there is no room over the scene, so the same cards render in the
// explainer sheet instead (mode="sheet").
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { OVERLAYS } from './data/overlays.js';
import { SCANNET200 } from './data/catalog.js';
import { useStore, live, roomById, getItems } from './store.js';
import * as S from './sim/sim.js';

const BY_KEY = Object.fromEntries(OVERLAYS.map(o => [o.key, o]));
// Card kinds in overlays.js that are not shown. 'oncall' duplicated the model intro in the sidebar.
export const HIDDEN_KINDS = ['oncall'];

// Which overlay scene matches the app right now.
export function overlayKey(s) {
  if (s.build || s.stage === 'overview') return null; // no overlay cards on the house (home) screen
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
// Live words for card text: {A} {B} {C} {Q} {name} {near} (see the header of overlays.js).
function ctxOf(s) {
  const c = s.chip; const r = s.roomId && roomById(s.roomId);
  const A = c?.a || 'remote', B = c?.b || 'couch', C = c?.c || 'coffee table'; const Q = s.nav?.leg === 'C' ? C : A;
  return { A, B, C, Q, name: r?.character.name || 'The character', near: nearOf(s, s.nav?.picked || A, B) };
}
// The things around the object the robot is grasping ("the desk and the monitor"), from the room as it is now.
function nearOf(s, label, b) {
  const rid = s.roomId; if (!rid) return `the ${b}`; const items = getItems(rid, s.clutter[rid], s.seed[rid]);
  const it = items.find(i => i.label === label && i.on === b) || items.find(i => i.label === label); if (!it) return `the ${b}`;
  const seen = new Set([label]); const out = [];
  items.map(i => [i, Math.hypot(i.pos[0] - it.pos[0], i.pos[2] - it.pos[2])]).filter(([i, d]) => d < 0.9 && !seen.has(i.label)).sort((x, y) => x[1] - y[1])
    .forEach(([i]) => { if (out.length < 2 && !seen.has(i.label)) { seen.add(i.label); out.push(`the ${i.label}`); } });
  return out.length ? out.join(' and ') : `the ${b}`;
}
const subst = (str, ctx) => (str == null ? str : String(str).replace(/\{(A|B|C|Q|name|near)\}/g, (_, k) => ctx[k]));
function caption(text, s) {
  const ctx = ctxOf(s); return subst(text, ctx).replace(/(['"])remote\1/g, (m, qt) => qt + ctx.Q + qt); // storyboard's 'remote' = the live query
}


// Outline the on-screen element a pin card refers to (elements carry data-anchor="a b c").
function useAnchor(anchor, cls = 'anchor-hi') {
  useEffect(() => {
    if (!anchor) return; const els = [...document.querySelectorAll(`[data-anchor~="${anchor}"]`)];
    els.forEach(el => el.classList.add(cls)); return () => els.forEach(el => el.classList.remove(cls));
  }, [anchor, cls]);
}
const kindLabel = k => ({ math: 'The math', pin: 'Pinned', token: 'Tokens', note: 'Note', oncall: 'On call' }[k]);

function Card({ c, F, floating, collapsed, onToggle, cardRef, onHover }) {
  const ctx = ctxOf(useStore.getState());
  const [hover, setHoverRaw] = useState(false); const setHover = v => { setHoverRaw(v); onHover?.(v); }; useAnchor(hover ? c.pin?.anchor : null);
  useAnchor(floating && !collapsed ? c.pin?.anchor : null, 'anchor-soft');
  const title = subst(c.kind === 'oncall' ? c.title : (c.kind === 'math' && c.title === 'The math') ? '' : c.title, ctx);
  return (
    <div ref={cardRef} className={'ocard k-' + c.kind + (floating ? ' floating' : '') + (collapsed ? ' collapsed' : '')} data-pin={c.pin?.anchor || undefined}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)} tabIndex={c.pin ? 0 : undefined}>
      {floating && <button className="oc-min" onClick={onToggle} aria-expanded={!collapsed} aria-label={(collapsed ? 'Expand' : 'Minimise') + ' card'}>{collapsed ? '+' : '–'}</button>}
      {floating && collapsed
        ? <div className="oc-pill"><span className="oc-kind">{kindLabel(c.kind)}</span><b className="oc-title" dangerouslySetInnerHTML={{ __html: title || 'The math' }} /></div>
        : <>
          {c.kind === 'oncall'
            ? <div className="oc-call"><i>{c.initials}</i><div><span>On call</span><b>{c.title}</b><em>{c.role}</em></div></div>
            : <><span className="oc-kind">{kindLabel(c.kind)}</span>{title && <b className="oc-title" dangerouslySetInnerHTML={{ __html: title }} />}</>}
          {c.tex && <div className="oc-tex" dangerouslySetInnerHTML={{ __html: tex(c.tex) }} />}
          {c.svg && <div className="oc-fig" dangerouslySetInnerHTML={{ __html: typeof c.svg === 'function' ? c.svg(ctx) : c.svg }} />}
          {c.text && <p>{subst(c.text, ctx)}</p>}
          {c.readout && <div className="oc-read">{c.readout.map((l, i) => <div key={i}>{fill(l, F)}</div>)}</div>}
          {c.src && <small className="oc-src">{c.src}</small>}
        </>}
    </div>
  );
}

function useWide() {
  const q = '(min-width: 1024px)'; const [w, setW] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const on = () => setW(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return w;
}

// Scene + beat currently showing (shared by both modes).
// For the server's arrow button: the current card set and how many there are for this step.
export function beatInfo(st) {
  const key = overlayKey(st); const o = key && BY_KEY[key]; const n = o?.beats.length || 0;
  const bi = Math.max(0, Math.min(n - 1, st.ocKey === key ? st.ocManual : 0)); return { key, n, bi, more: n > 1 && bi < n - 1 };
}
export function nextBeat() { const st = useStore.getState(); const { key, bi } = beatInfo(st); useStore.setState({ ocKey: key, ocManual: bi + 1 }); }
// How long a card set stays before the next one shows: ~6 s plus reading time, capped at 16 s.
function dwellMs(beat) {
  if (!beat) return 8000; const txt = beat.cards.map(c => [c.title, c.text, (c.readout || []).join(' ')].join(' ')).join(' ').replace(/<[^>]+>/g, '');
  const words = txt.split(/\s+/).filter(Boolean).length; return Math.min(16000, 6000 + words * 180);
}
function useBeat(paused = false) {
  const s = useStore(); const key = overlayKey(s); const o = key && BY_KEY[key];
  const manual = s.ocKey === key ? s.ocManual : 0; const [, tick] = useState(0);
  const setManual = f => useStore.setState(st => { const cur = st.ocKey === key ? st.ocManual : 0; return { ocKey: key, ocManual: typeof f === 'function' ? f(cur) : f }; });
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 500); return () => clearInterval(id); }, []); // live readouts
  const auto = o ? autoBeat(key, s) : null; const n = o?.beats.length || 0;
  const bi = Math.max(0, Math.min(n - 1, auto ?? manual)); const raw = o?.beats[bi];
  const beat = useMemo(() => raw && { ...raw, cards: raw.cards.filter(c => !HIDDEN_KINDS.includes(c.kind)) }, [raw]);
  const F = useMemo(() => (o ? fields(key, s) : {}), [key, s, s.navProg, s.viewFrame, s.viewCrop, s.scanProgress, Math.floor(Date.now() / 500)]);
  // Auto-advance through card sets (stops on the last one). Paused while hidden or hovered; arrows still work.
  const dwell = dwellMs(beat); const hold = paused || s.povFx || s.welcome || s.concept || s.mapFull;
  const timed = auto == null && n > 1 && bi < n - 1 && s.stage !== 'server'; // on the server screen the arrow button steps the cards
  useEffect(() => { if (!timed || hold) return; const t = setTimeout(() => setManual(m => Math.min(n - 1, Math.max(m, bi) + 1)), dwell); return () => clearTimeout(t); }, [timed, hold, bi, key, dwell]);
  return { s, key, o, beat, bi, n, auto, setManual, F, timed, dwell, hold };
}

function Pager({ bi, n, auto, setManual }) {
  if (n < 2) return null;
  return <nav>
    <button onClick={() => setManual(Math.max(0, bi - 1))} disabled={auto != null || bi === 0} aria-label="Previous card set">‹</button>
    <em>{bi + 1}/{n}</em>
    <button onClick={() => setManual(Math.min(n - 1, bi + 1))} disabled={auto != null || bi === n - 1} aria-label="Next card set">›</button>
  </nav>;
}

export function OverlayCards({ mode = 'sheet' }) {
  const wide = useWide();
  if (mode === 'sheet' && wide) return null;
  if (mode === 'stage' && !wide) return null;
  return mode === 'stage' ? <StageCards /> : <SheetCards />;
}

function SheetCards() {
  const { s, key, o, beat, bi, n, auto, setManual, F } = useBeat();
  if (!o || !beat) return null;
  return (
    <section className="ocards" aria-label="Up close">
      <header><div><span>Up close</span><b>{o.title}</b></div><Pager {...{ bi, n, auto, setManual }} /></header>
      <p className="oc-cap">{caption(beat.caption, s)}{auto != null && n > 1 && <i> · follows the animation</i>}</p>
      {beat.cards.map((c, i) => <Card key={key + beat.id + i} c={c} F={F} />)}
    </section>
  );
}

// ---------- stage mode: cards float over the scene ----------
const COLS = { tl: 'L', ml: 'L', bl: 'L', tr: 'R', mr: 'R', br: 'R', bc: 'C' };
const CARD_W = 272, GAP = 8, M = 12;
const visible = el => el && el.offsetParent !== null && el.getClientRects().length > 0 && el.style.visibility !== 'hidden';
const rel = (el, base) => { const r = el.getBoundingClientRect(); return { left: r.left - base.left, top: r.top - base.top, right: r.right - base.left, bottom: r.bottom - base.top, width: r.width, height: r.height }; };

function StageCards() {
  const [hover, setHover] = useState(false);
  const { s, key, o, beat, bi, n, auto, setManual, F, timed, dwell, hold } = useBeat(hover);
  useEffect(() => setHover(false), [key, bi]); // a card that disappears under the mouse never sends mouseleave
  const [hidden, setHidden] = useState(false); const [collapsed, setCollapsed] = useState({});
  const layer = useRef(null), ctl = useRef(null), svgRef = useRef(null); const cards = useRef([]); const autoFold = useRef({}); const since = useRef(0);
  const off = !o || !beat || s.mapFull || s.concept || s.build || s.povFx || s.welcome; // wait for POV transitions
  useEffect(() => { setCollapsed({}); autoFold.current = {}; since.current = performance.now(); }, [key, beat?.id]); // let panels finish sliding in before folding

  useLayoutEffect(() => {
    if (off) return; let raf;
    const layout = () => {
      const L = layer.current; if (!L) return; const B = L.getBoundingClientRect(); const W = B.width, H = B.height;
      const q = sel => [...L.parentElement.querySelectorAll(sel)].filter(visible).map(el => rel(el, B));
      // keep clear of: top bars, minimap (left), phone / grasp panel (right), profile + bottom bar (bottom)
      const bottomBar = q('.bottom > *'); // the chat bubble may sit at the top (enter/scan/upload) or the bottom
      const tops = q('.stepper, .povbadge, .server header, .buildbar').concat(bottomBar.filter(r => r.top < H * 0.3)); const top0 = Math.max(64, ...tops.map(r => r.bottom)) + 10;
      const leftObs = q('.minimap'); const rightObs = q('.phonewrap:not(.lowered), .grasppanel').filter(r => r.left > W * 0.55);
      const xL = Math.max(M, ...leftObs.map(r => r.right + M)); const xR = Math.min(W - M, ...rightObs.map(r => r.left - M)) - CARD_W;
      const xLc = Math.min(xL, W / 2 - CARD_W - M);
      const xs = { L: xLc, R: rightObs.length ? Math.max(xR, xLc + CARD_W + M) : Math.max(xR, W / 2 + M), C: W / 2 - CARD_W / 2 };
      // each column stops above whatever sits under it at the bottom (profile, intro, chat / command bar, lowered phone)
      const lows = q('.profile, .intro, .phonewrap.lowered .phone').concat(bottomBar.filter(r => r.top >= H * 0.3));
      const floor = x => Math.min(H - M, ...lows.filter(r => r.left < x + CARD_W && r.right > x).map(r => r.top - GAP));
      const bottoms = { L: floor(xs.L), R: floor(xs.R), C: floor(xs.C) };
      const keepClear = q('.phonewrap:not(.lowered) .phone, .pointer, .anchors .tag, .anchors .robotmark').concat(lows); // never cover the phone, its arrows or the room tags: such cards fold into a pill
      // group cards per slot, control pill goes first in the top-right slot
      const groups = {}; const add = (p, el) => (groups[p] = groups[p] || []).push(el);
      if (ctl.current) add('tr', ctl.current);
      // Server ("computer") screen: its panels fill the stage, so every card goes into one right-hand rail
      // that the server content makes room for (.app.ocards-rail in style.css) instead of covering it.
      const server = L.parentElement.querySelector('.server'); const app = L.closest('.app');
      app?.classList.toggle('ocards-rail', !!server && !hidden);
      cards.current.forEach((el, i) => { if (el && beat.cards[i]) add(server ? 'tr' : beat.cards[i].place || 'tr', el); });
      if (server) { const f = server.querySelector('footer'); if (f) bottoms.R = rel(f, B).top - GAP; xs.R = W - M - CARD_W; }
      const hOf = arr => arr.reduce((a, el) => a + el.offsetHeight + GAP, 0) - GAP;
      const put = (el, x, y) => { // first placement jumps into place; later moves glide
        if (!el.dataset.placed) { el.style.transition = 'none'; el.dataset.placed = '1'; } else if (el.style.transition) el.style.transition = '';
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; el.style.width = CARD_W + 'px'; el.style.visibility = 'visible'; };
      for (const col of ['L', 'R', 'C']) {
        const x = xs[col]; // a column squeezed under the minimap starts below it
        const top = Math.max(top0, ...leftObs.filter(r => r.left < x + CARD_W && r.right > x).map(r => r.bottom + GAP)); let yEnd = top;
        const t = groups[col === 'L' ? 'tl' : col === 'R' ? 'tr' : '_'] || [];
        const m = groups[col === 'L' ? 'ml' : col === 'R' ? 'mr' : '_'] || [];
        const b = groups[col === 'L' ? 'bl' : col === 'R' ? 'br' : 'bc'] || [];
        // if the column is too short for its cards, cap each card's height (cards scroll inside)
        const all = [...t, ...m, ...b].filter(el => el !== ctl.current); const room = bottoms[col] - top - (t.includes(ctl.current) ? ctl.current.offsetHeight + GAP : 0) - GAP * all.length;
        all.forEach(el => { el.style.maxHeight = ''; }); const need = all.reduce((a, el) => a + el.offsetHeight, 0);
        if (need > room && all.length) { const cap = Math.max(96, Math.floor(room / all.length)); all.forEach(el => { el.style.maxHeight = cap + 'px'; }); }
        let y = top; t.forEach(el => { put(el, x, y); y += el.offsetHeight + GAP; }); yEnd = y;
        if (m.length) { y = Math.max(yEnd, Math.min(H / 2 - hOf(m) / 2, bottoms[col] - hOf(m) - (b.length ? hOf(b) + GAP : 0))); m.forEach(el => { put(el, x, y); y += el.offsetHeight + GAP; }); yEnd = y; }
        y = Math.max(yEnd, bottoms[col] - hOf(b)); b.forEach(el => { put(el, x, y); y += el.offsetHeight + GAP; });
      }
      // fold cards that landed on the phone (sticky until the user opens them again)
      const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      if (performance.now() - since.current > 700) cards.current.forEach((el, i) => { if (!el || autoFold.current[i] || el.classList.contains('collapsed')) return; const k = rel(el, B);
        if (keepClear.some(r => hit(k, r))) { autoFold.current[i] = true; setCollapsed(c => (c[i] === undefined ? { ...c, [i]: true } : c)); } });
      // leader lines from pin cards to their element
      const svg = svgRef.current; let d = '', dots = '';
      cards.current.forEach((el, i) => {
        const c = beat.cards[i]; if (!el || !c?.pin || el.classList.contains('collapsed')) return;
        const a = [...L.parentElement.querySelectorAll(`[data-anchor~="${c.pin.anchor}"]`)].find(visible); if (!a) return;
        const r = rel(a, B), k = rel(el, B);
        const cy = Math.min(k.bottom - 14, Math.max(k.top + 14, (r.top + r.bottom) / 2));
        const toRight = r.left > k.right ? true : r.right < k.left ? false : (r.left + r.right) / 2 > (k.left + k.right) / 2;
        const sx = toRight ? k.right : k.left;
        const tx = Math.min(r.right, Math.max(r.left, sx)), ty = Math.min(r.bottom, Math.max(r.top, cy));
        if (Math.hypot(tx - sx, ty - cy) < 6) return; // card already touches it
        const mx = (sx + tx) / 2; d += `M${sx} ${cy}C${mx} ${cy} ${mx} ${ty} ${tx} ${ty}`; dots += `<circle cx="${tx}" cy="${ty}" r="4.5"/><circle cx="${sx}" cy="${cy}" r="2.5"/>`;
      });
      if (svg) svg.innerHTML = d ? `<path d="${d}"/>${dots}` : '';
      raf = requestAnimationFrame(layout);
    };
    layout(); return () => { cancelAnimationFrame(raf); layer.current?.closest('.app')?.classList.remove('ocards-rail'); };
  }, [off, key, beat, hidden, collapsed]);

  if (off) { if (typeof document !== 'undefined') document.querySelector('.app.ocards-rail')?.classList.remove('ocards-rail'); return null; }
  const toggle = i => { autoFold.current[i] = true; setCollapsed(c => ({ ...c, [i]: !c[i] })); };
  return (
    <div className="olayer" ref={layer} aria-label="Up close">
      <svg className="oleads" ref={svgRef} aria-hidden="true" />
      <div className="octl" ref={ctl} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <div className="octl-top"><div><span>Up close</span><b>{o.title}</b></div><Pager {...{ bi, n, auto, setManual }} />
          <button className="octl-hide" onClick={() => setHidden(!hidden)} aria-pressed={hidden}>{hidden ? 'Show cards' : 'Hide'}</button></div>
        {timed && <i key={key + bi} className={'oc-timer' + (hold || hover ? ' paused' : '')} style={{ animationDuration: dwell + 'ms' }} title="Next card set in a moment (hover to pause)" />}
        {!hidden && <p className="oc-cap">{caption(beat.caption, s)}{auto != null && n > 1 && <i> · follows the animation</i>}</p>}
      </div>
      {!hidden && beat.cards.map((c, i) => <Card key={key + beat.id + i} c={c} F={F} floating collapsed={!!collapsed[i]} onToggle={() => toggle(i)} cardRef={el => (cards.current[i] = el)} onHover={setHover} />)}
    </div>
  );
}
