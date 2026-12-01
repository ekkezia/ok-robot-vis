# Concepts (deep-dive overlays)

This folder is self-contained. To add or change an explanation of a smaller idea
(ViT, CLIP, SAM, A*, …) you only edit files here.

## Add a concept
1. Copy `_Template.jsx` to `MyThing.jsx` and build the explanation.
2. Register it in `index.js`: `mything: { title, short, Component: lazy(() => import('./MyThing.jsx')) }`.
3. Link it from text with `[[concept:mything|link text]]` in `src/data/explainer.js`,
   or add `'mything'` to a stage's `concepts: [...]` list there to show a "Go deeper" chip.
   (Those are content files, not app code; that's the only place outside this folder you may want to touch.)

## What a concept receives
`{ scan, room, close }`
- `scan.images[i]` — keyframe i: `rgb` (data URL), `idMap` (object id per pixel, 320×240), `idIndex` (item id → id value), `depthRaw` (use `S.depthAt(raw, x, y)` → metres), `camPos`, `yaw`
- `scan.frames[i].detections` — `{ label, clipLabel, score, box: [x1,y1,x2,y2], trueId }`
- `scan.items` — ground-truth objects; `scan.voxels` — `{ i, j, k, e (vector), w, label }`; `scan.raw` / `scan.infl` — obstacle grids
- `S` (from `kit.jsx`) — simulation helpers: `embed(label)`, `dot`, `makeCamera(pos, yaw)`, `voxCenter`, `astar`, constants (`IMG_W`, `IMG_H`, `FOV`, `VOXEL`, `CELL`…)

## Helpers in kit.jsx
`useKeyframe`, `FrameCanvas` (draws a keyframe + your overlay, gives pointer events in image pixels), `FramePicker`, `NeedsScan`, `Stat`, `VecBars`.

## Style
Use the existing `c-*` classes (see `.c-` rules in `src/style.css`): `c-grid` (picture + side panel), `c-side`, `c-note`, `c-range`, `c-stat`, `c-chips`.
Perception is simulated for now: say so where it matters ("simulated: real CLIP is 512-d").
