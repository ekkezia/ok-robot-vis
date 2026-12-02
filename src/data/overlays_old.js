// OK-Robot overlay cards, keyed to ok-robot-vis scenes.
// Keys match the app: stage ('overview','enter','scan','upload','command','result'),
// serverStep ('detect','segment','embed','voxel','obstacle') and nav phase ('nav.retrieve', 'nav.stand', ...).
// Each scene has beats; each beat shows a few small cards (KLT-tracker style).
//
// Card kinds
//   oncall : the model "on call" for this scene (top right)
//   math   : "The math" card: one equation + one plain line
//   pin    : a live panel tied to something in the scene (pin.anchor); readout lines use {field} placeholders the sim fills
//   token  : a tokenization strip
//   note   : a short caveat or paper fact
// place  : screen slot (tl, tr, ml, mr, bl, br, bc). TeX is KaTeX-compatible.
// src    : where the claim comes from. "OK-Robot" = Liu et al. 2024 (arXiv 2401.12202v2).

const C = { sky: '#7cc4ff', A: '#f28c28', B: '#3b82f6', Cc: '#9b5de5', ink: '#e8edf2', dim: '#9aa7b4', faint: '#5d6b78', ok: '#7ed957', warn: '#ff9a62', sam: '#4fd1c5', owl: '#f2b544', clip: '#9aa6ff', grasp: '#ff7b5c' };
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block"><defs><marker id="oa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8b98a5"/></marker></defs>${body}</svg>`;
const t = (x, y, s, c = C.dim, sz = 10, a = 'start', mono = false) => `<text x="${x}" y="${y}" fill="${c}" font-size="${sz}" text-anchor="${a}" font-family="${mono ? 'IBM Plex Mono,monospace' : 'Instrument Sans,sans-serif'}">${s}</text>`;
const ar = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#8b98a5" stroke-width="1.2" marker-end="url(#oa)"/>`;
const bx = (x, y, w, h, s, c, sub) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" fill-opacity=".16" stroke="${c}"/>${t(x + w / 2, y + h / 2 + (sub ? -1 : 3.5), s, C.ink, 9.5, 'middle')}${sub ? t(x + w / 2, y + h / 2 + 10, sub, C.dim, 8, 'middle') : ''}`;
const toks = (x, y, arr, c, w = 44) => arr.map((s, i) => { const sp = /^(&lt;|\[)/.test(s); return `<rect x="${x + i * (w + 3)}" y="${y}" width="${w}" height="18" rx="3" fill="${sp ? '#2a333d' : c}" fill-opacity="${sp ? 1 : .2}" stroke="${sp ? '#56616d' : c}"/>${t(x + i * (w + 3) + w / 2, y + 12.5, s, C.ink, 8.5, 'middle', true)}`; }).join('');

const FIG = {
  frame: svg(240, 70, bx(4, 8, 52, 24, 'colour I', '#5b8bb0') + bx(64, 8, 52, 24, 'depth D', '#f98c1f') + bx(124, 8, 52, 24, 'pose T', C.sky) + bx(184, 8, 52, 24, 'intrinsics K', C.dim) + t(120, 50, 'one posed RGB-D frame', C.faint, 9, 'middle') + t(120, 63, 'pose from ARKit tracking, depth from LiDAR', C.faint, 9, 'middle')),
  pose: svg(240, 80, `<path d="M30 66H80M30 66V22M30 66L12 78" stroke="${C.sky}" stroke-width="1.6"/>` + t(18, 18, 'room', C.dim, 9) + `<g transform="translate(180 40) rotate(-25)"><path d="M0 0H36M0 0V-32M0 0L-14 10" stroke="${C.ok}" stroke-width="1.6"/></g>` + t(176, 76, 'phone', C.dim, 9) + `<path d="M40 56C90 20 140 20 172 36" fill="none" stroke="${C.dim}" stroke-dasharray="3 3" marker-end="url(#oa)"/>` + t(106, 22, 'T_k = (R_k, t_k)', C.ink, 9.5, 'middle', true)),
  patches: svg(240, 92, [...Array(16)].map((_, i) => `<rect x="${6 + (i % 4) * 13}" y="${10 + Math.floor(i / 4) * 13}" width="12" height="12" fill="#3a5a70" fill-opacity="${i === 6 ? 1 : .45}" stroke="${i === 6 ? C.owl : 'none'}"/>`).join('') + ar(60, 36, 74, 36) + bx(76, 22, 46, 28, 'ViT', C.owl) + ar(122, 36, 136, 36) + `<rect x="138" y="30" width="14" height="12" fill="${C.owl}" fill-opacity=".4" stroke="${C.owl}"/>` + t(145, 56, 'token i', C.faint, 8, 'middle') + ar(152, 33, 170, 18) + ar(152, 40, 170, 56) + t(174, 20, 'box b_i', C.ink, 9, 'start', true) + t(174, 60, 'ẑ_i', C.ink, 9, 'start', true)+t(174, 72, 'text space', C.faint, 8) + t(6, 84, 'every patch token predicts a box and an embedding', C.faint, 8.5)),
  sam: svg(240, 80, bx(4, 6, 62, 28, 'image enc.', C.sam, 'once/image') + bx(4, 44, 62, 28, 'prompt enc.', C.sam, 'box corners') + ar(66, 20, 88, 34) + ar(66, 58, 88, 46) + bx(90, 26, 70, 28, 'mask decoder', C.sam, '2-way attn') + ar(160, 40, 178, 40) + `<path d="M184 44q22 -12 44 0q-2 14 -22 14q-20 0 -22 -14z" fill="${C.sam}" fill-opacity=".55" stroke="${C.sam}"/>` + t(206, 72, 'mask M', C.dim, 9, 'middle')),
  sphere: svg(240, 84, `<circle cx="60" cy="42" r="36" fill="none" stroke="#3a4652"/><path d="M60 42L96 42" stroke="${C.clip}" stroke-width="2" marker-end="url(#oa)"/><path d="M60 42L88 20" stroke="${C.ok}" stroke-width="2" marker-end="url(#oa)"/><path d="M60 42L36 70" stroke="#6c7a88" stroke-width="1.5"/>` + t(99, 46, 'q', C.clip, 10, 'start', true) + t(90, 18, 'e', C.ok, 10, 'start', true) + t(76, 37, 'θ', C.ink, 9) + t(116, 34, 'unit vectors:', C.dim, 9) + t(116, 48, 'score = ⟨e, q⟩ = cos θ', C.ink, 9.5, 'start', true) + t(116, 62, '1 same direction, 0 unrelated', C.faint, 8.5)),
  pinhole: svg(240, 80, `<circle cx="14" cy="50" r="3" fill="${C.ink}"/><path d="M60 14V76" stroke="${C.sky}" stroke-width="1.6"/><path d="M14 50L220 10" stroke="${C.owl}" stroke-width="1.3"/><circle cx="60" cy="41" r="3" fill="${C.owl}"/><circle cx="190" cy="16" r="4.5" fill="${C.ok}"/><path d="M14 72H190" stroke="${C.dim}" marker-end="url(#oa)"/>` + t(64, 38, '(u, v)', C.owl, 9, 'start', true) + t(196, 30, 'X', C.ok, 10, 'start', true) + t(100, 68, 'depth Z = D(u, v)', C.dim, 9, 'middle', true) + t(4, 64, 'cam', C.faint, 8)),
  voxel: svg(240, 84, [...Array(40)].map((_, i) => `<rect x="${6 + (i % 8) * 14}" y="${6 + Math.floor(i / 8) * 14}" width="13" height="13" fill="${i === 19 ? C.clip : '#17202a'}" fill-opacity="${i === 19 ? .35 : 1}"/>`).join('') + [[50, 30], [52, 34], [56, 31], [60, 36], [45, 50], [80, 20], [30, 60], [58, 40]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2" fill="${i < 4 || i === 7 ? C.clip : '#6c7a88'}"/>`).join('') + ar(72, 34, 128, 34) + t(132, 26, 'running sums', C.ink, 9.5) + t(132, 40, 'Σ c·e   Σ c', C.clip, 9.5, 'start', true) + t(132, 54, 'e_v = Σc·e / Σc', C.ink, 9.5, 'start', true) + t(6, 80, 'δ = 5 cm', C.faint, 8.5, 'start', true)),
  column: svg(240, 84, `<path d="M8 66H150" stroke="${C.dim}"/><path d="M8 16H150" stroke="${C.dim}" stroke-dasharray="3 2"/>` + t(154, 69, 'floor h_f', C.dim, 8.5, 'start', true) + t(154, 19, 'ceiling h_c', C.dim, 8.5, 'start', true) + [...Array(7)].map((_, i) => `<rect x="${10 + i * 20}" y="72" width="18" height="9" fill="${i === 2 || i === 3 ? '#6c7a88' : i === 6 ? '#2a2f36' : '#1f3a26'}"/>`).join('') + `<rect x="50" y="36" width="38" height="30" fill="${C.clip}" fill-opacity=".45"/>` + t(196, 82, 'free · occ · unexplored', C.faint, 8, 'middle')),
  stand: (() => { const X = d => 14 + d * 2.6, Y = s => 70 - s * 0.19; let p = ''; for (let d = 0; d <= 80; d++) { const s = d + 8 * (40 - Math.min(d, 40)); p += (d ? 'L' : 'M') + X(d).toFixed(1) + ' ' + Y(s).toFixed(1); } return svg(240, 84, `<path d="M14 70H228M14 70V8" stroke="#56616d"/><path d="${p}" stroke="${C.ok}" stroke-width="2" fill="none"/><circle cx="${X(40)}" cy="${Y(40)}" r="4" fill="none" stroke="${C.ink}" stroke-width="1.5"/>` + t(X(40), 81, '40', C.ink, 8.5, 'middle', true) + t(228, 81, 'distance to object', C.faint, 8, 'end') + t(18, 14, 's₁ + 8s₂', C.ok, 9) + t(X(40) + 6, Y(40) - 6, 'x*', C.ink, 9, 'start', true)); })(),
  gripper: svg(240, 84, `<g transform="translate(80 50)"><path d="M-34 -18h9v34h-9zM25 -18h9v34h-9z" fill="#3a3f45" stroke="${C.grasp}"/><path d="M-30 -18v-8h60v8M0 -26v-10" fill="none" stroke="${C.grasp}" stroke-width="2"/><ellipse cx="0" cy="4" rx="20" ry="6" fill="#d8dde3" fill-opacity=".7"/><circle cx="0" cy="0" r="3" fill="${C.ink}"/><path d="M0 -50V-40" stroke="${C.owl}" stroke-width="2" marker-end="url(#oa)"/><path d="M-22 28H22" stroke="${C.sky}"/></g>` + t(140, 18, 'a  approach', C.owl, 9, 'start', true) + t(140, 34, 'R  orientation', C.grasp, 9, 'start', true) + t(140, 50, 'p  grasp point', C.ink, 9, 'start', true) + t(140, 66, 'w  width', C.sky, 9, 'start', true) + t(140, 80, 'S  score', C.dim, 9, 'start', true)),
  langsam: svg(240, 84, toks(4, 4, ['[CLS]', 'remote', '[SEP]'], '#ff74b0', 46) + ar(70, 26, 70, 36) + bx(4, 38, 132, 26, 'Grounding DINO', '#ff74b0', 'image ⇄ text attention') + ar(136, 51, 150, 51) + bx(152, 38, 40, 26, 'SAM', C.sam) + ar(192, 51, 204, 51) + t(208, 55, 'M_q', C.ink, 10, 'start', true) + t(4, 80, 'BERT WordPiece tokens, not CLIP BPE', C.faint, 8.5)),
  theta: (() => { let p = ''; for (let a = 0; a <= 90; a += 3) { const r = a * Math.PI / 180; p += (a ? 'L' : 'M') + (130 + a * 1.1).toFixed(1) + ' ' + (68 - (r ** 4 / 10) * 90).toFixed(1); } return svg(240, 84, `<path d="M8 72H110" stroke="#56616d"/><path d="M24 72V14" stroke="${C.dim}" stroke-dasharray="2 2" marker-end="url(#oa)"/><path d="M24 72L74 30" stroke="${C.grasp}" stroke-width="2" marker-end="url(#oa)"/><path d="M24 52A20 20 0 0 1 38 57" stroke="${C.ink}" fill="none"/>` + t(30, 48, 'θ', C.ink, 9) + t(28, 12, 'floor normal', C.dim, 8) + t(64, 26, 'grasp normal', C.grasp, 8) + `<path d="M130 72H232" stroke="#56616d"/><path d="${p}" stroke="${C.owl}" stroke-width="2" fill="none"/>` + t(130, 14, 'penalty θ⁴/10', C.owl, 9, 'start', true) + t(232, 82, '90°', C.faint, 8, 'end', true) + t(130, 82, '0°', C.faint, 8, 'start', true)); })(),
  approach: svg(240, 60, `<path d="M10 26H226" stroke="#3a4652" stroke-dasharray="3 3"/>` + [[14, '−0.2a'], [150, '−0.08a'], [186, '−0.04a'], [220, 'p']].map(([x, l], i) => `<circle cx="${x}" cy="26" r="${i === 3 ? 6 : 4}" fill="${i === 3 ? C.grasp : '#0b1116'}" stroke="${C.grasp}" stroke-width="1.5"/>` + t(x, 46, l, C.ink, 8.5, 'middle', true)).join('') + `<path d="M18 18C70 4 120 4 146 18M154 18C164 12 176 12 182 18M190 18C200 12 210 12 216 18" fill="none" stroke="#8b98a5" marker-end="url(#oa)"/>`),
  axes: svg(240, 80, `<path d="M8 66H230" stroke="#56616d"/><rect x="14" y="44" width="30" height="20" rx="4" fill="#e9ecef"/><path d="M30 64H86" stroke="${C.grasp}" stroke-width="2" marker-end="url(#oa)"/><path d="M30 64V24" stroke="${C.ok}" stroke-width="2" marker-end="url(#oa)"/><path d="M30 64L16 76" stroke="${C.sky}" stroke-width="2"/><path d="M150 34h60l-6 31h-48z" fill="none" stroke="${C.Cc}" stroke-width="1.6"/>` + t(90, 68, 'x fwd', C.grasp, 8.5, 'start', true) + t(36, 24, 'z = floor normal', C.ok, 8.5, 'start', true) + t(180, 28, 'target points', C.Cc, 8.5, 'middle') + t(226, 78, 'floor z = 0', C.faint, 8, 'end', true)),
  strip: svg(240, 84, `<rect x="6" y="6" width="104" height="70" rx="3" fill="#121a22" stroke="#26303a"/><rect x="6" y="34" width="52" height="14" fill="${C.Cc}" fill-opacity=".25"/><path d="M58 6V76M6 41H110" stroke="${C.Cc}" stroke-dasharray="3 2"/>` + t(61, 15, 'x_m', C.Cc, 8.5, 'start', true) + t(86, 38, 'y_m', C.Cc, 8.5, 'start', true) + `<path d="M130 76H234M150 76V36M214 76V34M150 76H214" stroke="${C.Cc}" stroke-width="2" fill="none"/><path d="M144 36H164M176 12H196" stroke="${C.ink}"/><path d="M156 36V14" stroke="${C.dim}" stroke-dasharray="2 2" marker-end="url(#oa)"/>` + t(162, 26, '+0.2 m', C.dim, 8, 'start', true) + t(200, 15, 'z_max', C.ink, 8.5, 'start', true) + t(58, 84, 'top view', C.faint, 8, 'middle') + t(182, 84, 'side view', C.faint, 8, 'middle')),
  near: svg(240, 70, [...Array(18)].map((_, i) => `<circle cx="${130 + (i * 37) % 90}" cy="${18 + (i * 23) % 44}" r="2.4" fill="${C.B}"/>`).join('') + [[30, 20], [40, 30], [34, 40], [150, 24], [160, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.A}"/>`).join('') + `<circle cx="150" cy="24" r="7" fill="none" stroke="${C.ink}" stroke-width="1.5"/>` + t(8, 62, 'A top-10 (orange) · B top-50 (blue)', C.faint, 8.5) + t(36, 12, 'far from B', C.faint, 8, 'middle')),
  contrast: svg(240, 84, [...Array(25)].map((_, i) => `<rect x="${30 + (i % 5) * 14}" y="${6 + Math.floor(i / 5) * 14}" width="13" height="13" fill="${C.clip}" fill-opacity="${i % 6 === 0 ? .9 : .1}"/>`).join('') + t(4, 44, 'imgs', C.faint, 8) + t(65, 82, 'captions', C.faint, 8, 'middle') + t(112, 30, 'diagonal: matching pairs ↑', C.ink, 9) + t(112, 46, 'off-diagonal: ↓', C.dim, 9) + t(112, 62, 'so pixels and words', C.dim, 9) + t(112, 74, 'share one space', C.dim, 9)),
  chain: svg(240, 50, ['nav', 'grasp', 'nav', 'drop'].map((s, i) => bx(4 + i * 60, 8, 50, 24, s, [C.ok, C.grasp, C.ok, C.Cc][i])).join('') + [0, 1, 2].map(i => ar(54 + i * 60, 20, 64 + i * 60, 20)).join('') + t(120, 46, 'fixed order · no error detection or retry', C.faint, 8.5, 'middle')),
};

export const OVERLAYS = [
 { key: 'overview', frame: 'house', title: 'The house', beats: [
  { id: 'task', caption: 'Opening: what problem is OK-Robot solving?', cards: [
   { kind: 'note', place: 'tr', title: 'The task: open-vocabulary mobile manipulation', text: '"Pick up A (from B) and drop it on/in C." A, B and C are plain words, the home is new to the robot, and nothing is trained on it.', src: 'OK-Robot Sec. II' },
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\begin{gathered}P(\\text{task})=P(\\text{nav})\\\\ \\times P(\\text{grasp}\\mid\\text{nav})\\,P(\\text{drop}\\mid\\text{grasp})\\end{gathered}', text: 'A fixed chain of off-the-shelf models, so every stage\'s errors multiply.', src: 'framing of OK-Robot Sec. I' },
   { kind: 'note', place: 'br', title: 'Results in 10 real homes', text: '171 pick-and-drop trials. 58.5% success zero-shot; 82.4% after decluttering and clearer queries.', src: 'OK-Robot Sec. III-A' } ] } ] },

 { key: 'enter', frame: 'meet', title: 'Meet the character', beats: [
  { id: 'clutter', caption: 'Rosa introduces herself; the clutter slider is visible.', cards: [
   { kind: 'pin', place: 'ml', title: 'Why <u>clutter</u> matters', pin: { anchor: 'clutter' }, text: 'The paper re-ran each home after two clean-up rounds (unambiguous objects, less clutter, reachable spots).', readout: ['navigation errors   15% → 12% → 4%', 'manipulation errors 25% → 16% → 13%'], src: 'OK-Robot Sec. III-C' },
   { kind: 'pin', place: 'mr', title: 'Next: <u>the phone</u>', pin: { anchor: 'phone' }, text: 'The robot never explores on its own. A person records the room once with an iPhone.', src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'scan', frame: 'scan', title: 'Recording with Record3D', beats: [
  { id: 'record', caption: 'Recording in progress, depth heat map live on the phone.', cards: [
   { kind: 'oncall', place: 'tr', title: 'Record3D', role: 'iPhone app · LiDAR depth + ARKit pose', initials: 'R3' },
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\mathcal F_k=(I_k,\\ D_k,\\ K,\\ T_k)', text: 'Each frame: colour, depth, camera intrinsics and the phone\'s pose.', svg: FIG.frame },
   { kind: 'pin', place: 'mr', title: '<u>Depth map</u> D_k', pin: { anchor: 'phone-depth' }, text: 'Distance in metres for every pixel, from the LiDAR. It is coarser than the colour image, so it is aligned to it.', readout: ['frame {k} · near {dmin} m · far {dmax} m'] },
   { kind: 'note', place: 'bc', title: 'Sweep the floor too', text: 'The scan must include the floor: later the planner treats any place with no floor seen as blocked.', src: 'OK-Robot Sec. II-A' } ] },
  { id: 'saved', caption: 'Recording stopped (phone shows "Ready to play back").', frame: 'upload', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: 'T_k=\\begin{bmatrix}R_k&\\mathbf t_k\\\\\\mathbf 0^\\top&1\\end{bmatrix}\\in SE(3),\\qquad \\tilde{\\mathbf X}_w=T_k\\,\\tilde{\\mathbf X}_c', text: 'A pose rotates (R) and shifts (t) a point from the phone\'s axes into the room\'s axes.', svg: FIG.pose },
   { kind: 'pin', place: 'mr', title: '<u>Posed RGB-D frames</u>', pin: { anchor: 'phone-caption' }, text: 'Because every frame shares the room\'s axes, thousands of partial views stack into one map. The paper: under a minute per room.', readout: ['{n} keyframes · {w}×{h} px'], src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'upload', frame: 'upload', title: 'Upload', beats: [
  { id: 'upload', caption: 'Export & upload pressed.', cards: [
   { kind: 'note', place: 'tl', title: 'Where the work happens', text: 'Map building runs on a GPU workstation. The paper: under 5 minutes to build the map, under 10 minutes from a new home to the first finished task.', src: 'OK-Robot Sec. II-D' } ] } ] },

 { key: 'detect', frame: 'detect', title: 'Server · OWL-ViT', beats: [
  { id: 'model', caption: 'Detections appear on the keyframe.', cards: [
   { kind: 'oncall', place: 'tr', title: 'OWL-ViT', role: 'open-vocabulary detector · Minderer et al. 2022', initials: 'OW' },
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\hat y_{ij}=\\sigma\\!\\big(s_i(\\langle\\hat{\\mathbf z}_i,\\hat{\\mathbf q}_j\\rangle+b_i)\\big)', text: 'Score of image token i for text query j: a dot product, scaled and shifted per token.', src: 'OWL-ViT' } ] },
  { id: 'box', caption: 'Pin one box.', cards: [
   { kind: 'pin', place: 'mr', title: 'How <u>this box</u> was made', pin: { anchor: 'box' }, svg: FIG.patches, text: 'OWL-ViT is CLIP with the pooling removed. Each patch token predicts a box and an embedding in the same space as the text queries.', readout: ['label {label} · c = {score}', 'box ({x1}, {y1}, {x2}, {y2}) px'], src: 'OWL-ViT' } ] },
  { id: 'queries', caption: 'Pin a label: where do the words come from?', cards: [
   { kind: 'token', place: 'ml', title: 'The query <u>"coffee kettle"</u>', pin: { anchor: 'label' }, svg: svg(240, 50, toks(4, 6, ['&lt;sot&gt;', 'coffee', 'kettle', '&lt;eot&gt;', 'pad', '…'], C.clip, 36) + t(4, 42, 'byte-pair tokens, padded to 77; the &lt;eot&gt; output becomes q', C.faint, 8.5)), tex: '\\mathbf q=\\frac{W\\,\\mathrm{LN}(\\mathbf h_{\\langle\\mathrm{eot}\\rangle})}{\\lVert W\\,\\mathrm{LN}(\\mathbf h_{\\langle\\mathrm{eot}\\rangle})\\rVert}', src: 'CLIP' },
   { kind: 'note', place: 'bl', title: 'A fixed word list', text: 'No command exists yet. OWL-ViT checks every frame against the ScanNet200 class names. The user\'s words are only used later.', src: 'OK-Robot Sec. II-A, App. B' } ] },
  { id: 'errors', caption: 'Pin the "label swaps" counter.', cards: [
   { kind: 'pin', place: 'br', title: 'Why <u>labels swap</u>', pin: { anchor: 'swaps' }, text: '"cup" and "mug" have text vectors pointing almost the same way, so their scores are close and the top label can flip. Objects hidden behind others give no tokens at all.', readout: ['cos(q_cup, q_mug) = {cos}'] } ] } ] },

 { key: 'segment', frame: 'segment', title: 'Server · SAM', beats: [
  { id: 'model', caption: 'Masks fill the boxes.', cards: [
   { kind: 'oncall', place: 'tr', title: 'Segment Anything', role: 'promptable segmenter · Kirillov et al. 2023', initials: 'SA' },
   { kind: 'math', place: 'tl', title: 'The math', tex: 'M=\\sigma\\big(\\mathrm{Up}(F)\\cdot\\mathbf w\\big),\\qquad \\mathbf w=\\mathrm{MLP}(\\mathbf t_{\\mathrm{mask}})', text: 'A per-mask weight vector dotted with every pixel\'s upsampled feature.', src: 'SAM' } ] },
  { id: 'mask', caption: 'Pin one mask.', cards: [
   { kind: 'pin', place: 'mr', title: '<u>This mask</u> from a box', pin: { anchor: 'mask' }, svg: FIG.sam, text: 'The image is encoded once. The OWL-ViT box becomes two corner tokens; the decoder lets them and the image features attend to each other.', readout: ['mask {mask_px} px of box {box_px} px'], src: 'SAM; OK-Robot Sec. II-A' },
   { kind: 'note', place: 'bl', title: 'Why bother', text: 'A box around the bag also covers floor. Only mask pixels carry the object\'s vector into the map.' } ] } ] },

 { key: 'embed', frame: 'embed', title: 'Server · CLIP', beats: [
  { id: 'model', caption: 'Crops with their vectors.', cards: [
   { kind: 'oncall', place: 'tr', title: 'CLIP', role: 'image–text embedding · Radford et al. 2021', initials: 'CL' },
   { kind: 'math', place: 'bl', title: 'The math', tex: '\\mathcal L_i=-\\log\\frac{e^{\\langle\\mathbf u_i,\\mathbf v_i\\rangle/\\tau}}{\\sum_j e^{\\langle\\mathbf u_i,\\mathbf v_j\\rangle/\\tau}}', text: 'Trained so an image u_i scores highest with its own caption v_i (τ: temperature).', svg: FIG.contrast, src: 'CLIP' } ] },
  { id: 'vector', caption: 'Pin the selected crop and its similarities.', cards: [
   { kind: 'pin', place: 'mr', title: '<u>This crop</u> as a vector', pin: { anchor: 'crop' }, svg: FIG.sphere, readout: ['e ∈ ℝ^{d}, ‖e‖ = 1   (CLIP ViT-B/32: d = 512)', 'top match "{label}" · {sim}'], src: 'CLIP' },
   { kind: 'note', place: 'bc', title: 'Which vector, exactly?', text: 'The paper says each detection comes with a "CLIP-embedding" but not whether that is OWL-ViT\'s own box vector or a separate CLIP pass on the crop. This demo shows a separate pass.', src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'voxel', frame: 'voxel', title: 'Server · VoxelMap', beats: [
  { id: 'lift', caption: 'Points rise into 3D.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\begin{gathered}\\mathbf X_c=D(u,v)\\,K^{-1}[u\\ v\\ 1]^\\top\\\\ \\mathbf X_w=R_k\\mathbf X_c+\\mathbf t_k\\end{gathered}', text: 'Every mask pixel becomes a 3D point in the room, carrying its detection\'s vector e and confidence c.', svg: FIG.pinhole, src: 'OK-Robot Sec. II-A' } ] },
  { id: 'bin', caption: 'Pin one voxel.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '(i,j,k)=\\Big\\lfloor\\frac{\\mathbf X_w}{\\delta}\\Big\\rfloor,\\qquad \\mathbf e_v=\\frac{\\sum_{p\\in v}c_p\\mathbf e_p}{\\sum_{p\\in v}c_p}', text: 'δ = 5 cm. Each cube keeps the confidence-weighted average vector of its points.', src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'mr', title: '<u>This voxel</u>', pin: { anchor: 'voxel' }, svg: FIG.voxel, readout: ['({i}, {j}, {k}) · {n} points', 'Σc = {w} · reads as "{label}"'] } ] },
  { id: 'static', caption: 'Pin "Colour by confidence".', cards: [
   { kind: 'pin', place: 'bl', title: '<u>Confidence</u> = evidence', pin: { anchor: 'confidence' }, text: 'Σc grows with how often, and how surely, the cube was seen as something. Confident detections outvote shaky ones.' },
   { kind: 'note', place: 'br', title: 'Built once', text: 'The VoxelMap never updates. Move an object after the scan and the robot still looks in the old place.', src: 'OK-Robot Sec. V' } ] } ] },

 { key: 'obstacle', frame: 'obstacle', title: 'Server · Obstacle map', beats: [
  { id: 'flatten', caption: 'Voxels flatten into 10 cm cells.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\mathrm{occ}(i,j)=\\exists\\,v\\in\\mathrm{col}(i,j):\\ h_f<z_v<h_c', text: 'A 10 cm column is an obstacle if anything sits between floor and ceiling height.', svg: FIG.column, src: 'OK-Robot Sec. II-A' } ] },
  { id: 'inflate', caption: 'Pin the brown margin.', cards: [
   { kind: 'pin', place: 'mr', title: '<u>The 20 cm margin</u>', pin: { anchor: 'margin' }, tex: '\\mathrm{blocked}=(\\mathrm{occ}\\cup\\mathrm{unexplored})\\oplus\\mathcal D_{20\\,\\mathrm{cm}}', text: 'Growing every blocked cell by 20 cm (2 cells) covers the robot\'s radius and turning room, so the planner can treat it as a point.', src: 'OK-Robot Sec. II-A' },
   { kind: 'note', place: 'bl', title: 'Unexplored = blocked', text: 'In the paper, a column with no floor and no voxels was never seen, and is treated as an obstacle too.', src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'command', frame: 'command', title: 'The command', beats: [
  { id: 'parse', caption: 'A suggestion is chosen.', cards: [
   { kind: 'token', place: 'tr', title: '<u>The sentence</u> becomes three queries', pin: { anchor: 'chip' }, svg: svg(240, 92, t(4, 12, 'A', C.A, 10, 'start', true) + toks(16, 2, ['&lt;sot&gt;', 'remote', '&lt;eot&gt;'], C.A, 44) + t(4, 40, 'B', C.B, 10, 'start', true) + toks(16, 30, ['&lt;sot&gt;', 'couch', '&lt;eot&gt;'], C.B, 44) + t(4, 68, 'C', C.Cc, 10, 'start', true) + toks(16, 58, ['&lt;sot&gt;', 'coffee', 'table', '&lt;eot&gt;'], C.Cc, 44) + t(4, 90, 'each phrase → CLIP text tower → t_A, t_B, t_C', C.faint, 8.5)), text: 'The template "Pick up A (from B) and drop it on/in C" splits the command; each phrase is encoded on its own.', src: 'OK-Robot Sec. II' },
   { kind: 'note', place: 'bl', title: 'Voice is this demo\'s addition', text: 'The paper takes text. Its queries were written with GPT-4V to keep them consistent across homes.', src: 'OK-Robot Sec. II-D' } ] },
  { id: 'score', caption: 'Pins A, B, C appear.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\mathbf s=E\\,\\mathbf t_A,\\qquad v^\\ast=\\arg\\max_v\\ \\langle\\mathbf e_v,\\mathbf t_A\\rangle', text: 'One matrix–vector product scores every voxel; the best one is where A probably is.', src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'mr', title: '<u>"A from B"</u> means "A near B"', pin: { anchor: 'minimap' }, svg: FIG.near, tex: 'a^\\ast=\\arg\\min_{a\\in\\mathcal A_{10}}\\ \\min_{b\\in\\mathcal B_{50}}\\lVert\\mathbf x_a-\\mathbf x_b\\rVert', text: 'Top 10 voxels for A, top 50 for B; keep the A voxel closest to any B voxel.', src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'nav.retrieve', frame: 'retrieve', title: 'Navigate · look up', beats: [
  { id: 'retrieve', caption: '"Looking up \'remote\' in my voxel memory."', cards: [
   { kind: 'oncall', place: 'tr', title: 'VoxelMap + CLIP text', role: 'semantic memory query', initials: 'VX' },
   { kind: 'pin', place: 'mr', title: '<u>Pin A</u> is only a destination', pin: { anchor: 'pinA' }, text: 'The best voxel tells the robot where to drive. Grasping later uses a fresh camera view, which is why a coarse 5 cm map is enough.', readout: ['score ⟨e_v, t_A⟩ = {score}'], src: 'OK-Robot Sec. II-A' } ] } ] },

 { key: 'nav.stand', frame: 'stand', title: 'Navigate · where to stand', beats: [
  { id: 'stand', caption: '"Choosing where to stand."', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\begin{gathered}s=\\lVert\\mathbf x-\\mathbf x_o\\rVert+8\\big(40-\\min(\\lVert\\mathbf x-\\mathbf x_o\\rVert,40)\\big)\\\\ +8\\,s_3,\\qquad s_3=\\begin{cases}1/\\lVert\\mathbf x-\\mathbf x_{obs}\\rVert&\\lVert\\mathbf x-\\mathbf x_{obs}\\rVert\\le 30\\\\0&\\text{otherwise}\\end{cases}\\end{gathered}', text: 'Close to the object, about 40 away so the arm has room, and off obstacles. x* minimises s.', svg: FIG.stand, src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'mr', title: '<u>The stand-point</u> x*', pin: { anchor: 'stand' }, readout: ['to object ‖x*−x_o‖ = {d} cm', 'to nearest obstacle = {dobs} cm', 's(x*) = {s}'] },
   { kind: 'note', place: 'bc', title: 'Units', text: 'The paper prints 40 and 30 without units; read here as cm. The robot then faces along x* → x_o.' } ] } ] },

 { key: 'nav.astar', frame: 'astar', title: 'Navigate · A*', beats: [
  { id: 'astar', caption: '"Planning a path with A*."', cards: [
   { kind: 'oncall', place: 'tr', title: 'A*', role: 'graph search · Hart, Nilsson & Raphael 1968', initials: 'A*' },
   { kind: 'math', place: 'ml', title: 'The math', tex: '\\begin{gathered}f(n)=g(n)+h(n)\\\\ g(n\')=g(n)+\\lVert n\'-n\\rVert+\\lambda\\,s_3(n\')\\end{gathered}', text: 'Expand the cell with the lowest cost-so-far plus straight-line estimate. The s₃ term makes cells near furniture cost more.', src: 'OK-Robot Sec. II-A' },
   { kind: 'pin', place: 'mr', title: '<u>This path</u>', pin: { anchor: 'minimap' }, readout: ['{len} m · {expanded} cells expanded', 'h(n) = ‖n − x*‖ (never overestimates)'], text: 'With the s₃ cost the path stays near the middle of free space, close to a Voronoi path. The paper does not give λ.' } ] } ] },

 { key: 'nav.drive', frame: 'drive', title: 'Navigate · drive', beats: [
  { id: 'drive', caption: '"Driving." then "Turning to face it."', cards: [
   { kind: 'pin', place: 'mr', title: '<u>Follow, then face</u>', pin: { anchor: 'minimap' }, tex: '\\psi^\\ast=\\operatorname{atan2}(y_o-y^\\ast,\\ x_o-x^\\ast)', text: 'After reaching x*, the robot turns along the vector from x* to the object, so the object is in front of the arm.', src: 'OK-Robot Sec. II-A' },
   { kind: 'note', place: 'bl', title: 'No second chances', svg: FIG.chain, text: 'The state machine is a fixed chain. Nothing checks whether a step worked.', src: 'OK-Robot Sec. II-D' } ] } ] },

 { key: 'nav.grasp', frame: 'grasp', title: 'Grasp (new scenes)', beats: [
  { id: 'look', caption: 'Robot points its head camera at the object.', cards: [
   { kind: 'oncall', place: 'tr', title: 'AnyGrasp', role: 'grasp detector · Fang et al. 2023', initials: 'AG' },
   { kind: 'pin', place: 'mr', title: 'A <u>fresh view</u>', pin: { anchor: 'object' }, text: 'One new RGB-D image from the head camera, back-projected to a point cloud. The 5 cm map is not used for grasping.', src: 'OK-Robot Sec. II-B' } ] },
  { id: 'propose', caption: 'Grasp candidates appear everywhere.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\mathcal G=\\{g_m\\},\\qquad g=(\\mathbf p,\\ R,\\ w,\\ S)', text: 'Every collision-free parallel-jaw grasp in view: position, orientation, width and a score S.', svg: FIG.gripper, src: 'OK-Robot Sec. II-B; AnyGrasp' },
   { kind: 'note', place: 'bl', title: 'Geometry only', text: 'AnyGrasp does not know which object you asked for. It proposes grasps on the couch and cushions too.' } ] },
  { id: 'mask', caption: 'Only grasps on the target survive.', cards: [
   { kind: 'oncall', place: 'tr', title: 'LangSAM', role: 'Grounding DINO + SAM', initials: 'LS' },
   { kind: 'token', place: 'ml', title: '"remote" → <u>a mask</u>', pin: { anchor: 'object' }, svg: FIG.langsam, text: 'Text finds a box, SAM turns it into a mask in this image.', src: 'OK-Robot Sec. II-B' },
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\mathcal G_q=\\{g\\in\\mathcal G:\\ M_q[\\pi(\\mathbf p_g)]=1\\},\\quad \\pi(\\mathbf p)=\\tfrac{1}{p_z}K\\mathbf p', text: 'Project each grasp point into the image; keep it only if it lands on the mask.', src: 'OK-Robot Sec. II-B' } ] },
  { id: 'pick', caption: 'The best grasp is chosen.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: 'g^\\ast=\\arg\\max_{g\\in\\mathcal G_q}\\Big(S_g-\\frac{\\theta_g^4}{10}\\Big)', text: 'θ: angle between the grasp normal and the floor normal. Horizontal grasps tolerate hand-eye calibration error better.', svg: FIG.theta, src: 'OK-Robot Sec. II-B' },
   { kind: 'pin', place: 'mr', title: '<u>The chosen grasp</u>', pin: { anchor: 'object' }, readout: ['S = {S} · θ = {theta}°', 'score = {final}'] },
   { kind: 'note', place: 'bc', title: 'Hardest step', text: 'Manipulation errors were the largest share: 25% in cluttered homes, 13% after clean-up. Flat, translucent and slippery objects were the hard cases.', src: 'OK-Robot Sec. III-C/D' } ] },
  { id: 'approach', caption: 'Gripper moves in.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\langle\\mathbf p-0.2\\mathbf a,\\ \\mathbf p-0.08\\mathbf a,\\ \\mathbf p-0.04\\mathbf a,\\ \\mathbf p\\rangle', text: 'Waypoints along the approach vector a, in shrinking steps so light objects are not knocked over.', svg: FIG.approach, src: 'OK-Robot Sec. II-B' },
   { kind: 'note', place: 'bl', title: 'Then', text: 'Close the gripper under closed-loop control, lift, retract, and rotate the wrist to tuck the object over the base.', src: 'OK-Robot Sec. II-B' } ] } ] },

 { key: 'nav.drop', frame: 'drive', title: 'Drop (new scenes)', beats: [
  { id: 'frame', caption: 'At C: segment the target.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\begin{gathered}P_a=\\{R(\\mathbf p-\\mathbf o):\\ \\mathbf p\\in P\\cap M_C\\}\\\\ R\\,\\mathbf n_{\\mathrm{floor}}=\\mathbf e_z\\end{gathered}', text: 'LangSAM masks C in a fresh point cloud, re-expressed with x forward, z up, robot at the origin, floor at z = 0.', svg: FIG.axes, src: 'OK-Robot Sec. II-C' },
   { kind: 'pin', place: 'mr', title: '<u>Pin C</u>', pin: { anchor: 'pinC' }, text: 'The drop target can be a container (bin, sink, bag), not just a flat table.', src: 'OK-Robot Sec. II-C' } ] },
  { id: 'height', caption: 'Compute the drop point.', cards: [
   { kind: 'math', place: 'tl', title: 'The math', tex: '\\begin{gathered}z_{\\max}=0.2+\\max\\{z:\\ 0\\le x\\le x_m,\\\\ |y-y_m|<0.1\\}\\end{gathered}', text: 'x_m, y_m are medians (robust to stray mask points). Height: 0.2 m above the near half, within a 20 cm strip.', svg: FIG.strip, src: 'OK-Robot Sec. II-C' },
   { kind: 'pin', place: 'mr', title: '<u>Drop point</u>', pin: { anchor: 'pinC' }, readout: ['x_m = {xm} m · y_m = {ym} m', 'open gripper at z = {zmax} m'] } ] } ] },

 { key: 'result', frame: 'result', title: 'Result', beats: [
  { id: 'result', caption: 'Success or failure card.', cards: [
   { kind: 'pin', place: 'mr', title: '<u>Why runs fail</u>', pin: { anchor: 'resultcard' }, readout: ['wrong object retrieved   9.3%', 'hard grasp pose          8.0%', 'robot hardware           7.5%'], text: 'The three leading causes across all home trials.', src: 'OK-Robot Sec. III-D' },
   { kind: 'note', place: 'tl', title: 'Try the static map', text: 'Shuffle the room after scanning, then send a command: the memory still points to where things used to be.', src: 'OK-Robot Sec. V' } ] } ] },
];

// Storyboard-only: where each anchor sits in the captured frame (% of width, % of height).
export const FRAME_PINS = {
  meet: { clutter: [6, 95], phone: [88, 86] },
  scan: { 'phone-depth': [88, 70] },
  upload: { 'phone-caption': [86, 80] },
  detect: { box: [54, 67], label: [54, 36], swaps: [61, 82] },
  segment: { mask: [72, 58] },
  embed: { crop: [4, 14] },
  voxel: { voxel: [55, 43], confidence: [20, 88] },
  obstacle: { margin: [47, 30] },
  command: { chip: [36, 70], minimap: [8, 17] },
  retrieve: { pinA: [55, 20] },
  stand: { stand: [50, 50] },
  astar: { minimap: [9, 17] },
  drive: { minimap: [9, 17], pinC: [18, 36] },
  grasp: { object: [78, 93] },
  result: { resultcard: [44, 88] },
};
