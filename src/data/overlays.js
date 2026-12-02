// OK-Robot overlay cards, keyed to ok-robot-vis scenes (content by Arya).
// v2 design rules:
//   * ONE beat per scene: every card for a scene is on screen together, no pager, no auto-switching.
//   * Each card's title is one plain line saying what is happening in the scene right now.
//   * The math is drawn as a picture. Hovering (or tapping) the picture reveals the formula behind it.
//   * Card text is optional and short; readouts use {field} placeholders filled by fields() in OverlayCards.jsx.
// Keys: stage ('enter','scan','upload','command','result'), server step ('detect','segment','embed','voxel','obstacle'),
// nav phase ('nav.retrieve','nav.stand','nav.astar','nav.drive','nav.grasp','nav.drop'). 'overview' is not shown.
// Anchors used (all exist in UI.jsx / anchors.js): clutter phone-depth phone-caption box label swaps mask crop voxel
// confidence margin chip minimap pinA pinC stand object resultcard robot.
// src: OK-Robot = Liu et al. 2024 (arXiv 2401.12202v2), or the model's own paper.

const C = { sky: '#7cc4ff', A: '#f28c28', B: '#3b82f6', Cc: '#9b5de5', ink: '#e8edf2', dim: '#9aa7b4', faint: '#66737f', ok: '#7ed957', bad: '#ff6b6b', sam: '#4fd1c5', owl: '#f2b544', clip: '#9aa6ff', grasp: '#ff7b5c' };
const STYLE = `<style>.okv-f .okv-m{opacity:0;transition:opacity .18s}.okv-f:hover .okv-m,.okv-f:focus .okv-m{opacity:1}.okv-f:hover .okv-h,.okv-f:focus .okv-h{opacity:0}</style>`;
const t = (x, y, s, c = C.dim, sz = 10, a = 'start', mono = false, w = 400) => `<text x="${x}" y="${y}" fill="${c}" font-size="${sz}" font-weight="${w}" text-anchor="${a}" font-family="${mono ? 'IBM Plex Mono,ui-monospace,monospace' : 'Instrument Sans,system-ui,sans-serif'}">${s}</text>`;
const ar = (x1, y1, x2, y2, c = '#8b98a5') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="1.3" marker-end="url(#okv-a)"/>`;
const bx = (x, y, w, h, s, c, sub) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" fill-opacity=".16" stroke="${c}"/>${t(x + w / 2, y + h / 2 + (sub ? -1 : 3.5), s, C.ink, 9.5, 'middle')}${sub ? t(x + w / 2, y + h / 2 + 10, sub, C.dim, 8, 'middle') : ''}`;
const toks = (x, y, arr, c, w = 44) => arr.map((s, i) => { const sp = /^(&lt;|\[)/.test(s); return `<rect x="${x + i * (w + 3)}" y="${y}" width="${w}" height="18" rx="3" fill="${sp ? '#2a333d' : c}" fill-opacity="${sp ? 1 : .22}" stroke="${sp ? '#56616d' : c}"/>${t(x + i * (w + 3) + w / 2, y + 12.5, s, C.ink, 8.5, 'middle', true)}`; }).join('');
// A figure: the picture is the explanation; `math` lines appear over it on hover/tap.
const fig = (w, h, body, math = []) => `<svg class="okv-f" tabindex="0" viewBox="0 0 ${w} ${h + 14}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;outline:none"><defs><marker id="okv-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8b98a5"/></marker></defs>${STYLE}${body}` +
  (math.length ? t(w - 2, h + 11, 'hover for the math', C.faint, 8, 'end').replace('<text', '<text class="okv-h"') +
  `<g class="okv-m"><rect x="0" y="0" width="${w}" height="${h + 14}" rx="6" fill="#0b1116" fill-opacity=".94"/>${math.map((l, i) => t(w / 2, (h + 14) / 2 - (math.length - 1) * 8 + i * 16 + 4, l, i === 0 ? C.ink : C.dim, i === 0 ? 11 : 9.5, 'middle', true)).join('')}</g>` : '') + `</svg>`;
const bars = (rows, max, x0 = 96, w = 120) => rows.map(([lab, v, c], i) => t(4, 14 + i * 18, lab, C.dim, 9) + `<rect x="${x0}" y="${5 + i * 18}" width="${w}" height="11" rx="2" fill="#1d2731"/><rect x="${x0}" y="${5 + i * 18}" width="${(v / max * w).toFixed(1)}" height="11" rx="2" fill="${c}"/>` + t(x0 + w + 6, 14 + i * 18, v + '%', C.ink, 9, 'start', true)).join('');

const FIG = {
  clutter: fig(240, 76, t(4, 10, 'errors before → after tidying', C.faint, 8.5) + bars([['navigation', 15, '#56616d'], ['   tidied', 4, C.ok], ['grasping', 25, '#56616d'], ['   tidied', 13, C.ok]], 25, 70, 130).replace(/y="(\d+(\.\d+)?)"/g, (m, y) => `y="${(+y + 6).toFixed(1)}"`)),
  frame: fig(240, 70, bx(2, 6, 54, 26, 'colour', '#5b8bb0', 'camera') + bx(62, 6, 54, 26, 'depth', '#f98c1f', 'LiDAR') + bx(122, 6, 54, 26, 'pose', C.sky, 'ARKit') + bx(182, 6, 56, 26, 'lens K', C.dim, 'intrinsics') +
    `<path d="M14 64C60 40 120 40 170 52" fill="none" stroke="${C.sky}" stroke-dasharray="3 3" marker-end="url(#okv-a)"/><circle cx="14" cy="64" r="3" fill="${C.sky}"/>` + t(180, 58, 'phone path', C.faint, 8.5),
    ['frame k = (I_k, D_k, K, T_k)', 'T_k = [R t; 0 1] ∈ SE(3): phone → room']),
  patches: fig(240, 80, [...Array(16)].map((_, i) => `<rect x="${4 + (i % 4) * 13}" y="${6 + Math.floor(i / 4) * 13}" width="12" height="12" fill="#3a5a70" fill-opacity="${i === 6 ? 1 : .45}" stroke="${i === 6 ? C.owl : 'none'}"/>`).join('') +
    ar(58, 32, 74, 32) + bx(76, 18, 44, 28, 'ViT', C.owl) + ar(120, 32, 134, 32) + `<rect x="136" y="26" width="14" height="12" fill="${C.owl}" fill-opacity=".45" stroke="${C.owl}"/>` +
    ar(150, 29, 168, 14) + ar(150, 36, 168, 52) + t(172, 17, 'a box', C.ink, 9.5) + t(172, 55, 'a meaning', C.ink, 9.5) + t(172, 67, 'vector ẑ', C.faint, 8.5, 'start', true) + t(4, 74, 'one patch → one guess', C.faint, 8.5),
    ['score = σ( s · (ẑ · q) + b )', 'ẑ: patch vector, q: word vector']),
  words: fig(240, 64, toks(2, 4, ['&lt;sot&gt;', 'coffee', 'kettle', '&lt;eot&gt;'], C.clip, 40) + ar(170, 13, 190, 13) + t(194, 17, 'q', C.clip, 12, 'start', true, 600) +
    t(2, 40, '200 fixed words (ScanNet200), checked', C.dim, 9) + t(2, 53, 'on every frame before any command', C.dim, 9),
    ['q = normalize( W · h_eot )', 'byte-pair tokens, 77 slots']),
  swaps: fig(240, 64, `<path d="M20 56L120 10" stroke="${C.clip}" stroke-width="2" marker-end="url(#okv-a)"/><path d="M20 56L126 18" stroke="${C.owl}" stroke-width="2" marker-end="url(#okv-a)"/><path d="M20 56L118 56" stroke="#56616d" stroke-width="1.5" marker-end="url(#okv-a)"/>` +
    t(124, 10, 'cup', C.clip, 9.5) + t(130, 22, 'mug', C.owl, 9.5) + t(122, 59, 'sofa', C.faint, 9.5) + t(170, 32, 'nearly the', C.dim, 9) + t(170, 44, 'same direction', C.dim, 9),
    ['cos(cup, mug) ≈ 1 → scores tie']),
  sam: fig(240, 66, `<rect x="4" y="6" width="70" height="50" rx="3" fill="#26303a"/><rect x="16" y="16" width="46" height="32" fill="none" stroke="${C.owl}" stroke-width="1.5" stroke-dasharray="3 2"/><ellipse cx="39" cy="34" rx="18" ry="9" fill="#8b98a5" fill-opacity=".5"/>` + ar(78, 31, 98, 31) +
    bx(100, 17, 56, 28, 'SAM', C.sam, 'box → mask') + ar(156, 31, 172, 31) + `<rect x="174" y="6" width="62" height="50" rx="3" fill="#26303a"/><ellipse cx="205" cy="34" rx="18" ry="9" fill="${C.sam}" fill-opacity=".7" stroke="${C.sam}"/>` + t(39, 66, 'box: has floor in it', C.faint, 8.5, 'middle') + t(205, 66, 'mask: object only', C.faint, 8.5, 'middle'),
    ['mask = σ( upsampled features · w )', 'w from the box prompt']),
  sphere: fig(240, 70, `<circle cx="44" cy="36" r="31" fill="none" stroke="#3a4652"/><path d="M44 36L75 36" stroke="${C.clip}" stroke-width="2" marker-end="url(#okv-a)"/><path d="M44 36L68 16" stroke="${C.ok}" stroke-width="2" marker-end="url(#okv-a)"/><path d="M44 36L24 60" stroke="#6c7a88" stroke-width="1.5"/>` +
    t(78, 40, 'word', C.clip, 9) + t(70, 13, 'this crop', C.ok, 9) + t(4, 68, 'other objects', C.faint, 8.5) + t(108, 28, 'photos and words share', C.dim, 9) + t(108, 41, 'one space: matching ones', C.dim, 9) + t(108, 54, 'point the same way', C.dim, 9),
    ['match = e · q = cos θ', 'CLIP: trained so photo i ↔ caption i score highest']),
  voxel: fig(240, 76, `<circle cx="8" cy="40" r="3" fill="${C.ink}"/><path d="M8 40L70 12" stroke="${C.owl}" stroke-width="1.2"/><path d="M30 18V62" stroke="${C.sky}" stroke-width="1.5"/><circle cx="30" cy="30" r="2.5" fill="${C.owl}"/><circle cx="64" cy="15" r="3.5" fill="${C.ok}"/>` + t(4, 74, 'pixel + depth → point', C.faint, 8.5) +
    ar(86, 36, 102, 36) + [...Array(20)].map((_, i) => `<rect x="${106 + (i % 5) * 13}" y="${10 + Math.floor(i / 5) * 13}" width="12" height="12" fill="${i === 7 ? C.clip : '#17202a'}" fill-opacity="${i === 7 ? .4 : 1}"/>`).join('') +
    [[136, 25], [139, 29], [143, 26], [146, 31], [126, 44], [160, 18]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${i < 4 ? C.clip : '#6c7a88'}"/>`).join('') + t(140, 74, '5 cm cubes', C.faint, 8.5, 'middle') + t(178, 30, 'one vector', C.ink, 9) + t(178, 42, 'per cube', C.ink, 9),
    ['X = D(u,v) · K⁻¹ [u v 1]', 'cube vector = Σ c·e / Σ c']),
  confidence: fig(240, 60, t(4, 12, 'sure "bowl"', C.dim, 9) + `<rect x="80" y="4" width="90" height="10" rx="2" fill="${C.clip}"/>` + t(4, 30, 'shaky "table"', C.dim, 9) + `<rect x="80" y="22" width="26" height="10" rx="2" fill="#6c7a88"/>` + ar(176, 18, 196, 18) + t(200, 22, 'bowl', C.clip, 10, 'start', false, 600) + t(4, 52, 'bigger confidence c = louder vote in the average', C.faint, 8.5),
    ['e_cube = Σ cᵢ eᵢ / Σ cᵢ']),
  column: fig(240, 70, `<path d="M6 52H130" stroke="${C.dim}"/><path d="M6 8H130" stroke="${C.dim}" stroke-dasharray="3 2"/>` + t(134, 55, 'floor', C.dim, 8.5) + t(134, 11, 'ceiling', C.dim, 8.5) + `<rect x="44" y="24" width="34" height="28" fill="${C.clip}" fill-opacity=".5"/>` +
    [...Array(6)].map((_, i) => `<rect x="${8 + i * 20}" y="58" width="18" height="9" fill="${i === 2 || i === 3 ? '#6c7a88' : '#1f3a26'}"/>`).join('') + `<rect x="186" y="24" width="20" height="20" fill="#6c7a88"/><rect x="176" y="14" width="40" height="40" fill="none" stroke="#a87a3a" stroke-dasharray="3 2"/>` + t(196, 66, '+20 cm pad', '#c69a5a', 8.5, 'middle'),
    ['wall if any cube has floor < z < ceiling', 'then grow every wall by 20 cm']),
  split: fig(240, 72, t(2, 12, 'Move', C.faint, 9.5) + `<rect x="30" y="2" width="56" height="15" rx="3" fill="${C.A}" fill-opacity=".25" stroke="${C.A}"/>` + t(58, 13, 'object A', C.ink, 9, 'middle') + t(90, 12, 'from', C.faint, 9.5) + `<rect x="114" y="2" width="50" height="15" rx="3" fill="${C.B}" fill-opacity=".25" stroke="${C.B}"/>` + t(139, 13, 'place B', C.ink, 9, 'middle') + t(168, 12, 'to', C.faint, 9.5) + `<rect x="182" y="2" width="56" height="15" rx="3" fill="${C.Cc}" fill-opacity=".25" stroke="${C.Cc}"/>` + t(210, 13, 'goal C', C.ink, 9, 'middle') +
    ar(58, 20, 58, 36) + ar(139, 20, 139, 36) + ar(210, 20, 210, 36) + bx(20, 38, 200, 18, 'same CLIP word encoder', C.clip) + t(58, 70, 't_A', C.A, 10, 'middle', true) + t(139, 70, 't_B', C.B, 10, 'middle', true) + t(210, 70, 't_C', C.Cc, 10, 'middle', true),
    ['Pick up A (from B) and drop it on/in C', 'each phrase → its own vector']),
  score: fig(240, 70, [...Array(6)].map((_, i) => `<rect x="4" y="${4 + i * 10}" width="54" height="8" fill="${C.clip}" fill-opacity="${.15 + (i * 37 % 60) / 100}"/>`).join('') + t(31, 70, 'memory cubes', C.faint, 8.5, 'middle') + t(64, 36, '·', C.ink, 14) + `<rect x="74" y="4" width="8" height="58" fill="${C.A}" fill-opacity=".5"/>` + t(78, 70, 't_A', C.A, 8.5, 'middle', true) + t(88, 36, '=', C.ink, 12) +
    [.25, .4, .2, .95, .3, .35].map((v, i) => `<rect x="102" y="${4 + i * 10}" width="${(v * 80).toFixed(0)}" height="8" rx="1" fill="${i === 3 ? C.ok : '#56616d'}"/>`).join('') + t(190, 37, '← go here', C.ok, 9),
    ['scores = E · t_A', 'target = argmax score']),
  near: fig(240, 62, [...Array(16)].map((_, i) => `<circle cx="${132 + (i * 37) % 86}" cy="${10 + (i * 23) % 40}" r="2.4" fill="${C.B}"/>`).join('') + [[24, 14], [34, 24], [28, 34], [146, 18], [156, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.A}"/>`).join('') + `<circle cx="146" cy="18" r="7" fill="none" stroke="${C.ink}" stroke-width="1.5"/>` +
    t(30, 50, 'far from B', C.faint, 8.5, 'middle') + t(4, 60, 'orange: best A matches · blue: B matches', C.faint, 8.5),
    ['keep the A match closest to any B match', 'top 10 for A × top 50 for B']),
  stand: (() => { const X = d => 12 + d * 2.6, Y = s => 62 - s * 0.17; let p = ''; for (let d = 0; d <= 80; d++) { const s = d + 8 * (40 - Math.min(d, 40)); p += (d ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(s).toFixed(1); }
    return fig(240, 72, `<path d="M12 62H226M12 62V4" stroke="#56616d"/><path d="${p}" stroke="${C.ok}" stroke-width="2" fill="none"/><circle cx="${X(40)}" cy="${Y(40)}" r="4" fill="none" stroke="${C.ink}" stroke-width="1.5"/>` +
      t(X(40), 72, '40', C.ink, 8.5, 'middle', true) + t(226, 72, 'distance from object', C.faint, 8, 'end') + t(16, 12, 'too close: no room for the arm', C.dim, 8.5) + t(X(40) + 6, Y(40) - 6, 'best', C.ink, 9),
      ['s = d + 8·(40 − min(d, 40)) + 8·s₃', 's₃ = 1/(gap to furniture) if ≤ 30']); })(),
  astar: fig(240, 70, [...Array(60)].map((_, i) => { const x = i % 12, y = Math.floor(i / 12); const wall = (x === 6 && y < 3) || (x === 3 && y > 2); const done = Math.abs(x - 1) + Math.abs(y - 2) < 4 && !wall; return `<rect x="${4 + x * 11}" y="${4 + y * 11}" width="10" height="10" fill="${wall ? '#6c7a88' : done ? '#24402c' : '#17202a'}"/>`; }).join('') +
    `<path d="M20 31L42 31L64 42L86 42L108 31L120 20" stroke="${C.ok}" stroke-width="2.5" fill="none"/>` + t(142, 22, 'tries the cheapest', C.dim, 9) + t(142, 34, 'cell first; cells near', C.dim, 9) + t(142, 46, 'furniture cost extra', C.dim, 9),
    ['f = g + h', 'g = distance + λ·s₃ near furniture']),
  face: fig(240, 50, `<circle cx="40" cy="26" r="9" fill="#e9ecef"/><path d="M40 26L96 26" stroke="${C.ok}" stroke-width="2" marker-end="url(#okv-a)"/><circle cx="110" cy="26" r="6" fill="${C.A}"/>` + t(40, 46, 'stand-point', C.faint, 8.5, 'middle') + t(110, 46, 'target', C.faint, 8.5, 'middle') + t(134, 24, 'turn to face it,', C.dim, 9) + t(134, 36, 'arm toward the target', C.dim, 9),
    ['heading = atan2(y_o − y*, x_o − x*)']),
  chain: fig(240, 40, ['drive', 'grasp', 'drive', 'drop'].map((s, i) => bx(2 + i * 60, 4, 50, 22, s, [C.ok, C.grasp, C.ok, C.Cc][i])).join('') + [0, 1, 2].map(i => ar(52 + i * 60, 15, 62 + i * 60, 15)).join('') + t(120, 38, 'fixed order · nothing checks the step before', C.faint, 8.5, 'middle')),
  graspfilter: fig(240, 70, `<rect x="4" y="4" width="120" height="58" rx="3" fill="#26303a"/><ellipse cx="64" cy="36" rx="30" ry="12" fill="#ff74b0" fill-opacity=".35" stroke="#ff74b0"/>` +
    [[52, 34, 1], [70, 40, 1], [80, 32, 1], [16, 14, 0], [110, 54, 0], [30, 54, 0], [106, 12, 0]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="4" fill="${k ? C.ok : C.bad}"/>`).join('') +
    t(132, 18, 'AnyGrasp: grasps', C.dim, 9) + t(132, 30, 'on everything', C.dim, 9) + t(132, 46, 'LangSAM mask of', C.dim, 9) + t(132, 58, 'the named object', '#ff74b0', 9),
    ['keep g if it lands on the mask', 'best = argmax ( S − θ⁴/10 ), θ = tilt', 'then approach in shrinking steps']),
  graspbest: (() => { let p = ''; for (let a = 0; a <= 90; a += 3) { const r = a * Math.PI / 180; p += (a ? 'L' : 'M') + (8 + a * 1.1).toFixed(1) + ' ' + (44 - (r ** 4 / 10) * 60).toFixed(1); }
    return fig(240, 72, `<path d="M8 44H108" stroke="#56616d"/><path d="${p}" stroke="${C.owl}" stroke-width="2" fill="none"/>` + t(8, 8, 'penalty vs tilt', C.owl, 8.5) + t(8, 56, 'flat', C.faint, 8, 'start') + t(108, 56, 'top-down', C.faint, 8, 'end') +
      `<path d="M126 30H226" stroke="#3a4652" stroke-dasharray="3 3"/>` + [[128, ''], [196, ''], [210, ''], [224, '']].map(([x], i) => `<circle cx="${x}" cy="30" r="${i === 3 ? 5 : 3.5}" fill="${i === 3 ? C.grasp : '#0b1116'}" stroke="${C.grasp}" stroke-width="1.5"/>`).join('') + t(176, 54, 'then slow, shrinking steps in', C.faint, 8.5, 'middle'),
      ['best = argmax ( S − θ⁴/10 )', 'steps: p−0.2a, p−0.08a, p−0.04a, p']); })(),
  drop: fig(240, 72, `<rect x="4" y="4" width="96" height="58" rx="3" fill="#121a22" stroke="#26303a"/><rect x="4" y="27" width="48" height="12" fill="${C.Cc}" fill-opacity=".28"/><path d="M52 4V62M4 33H100" stroke="${C.Cc}" stroke-dasharray="3 2"/>` + t(52, 72, 'middle of target (medians)', C.faint, 8, 'middle') +
    `<path d="M122 62H234M140 62V28M216 62V26M140 62H216" stroke="${C.Cc}" stroke-width="2" fill="none"/><path d="M132 28H152M166 8H184" stroke="${C.ink}"/><path d="M146 28V10" stroke="${C.dim}" stroke-dasharray="2 2" marker-end="url(#okv-a)"/>` + t(150, 20, '+20 cm', C.dim, 8, 'start', true) + t(188, 11, 'let go', C.ink, 8.5),
    ['x_m, y_m = medians of target points', 'z = 0.2 + highest near-half point, |y − y_m| < 0.1']),
  fails: fig(240, 58, bars([['wrong object', 9.3, C.clip], ['hard grasp', 8.0, C.grasp], ['hardware', 7.5, '#8b98a5']], 10, 84, 110)),
};

export const OVERLAYS = [
 { key: 'overview', title: 'The house', beats: [{ id: 'all', caption: 'Opening (not shown in the app).', cards: [
   { kind: 'note', place: 'tr', title: 'Move an object you name, in a home the robot has never seen', text: 'No training on the home: only off-the-shelf models.', src: 'OK-Robot Sec. II' } ] }] },

 { key: 'enter', title: 'Meet the character', beats: [{ id: 'all', caption: 'Meet the person and their room.', cards: [
   { kind: 'pin', place: 'ml', title: 'Messier rooms make the robot fail more', pin: { anchor: 'clutter' }, svg: FIG.clutter, text: 'Success rose from 58.5% to 82.4% after tidying.', src: 'OK-Robot Sec. III-A/C' } ] }] },

 { key: 'scan', title: 'Recording the room', beats: [{ id: 'all', caption: 'One phone video is all the robot will ever know about this room.', cards: [
   { kind: 'pin', place: 'mr', title: 'Every frame stores colour, depth and where the phone was', pin: { anchor: 'phone-depth' }, svg: FIG.frame, readout: ['frame {k} of {n} · depth {dmin}–{dmax} m'], src: 'OK-Robot Sec. II-A' },
   { kind: 'note', place: 'bl', title: 'Film the floor too: unseen floor later counts as a wall', src: 'OK-Robot Sec. II-A' } ] }] },

 { key: 'upload', title: 'Upload', beats: [{ id: 'all', caption: 'The video goes to a GPU computer.', cards: [
   { kind: 'note', place: 'tl', title: 'A GPU computer turns the video into a 3D memory in under 5 minutes', text: 'From a new home to the first finished task: under 10 minutes.', src: 'OK-Robot Sec. II-D' } ] }] },

 { key: 'detect', title: 'OWL-ViT', beats: [{ id: 'all', caption: 'Finding objects in every frame.', cards: [
   { kind: 'pin', place: 'tr', title: 'Every patch of the image guesses a box and what it might be', pin: { anchor: 'box' }, svg: FIG.patches, readout: ['{label} · score {score}'], src: 'OWL-ViT (Minderer et al. 2022)' },
   { kind: 'token', place: 'tr', title: 'It only looks for words on a fixed list', pin: { anchor: 'label' }, svg: FIG.words, src: 'OK-Robot App. B; CLIP' },
   { kind: 'pin', place: 'tr', title: 'Look-alike words score alike, so labels can swap', pin: { anchor: 'swaps' }, svg: FIG.swaps, readout: ['cup vs mug similarity {cos}'] } ] }] },

 { key: 'segment', title: 'SAM', beats: [{ id: 'all', caption: 'Cutting each object out exactly.', cards: [
   { kind: 'pin', place: 'tr', title: 'Each box becomes an exact outline, so the floor is left out', pin: { anchor: 'mask' }, svg: FIG.sam, readout: ['mask {mask_px} px of a {box_px} px box'], src: 'SAM (Kirillov et al. 2023)' } ] }] },

 { key: 'embed', title: 'CLIP', beats: [{ id: 'all', caption: 'Turning each object into a vector.', cards: [
   { kind: 'pin', place: 'tr', title: 'Each object becomes a direction that words can be matched against', pin: { anchor: 'crop' }, svg: FIG.sphere, readout: ['closest word: "{label}" · {sim}'], src: 'CLIP (Radford et al. 2021)' } ] }] },

 { key: 'voxel', title: 'VoxelMap', beats: [{ id: 'all', caption: 'Building the 3D memory.', cards: [
   { kind: 'pin', place: 'tr', title: 'Object pixels rise into 3D and pool into 5 cm cubes', pin: { anchor: 'voxel' }, svg: FIG.voxel, readout: ['cube ({i}, {j}, {k}) · {n} points · reads "{label}"'], src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'tr', title: 'Confident sightings outvote shaky ones', pin: { anchor: 'confidence' }, svg: FIG.confidence, readout: ['total confidence {w}'] },
   { kind: 'note', place: 'tr', title: 'Built once: if things move later, the memory is out of date', src: 'OK-Robot Sec. V' } ] }] },

 { key: 'obstacle', title: 'Obstacle map', beats: [{ id: 'all', caption: 'Flattening the memory into a floor plan.', cards: [
   { kind: 'pin', place: 'tr', title: 'Anything between floor and ceiling becomes a wall, padded by 20 cm', pin: { anchor: 'margin' }, svg: FIG.column, src: 'OK-Robot Sec. II-A' },
   { kind: 'note', place: 'tr', title: 'Places the scan never saw are treated as walls too', src: 'OK-Robot Sec. II-A' } ] }] },

 { key: 'command', title: 'The command', beats: [{ id: 'all', caption: 'From words to a place in the room.', cards: [
   { kind: 'token', place: 'tr', title: 'The command splits into what, from where, and to where', pin: { anchor: 'chip' }, svg: FIG.split, src: 'OK-Robot Sec. II' },
   { kind: 'pin', place: 'tl', title: 'Every cube in memory is scored against the words; the best is the target', pin: { anchor: 'minimap' }, svg: FIG.score, src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'tl', title: '"From B" picks the match closest to B', pin: { anchor: 'pinB' }, svg: FIG.near, src: 'OK-Robot Sec. II-A' } ] }] },

 { key: 'nav.retrieve', title: 'Look up', beats: [{ id: 'all', caption: 'Finding the target in memory.', cards: [
   { kind: 'pin', place: 'mr', title: 'The robot looks up the best-matching cube to drive to', pin: { anchor: 'pinA' }, text: 'Only a destination: grasping uses a fresh look.', readout: ['match {score}'], src: 'OK-Robot Sec. II-A' } ] }] },

 { key: 'nav.stand', title: 'Where to stand', beats: [{ id: 'all', caption: 'Choosing a spot next to the target.', cards: [
   { kind: 'pin', place: 'mr', title: 'It parks about 40 cm away: close enough to reach, clear of furniture', pin: { anchor: 'stand' }, svg: FIG.stand, readout: ['{d} cm from target · {dobs} cm from furniture'], src: 'OK-Robot Sec. II-A (units read as cm)' } ] }] },

 { key: 'nav.astar', title: 'Path', beats: [{ id: 'all', caption: 'Planning the route.', cards: [
   { kind: 'pin', place: 'mr', title: 'A* finds the shortest route, paying extra to pass close to furniture', pin: { anchor: 'minimap' }, svg: FIG.astar, readout: ['{len} m · {expanded} cells tried'], src: 'OK-Robot Sec. II-A; A* (Hart et al. 1968)' } ] }] },

 { key: 'nav.drive', title: 'Drive', beats: [{ id: 'all', caption: 'Driving and turning.', cards: [
   { kind: 'pin', place: 'mr', title: 'It drives the route, then turns to face the target', pin: { anchor: 'robot' }, svg: FIG.face, src: 'OK-Robot Sec. II-A' },
   { kind: 'note', place: 'bl', title: 'No step checks whether the last one worked', svg: FIG.chain, src: 'OK-Robot Sec. II-D' } ] }] },

 { key: 'nav.grasp', title: 'Grasp', beats: [{ id: 'all', caption: 'Picking it up.', cards: [
   { kind: 'pin', place: 'tl', title: 'Grasps are proposed everywhere; the flattest good one on the named object wins', pin: { anchor: 'object' }, svg: FIG.graspfilter, readout: ['score {S} · tilt {theta}° → {final}'], src: 'OK-Robot Sec. II-B; AnyGrasp; LangSAM' } ] }] },

 { key: 'nav.drop', title: 'Drop', beats: [{ id: 'all', caption: 'Letting go.', cards: [
   { kind: 'pin', place: 'mr', title: 'It finds the middle of the target and lets go 20 cm above its near edge', pin: { anchor: 'pinC' }, svg: FIG.drop, readout: ['drop at z = {zmax} m'], src: 'OK-Robot Sec. II-C' } ] }] },

 { key: 'result', title: 'Result', beats: [{ id: 'all', caption: 'How it went.', cards: [
   { kind: 'pin', place: 'mr', title: 'Why real runs fail', pin: { anchor: 'resultcard' }, svg: FIG.fails, src: 'OK-Robot Sec. III-D' },
   { kind: 'note', place: 'tl', title: 'Rearrange the room, then ask again: the memory still points to the old spots', src: 'OK-Robot Sec. V' } ] }] },
];

// Storyboard-only: where each anchor sits in the captured frame (% of width, % of height). The app ignores this.
export const FRAME_PINS = {
  meet: { clutter: [6, 95] },
  scan: { 'phone-depth': [88, 70] },
  detect: { box: [54, 67], label: [54, 36], swaps: [61, 82] },
  segment: { mask: [72, 58] },
  embed: { crop: [4, 14] },
  voxel: { voxel: [55, 43], confidence: [20, 88] },
  obstacle: { margin: [47, 30] },
  command: { chip: [36, 70], minimap: [8, 17], pinB: [8, 17] },
  retrieve: { pinA: [55, 20] },
  stand: { stand: [50, 50] },
  astar: { minimap: [9, 17] },
  drive: { robot: [50, 60], pinC: [18, 36] },
  grasp: { object: [78, 93] },
  result: { resultcard: [44, 88] },
};
// Storyboard-only: which captured frame each scene uses.
export const FRAMES = { overview: 'house', enter: 'meet', scan: 'scan', upload: 'upload', detect: 'detect', segment: 'segment', embed: 'embed', voxel: 'voxel', obstacle: 'obstacle', command: 'command', 'nav.retrieve': 'retrieve', 'nav.stand': 'stand', 'nav.astar': 'astar', 'nav.drive': 'drive', 'nav.grasp': 'grasp', 'nav.drop': 'drive', result: 'result' };

// Each scene also carries its storyboard frame name (read by scripts/recap.mjs and the storyboard).
OVERLAYS.forEach(o => { o.frame = FRAMES[o.key]; });
