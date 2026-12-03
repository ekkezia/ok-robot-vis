# OK-Robot House (ok-robot-vis)

Interactive explainer of the perception and navigation pipeline in **OK-Robot** (Liu et al., NYU and AI at Meta, 2024), set in a Sims-style house. Built for NYU ROB-GY 6203 Robot Perception (creative project).

v0.1 simulates every model (OWL-ViT, SAM, CLIP) from scene ground truth plus noise. Every stage writes the same data shapes the real pipeline will produce, so real model outputs can replace the simulation later.

## Run
```bash
npm install --legacy-peer-deps
npm run dev         # dev server
npm run build       # single-file build in dist/index.html
npm run preview     # serve the built file locally
```

## Layout
- `src/sim/sim.js` – seeded clutter layout, simulated OWL-ViT detections (ScanNet200 vocabulary) and SAM masks, CLIP-style embeddings, VoxelMap (5 cm), obstacle grid (10 cm, 20 cm inflation), retrieval with "A near B", standing-spot score (simplified, to verify), A*
- `src/data/rooms.js` – rooms, characters, profiles, dialogue (`[[kind|text]]` marks button names)
- `src/data/catalog.js` – Build Mode catalogue from the official ScanNet200 class list
- `src/data/explainer.js` – sidebar text per stage
- `src/Scene.jsx` – 3D house, cameras, Record3D-style capture (RGB, linear depth, object-ID passes), live depth preview, navigation driver, build controller, portraits
- `src/models.jsx`, `src/textures.js` – procedural furniture and textures
- `src/UI.jsx`, `src/App.jsx`, `src/style.css` – interface

<!-- ## Open items
- Confirm the paper's standing-spot formula (s = s1 + 8·s2 + 8·s3) units and terms
- Replace simulated perception with real OWL-ViT / SAM / CLIP outputs (needs a GPU)
- Microphone does not work inside the claude.ai artifact viewer; real speech works when hosted elsewhere in Chrome -->

<!--
## Overlay cards (src/data/overlays.js)

Arya's cards float over the stage (screens ≥ 1024 px wide), next to the components they explain, with a leader line from each pin card to its element. Under 1024 px they fall back to the explainer sheet. Only `src/data/overlays.js` needs editing; `src/OverlayCards.jsx` renders it. See `docs/HANDOVER.md` for the layout rules.

- **Scene keys:** stages (`overview`, `enter`, `scan`, `command`, `result`), server steps (`detect` … `obstacle`), nav phases (`nav.retrieve`, `nav.stand`, `nav.astar`, `nav.drive`, `nav.grasp`, `nav.drop`). The scan's second beat (`saved`) shows after recording stops, through the upload.
- **Beats:** paged with ‹ › in the floating "Up close" control (top right). `scan`, `nav.grasp` and `nav.drop` follow the animation instead (grasp beats map to look / propose / mask / pick / approach in order).
- **Math:** `tex` is rendered by KaTeX as MathML (no fonts bundled).
- **Captions:** `{A}`, `{B}`, `{C}` become the current command's words. The storyboard's `'remote'` / `"remote"` is swapped for the live query too.
- **Pins:** hovering a pin card outlines the element(s) with a matching `data-anchor` (clutter, phone, phone-depth, phone-caption, box, label, swaps, mask, crop, voxel, confidence, margin, chip, minimap, pinA, pinB, pinC, stand, object, resultcard, robot). `pinA/pinB/pinC` match the 3D pins in the live view first, then the minimap.
- **Readout fields filled by the sim:** scan `k dmin dmax n w h` · detect/segment `label score x1 y1 x2 y2 cos mask_px box_px` (top box in the frame on screen) · embed `d label sim` · voxel `i j k n w label` (strongest voxel) · nav.retrieve `score` · nav.stand `d dobs s` · nav.astar `len expanded` · nav.grasp `S theta final` · nav.drop `xm ym zmax`. Unknown fields show "—". Values from simulated vectors or scores are marked "(sim.)".
-->
<!-- ## Content recap
`npm run recap` writes `docs/explainer.json` and `docs/overlays.json`: every sidebar section and overlay card in one place, with the interactive parts listed. Generated: edit the source files, not these. -->
