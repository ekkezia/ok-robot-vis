# OK-Robot House (ok-robot-vis)

Interactive explainer of the perception and navigation pipeline in **OK-Robot** (Liu et al., NYU and AI at Meta, 2024), set in a Sims-style house. Built for NYU ROB-GY 6203 Robot Perception (creative project).

v0.1 simulates every model (OWL-ViT, SAM, CLIP) from scene ground truth plus noise. Every stage writes the same data shapes the real pipeline will produce, so real model outputs can replace the simulation later.

## Run
```bash
npm install --legacy-peer-deps
npx vite            # dev server
npx vite build      # single-file build in dist/index.html
```

## Layout
- `src/sim/sim.js` – seeded clutter layout, simulated OWL-ViT detections (ScanNet200 vocabulary) and SAM masks, CLIP-style embeddings, VoxelMap (5 cm), obstacle grid (10 cm, 20 cm inflation), retrieval with "A near B", standing-spot score (simplified, to verify), A*
- `src/data/rooms.js` – room geometry: furniture, objects, character colours and positions, suggestion chips
- `src/data/dialogue.js` – **conversation**: every character and robot line, character names, personas and profile cards (`[[kind|text]]` marks button names)
- `src/data/catalog.js` – Build Mode catalogue from the official ScanNet200 class list
- `src/data/explainer.js` – **explainer**: sidebar text per stage
- `src/Scene.jsx` – 3D house, cameras, Record3D-style capture (RGB, linear depth, object-ID passes), live depth preview, navigation driver, build controller, portraits
- `src/models.jsx`, `src/textures.js` – procedural furniture and textures
- `src/UI.jsx`, `src/App.jsx`, `src/style.css` – interface

## Editing text
Copy lives in its own files so people can edit it in parallel without merge conflicts in the code:
- Dialogue and characters → `src/data/dialogue.js`
- Sidebar explainer → `src/data/explainer.js`

Both are plain data; no React or 3D code needs to change to edit them.

## Open items
- Confirm the paper's standing-spot formula (s = s1 + 8·s2 + 8·s3) units and terms
- Replace simulated perception with real OWL-ViT / SAM / CLIP outputs (needs a GPU)
- Microphone does not work inside the claude.ai artifact viewer; real speech works when hosted elsewhere in Chrome
