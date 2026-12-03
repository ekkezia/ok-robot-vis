// Writes docs/explainer.json and docs/overlays.json: a readable recap of all sidebar and overlay
// content, plus every interactive piece. Run with `npm run recap` after editing the data files.
import { writeFileSync } from 'node:fs';
import { EXPLAIN } from '../src/data/explainer.js';
import { OVERLAYS, FRAME_PINS } from '../src/data/overlays.js';

// Deep-dive overlays (src/concepts/*.jsx). Titles mirror src/concepts/index.js.
const CONCEPTS = {
  depth: { title: 'A posed RGB-D frame', file: 'src/concepts/BackProjection.jsx', interactions: ['Click or drag on the keyframe to pick a pixel (u, v)', 'Toggle Colour / Depth (LiDAR) view', 'Pick any of the 24 keyframes', 'Live readout: depth Z, camera-frame point, world point, which object it hit, top-down map of the camera'] },
  vit: { title: 'Vision Transformer: images as patches', file: 'src/concepts/ViTPatches.jsx', interactions: ['Choose patch size p', 'Click a patch to select its token', '"Show attention" checkbox (illustrative attention heat map)', 'Pick a keyframe'] },
  owlvit: { title: 'OWL-ViT: every patch votes for a box', file: 'src/concepts/OwlVitHeads.jsx', interactions: ['Pick a text query from the objects in the room', 'Score threshold slider (0.30 to 0.95)', 'Patches above threshold light up and merge into boxes', 'Pick a keyframe'] },
  sam: { title: 'SAM: from a box prompt to a mask', file: 'src/concepts/SamPrompt.jsx', interactions: ['Box mode: drag a box on the image', 'Point mode: click a point', 'Or pick one of the OWL-ViT detections as the prompt', 'Readout: mask area vs box area', 'Pick a keyframe'] },
  clip: { title: 'CLIP: one space for images and words', file: 'src/concepts/ClipSpace.jsx', interactions: ['Pick a query word from the room, or type any query and press Encode', '2D PCA map of all object vectors with the query', 'Ranked dot-product scores'] },
  backproj: { title: 'Back-projection: pixel to 3D point', file: 'src/concepts/BackProjection.jsx', interactions: ['Same component as "depth" (see above)'] },
  failures: { title: 'Where OK-Robot fails', file: 'src/concepts/Failures.jsx', interactions: ['None: a Sankey of all 375 home trials and bars of failure causes by stage (static, no scan needed)'] },
  pipeline: { title: 'The full pipeline and what comes next', file: 'src/concepts/Pipeline.jsx', interactions: ['Click a component box to jump to its step (only steps you can reach)', 'No scan needed'] },
  astar: { title: 'A* search', file: 'src/concepts/AStar.jsx', interactions: ['Draw / erase walls on the grid', 'Mode: A* / Dijkstra / Greedy', 'Play, pause and step through expansions', 'Reset or clear walls'] },
  references: { title: 'References', file: 'src/concepts/References.jsx', interactions: ['None: static list of 12 papers and tools; each title links out (no scan needed)'] },
};

// On-screen interactions available while each sidebar section is showing.
const STAGE_UI = {
  overview: ['Welcome screen: Begin, GitHub', 'Drag to orbit, scroll to zoom, right-drag / arrow keys to pan', 'Click a character (arrows point to them) to enter their room', 'Build button: open Build mode', 'About: reopen the welcome screen'],
  build: ['Room tabs and "+ Room"', 'Floor / wall style buttons', 'Catalogue search and category tabs (ScanNet200 classes)', 'Place, move, rotate (R), delete items', 'Done'],
  enter: ['Drag to look around', 'Clutter slider (profile card)', 'Shuffle room', 'Build', 'Red record button on the phone'],
  scan: ['Phone shows live depth heat map while recording (automatic)', '"Export & upload" button on the phone after recording'],
  detect: ['Server tabs: Detect / Segment / Embed / VoxelMap / Obstacle', 'Keyframe picker'],
  segment: ['Server tabs', 'Keyframe picker'],
  embed: ['Server tabs', 'Click a crop to see its vector and similarities'],
  voxel: ['Server tabs', 'Orbit the 3D voxel map', '"Colour by confidence" toggle'],
  obstacle: ['Server tabs', 'Show / hide inflation'],
  command: ['Mic: speak a command', 'Suggestion chips', 'Send to robot', 'Minimap (click to expand; layers: CLIP match, standing score, A* search; candidate list)'],
  nav: ['Robot-view transition: Continue button', 'Minimap spotlight intro', 'Back / Next between steps (robot waits after each)', 'Minimap with live A* and standing-score layers', 'Grasp / drop panel follows the animation'],
  result: ['New command', 'Back to house', 'Stale-map prompt: Rescan or Use the old map (after changing the room)'],
};

const conceptLinks = (txt) => [...String(txt).matchAll(/\[\[concept:([a-z0-9_-]+)\|([^\]]+)\]\]/g)].map(m => ({ id: m[1], text: m[2] }));
const plain = (txt) => String(txt).replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');

const explainer = {
  generated: new Date().toISOString(),
  source: 'src/data/explainer.js (sidebar) + src/concepts/ (inline sections)',
  sections: Object.entries(EXPLAIN).map(([key, e]) => {
    const links = e.body.flatMap(conceptLinks);
    const ids = [...new Set([...links.map(l => l.id), ...(e.concepts || [])])];
    return {
      key, title: e.title,
      body: e.body.map(plain),
      ...(e.note && { note: plain(e.note) }),
      facts: (e.facts || []).map(([k, v]) => ({ label: k, value: v })),
      inlineConceptLinks: links,
      goDeeperChips: e.concepts || [],
      interactive: {
        onScreen: STAGE_UI[key] || [],
        deepDives: ids.map(id => ({ id, ...CONCEPTS[id] })),
      },
    };
  }),
  concepts: CONCEPTS,
};

const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// Example words for figures drawn from the live command (shown in the recap).
const SAMPLE = { A: 'remote', B: 'couch', C: 'coffee table', Q: 'remote', name: '{name}', near: '{near}' };
const svgLabels = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => unesc(m[1])).filter(Boolean);
const stripTags = s => s && s.replace(/<[^>]+>/g, '');
const fieldsIn = (lines = []) => [...new Set(lines.flatMap(l => [...l.matchAll(/\{(\w+)\}/g)].map(m => m[1])))];

// Which on-screen component each pin anchor refers to (data-anchor="..." in src/UI.jsx).
const ANCHORS = {
  clutter: 'Profile card · clutter slider', phone: 'Phone (Record3D)', 'phone-depth': 'Phone · live depth feed', 'phone-caption': 'Phone · library caption',
  box: 'Server · keyframe panel (boxes)', label: 'Server · keyframe panel (labels)', swaps: 'Server · keyframe panel (swap counter)', mask: 'Server · keyframe panel (masks)',
  crop: 'Server · Embed crops', voxel: 'Server · VoxelMap panel', confidence: 'Server · VoxelMap confidence toggle', margin: 'Server · Obstacle map',
  chip: 'Command bar · suggestion chips', minimap: 'Minimap', pinA: 'Pin A (minimap / scene)', pinC: 'Pin C (minimap / grasp panel)', stand: 'Minimap · stand-point',
  object: 'Grasp panel', resultcard: 'Result card',
};

const overlays = {
  generated: new Date().toISOString(),
  source: 'src/data/overlays.js (content by Arya), rendered by src/OverlayCards.jsx over the stage',
  placeSlots: { tl: 'top left', tr: 'top right', ml: 'middle left', mr: 'middle right', bl: 'bottom left', br: 'bottom right', bc: 'bottom centre' },
  scenes: OVERLAYS.map(o => ({
    ...(o.key === 'overview' && { shown: false }),
    key: o.key, title: o.title, storyboardFrame: o.frame,
    beats: o.beats.map(b => ({
      id: b.id, caption: b.caption, frame: b.frame,
      advances: ['nav.grasp', 'nav.drop', 'scan'].includes(o.key) ? 'follows the animation' : 'pager (‹ ›)',
      cards: b.cards.filter(c => c.kind !== 'oncall').map(c => ({ // 'oncall' cards are hidden in the app (HIDDEN_KINDS)
        kind: c.kind, place: c.place,
        title: stripTags(c.title),
        ...(c.role && { role: c.role }),
        ...(c.text && { text: c.text }),
        ...(c.tex && { tex: c.tex }),
        ...(c.svg && { figureLabels: svgLabels(typeof c.svg === 'function' ? c.svg(SAMPLE) : c.svg), ...(typeof c.svg === 'function' && { figureIsLive: 'drawn from the current command' }) }),
        ...(c.readout && { readout: c.readout }),
        ...(c.src && { source: c.src }),
        ...((c.pin || c.readout) && {
          interactive: {
            ...(c.pin && { pinnedTo: c.pin.anchor, element: ANCHORS[c.pin.anchor] || c.pin.anchor, behaviour: 'leader line to the element; hover/focus the card to highlight it' }),
            ...(c.readout && { liveFields: fieldsIn(c.readout) }),
          },
        }),
      })),
    })),
  })),
  storyboardPins: FRAME_PINS,
};

writeFileSync(new URL('../docs/explainer.json', import.meta.url), JSON.stringify(explainer, null, 2));
writeFileSync(new URL('../docs/overlays.json', import.meta.url), JSON.stringify(overlays, null, 2));
console.log(`explainer: ${explainer.sections.length} sections · overlays: ${overlays.scenes.length} scenes, ${overlays.scenes.reduce((a, s) => a + s.beats.reduce((x, b) => x + b.cards.length, 0), 0)} cards`);
