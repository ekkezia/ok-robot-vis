// ─────────────────────────────────────────────────────────────────────────────
// CONCEPT REGISTRY — the only list you need to edit to add a deep-dive overlay.
//
// Each entry: id → { title, short, Component }
//   title      shown at the top of the overlay
//   short      one line shown on the "Go deeper" chip tooltip
//   Component  lazy-loaded React component; receives { scan, room, close }
//              scan = the current recording (keyframes, detections, voxels…) or null
//
// To open a concept from text, write  [[concept:ID|link text]]  in
//   src/data/explainer.js (sidebar) or dialogue — or list ids in a stage's
//   `concepts: [...]` array in explainer.js to show "Go deeper" chips.
// See README.md in this folder and _Template.jsx to start a new one.
// ─────────────────────────────────────────────────────────────────────────────
import { lazy } from 'react';

export const CONCEPTS = {
  depth: { title: 'A posed RGB-D frame', short: 'Colour + depth per pixel + where the phone was.', Component: lazy(() => import('./BackProjection.jsx')) },
  vit: { title: 'Vision Transformer: images as patches', short: 'How a ViT turns an image into a sequence of tokens.', Component: lazy(() => import('./ViTPatches.jsx')) },
  owlvit: { title: 'OWL-ViT: every patch votes for a box', short: 'Open-vocabulary detection with per-patch boxes and text matching.', Component: lazy(() => import('./OwlVitHeads.jsx')) },
  sam: { title: 'Segment Anything (SAM): model and data engine', short: 'Promptable segmentation, the way OK-Robot uses it.', Component: lazy(() => import('./SamPrompt.jsx')) },
  clip: { title: 'CLIP: Contrastive Language–Image Pre-training', short: 'Why a dot product can match "mug" to a picture.', Component: lazy(() => import('./ClipSpace.jsx')) },
  backproj: { title: 'Back-projection: pixel to 3D point', short: 'Depth + camera model + pose = a point in the room.', Component: lazy(() => import('./BackProjection.jsx')) },
  astar: { title: 'A* search', short: 'Cost so far + estimate to go. Draw walls and watch it plan.', Component: lazy(() => import('./AStar.jsx')) },
  failures: { title: 'Analysis', short: 'All 375 home trials, stage by stage.', Component: lazy(() => import('./Failures.jsx')) },
  pipeline: { title: 'The full pipeline and what comes next', short: 'Scan to drop, every component.', Component: lazy(() => import('./Pipeline.jsx')) },
  references: { title: 'References', short: 'Papers and tools used in this explainer.', Component: lazy(() => import('./References.jsx')) },
};
