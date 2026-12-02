// Sidebar content per stage. Text may link deep-dive overlays with [[concept:ID|text]];
// `concepts: [...]` adds "Go deeper" chips. Concept ids are registered in src/concepts/index.js.
// Sidebar content per stage. Plain objects rendered as headings + paragraphs + facts.
// Model descriptions are drafts to check against the original OWL-ViT, SAM and CLIP papers.
export const EXPLAIN = {
  overview: {
    title: 'OK-Robot in a studio apartment',
    body: [
      'OK-Robot (NYU and AI at Meta, 2024) is a robot that tidies homes using only off-the-shelf models. It was tested in 10 real homes.',
      'Its loop is simple to say: scan the home once, turn the scan into a searchable 3D memory, then answer "move A to B" by finding A, driving there, grabbing it and dropping it at B.',
      'The studio packs a kitchen, living area, bedroom and office into one room. Tap the person to begin. Clutter is what makes the robot fail, and a one-room home has plenty.',
    ],
    facts: [['Success in 10 homes', '58.5%'], ['Success in tidied homes', '82.4%'], ['Training', 'None: off-the-shelf models']],
  },
  build: {
    title: 'Build mode · Does it generalize?',
    body: [
      'OK-Robot is "zero-shot": none of its models were trained on your home. That is the claim worth testing here.',
      'Every object in this catalogue is one of the 200 ScanNet200 classes, the vocabulary OWL-ViT queries with. Structural classes like walls, floors and doors are left out.',
      'Ideas to try: hide a cup behind a box (occlusion), put two similar objects side by side (look-alikes), or squeeze a narrow gap between furniture (navigation). Then scan and give a command.',
      'Tap an item to place it, tap again to drop it. R or the Rotate button turns it. Tap a placed item to move, rotate or delete it.',
    ],
    facts: [['Classes in ScanNet200', '200'], ['Placeable here', '138']],
  },
  enter: {
    title: 'The clutter dial',
    body: [
      'When you are ready, tap the red record button on the phone. Before that, you can change the room: the clutter slider in the profile card (bottom left) goes from organized to truly messy, the shuffle icon rearranges things at the same level, and the house icon opens Build.',
      'The paper found that tidying a home raised success from 58.5% to 82.4%. More objects means more look-alikes, more things hidden behind other things, and narrower paths.',
      'This prototype simulates the models, but tuned so a tidy room succeeds about 80% of the time and a medium one about 60%.',
    ],
  },
  scan: {
    title: 'Step 1 · Recording a 3D video with Record3D',
    body: [
      'OK-Robot does not explore the home on its own. A person walks around with an iPhone running the Record3D app.',
      'Record3D is not a classic 3D scanner that stitches one static room model. It records a "3D video": every frame is a colour image plus a LiDAR depth image, shown live as a colour-coded depth heat map so you can see what is being captured.',
      'Each frame also stores the phone\'s pose (where it was and which way it pointed), from ARKit tracking. Together these are "posed RGB-D frames". When you stop recording, the video is ready immediately: no processing wait.',
      'Building one map out of those frames happens later, on the robot\'s computer. The paper reports a new room takes under a minute to record.',
    ],
    concepts: ['depth'],
    facts: [['Keyframes used here', '24'], ['Image size here', '320 × 240'], ['Per frame', 'RGB + depth + pose'], ['Processing in the app', 'None']],
  },
  upload: {
    title: 'Step 2 · Getting the scan to the robot\'s computer',
    body: [
      'The heavy models run on a workstation with a GPU, not on the phone or the robot.',
      'Demo shortcut: here the phone uploads over SSH with one tap. In the paper, the Record3D file is exported and moved to the server separately.',
    ],
  },
  detect: {
    title: 'Step 3 · OWL-ViT finds objects',
    body: [
      '[[concept:owlvit|OWL-ViT]] (Google, 2022) is an open-vocabulary detector: it finds objects described in text, rather than from a fixed list it was trained on.',
      'It starts from an image–text model in the style of CLIP, built on a [[concept:vit|Vision Transformer]]. Each patch of the image gets a box and an embedding, and each embedding is compared with the text queries. A high match means "this patch is that thing".',
      'Here the queries are the 200 class names from ScanNet200. Each detection is a box, a label and a confidence score. The paper chose OWL-ViT over the Detic detector.',
      'Watch for misses (objects hidden behind others) and swapped labels (mug vs cup). Both get worse with clutter.',
    ],
    concepts: ['vit', 'owlvit'],
  },
  segment: {
    title: 'Step 4 · SAM cuts out each object',
    body: [
      'Boxes are rough: a box around a mug also contains the counter behind it. Segment Anything (Meta, 2023) fixes that.',
      '[[concept:sam|SAM]] is "promptable": you give it a box or a point and it returns the exact outline of the object there. OK-Robot feeds OWL-ViT\'s boxes in as prompts.',
      'The result is a mask: the set of pixels that belong to the object. Only those pixels are used from here on.',
    ],
    concepts: ['sam'],
  },
  embed: {
    title: 'Step 5 · CLIP turns objects into vectors',
    body: [
      '[[concept:clip|CLIP]] (OpenAI, 2021) was trained on image–caption pairs to put matching images and text close together in one vector space.',
      'Each object cut-out goes into CLIP\'s image encoder and comes out as a vector. Later, a command like "mug" goes into CLIP\'s text encoder, and the dot product between the two vectors says how well they match.',
      'This is what makes the memory searchable in plain language. Similar things (mug and cup) end up with similar vectors, which is also why they get confused.',
    ],
    concepts: ['clip', 'vit'],
    facts: [['Vector size here (simulated)', '48'], ['Real CLIP ViT-B', '512']],
  },
  voxel: {
    title: 'Step 6 · Building the VoxelMap',
    body: [
      'Each masked pixel has a depth, and each frame has a pose, so every pixel can be placed in 3D ([[concept:backproj|back-projection]]). The result is a coloured point cloud where each point carries its object\'s CLIP vector.',
      'The space is chopped into 5 cm cubes (voxels). Each voxel keeps a confidence-weighted average of the CLIP vectors that landed in it, so a strong, confident detection outweighs a weak one.',
      'This map is OK-Robot\'s whole memory. It stays fixed after the scan: if someone moves the mug later, the map does not know.',
    ],
    concepts: ['backproj'],
    facts: [['Voxel size', '5 cm'], ['Each voxel stores', 'average CLIP vector + weight']],
  },
  obstacle: {
    title: 'Step 7 · Flattening to an obstacle map',
    body: [
      'For driving, height mostly doesn\'t matter. Voxels between the floor and the robot\'s height are projected down onto a 2D grid of 10 cm cells.',
      'Any cell with something in it is an obstacle. Then every obstacle is grown by 20 cm (inflation), so a path through free cells keeps the robot\'s body clear of furniture.',
      'This grid is what the minimap shows from now on.',
    ],
    concepts: ['astar'],
    facts: [['Grid cell', '10 cm'], ['Safety margin', '20 cm']],
  },
  command: {
    title: 'Step 8 · Asking for something',
    body: [
      'A command names three things: A, the object (orange); B, where it is (blue); C, where it goes (purple).',
      'The text for A goes through [[concept:clip|CLIP]]\'s text encoder and is compared with every voxel by dot product. The best-matching voxel is the robot\'s guess.',
      '"A on B" is treated as "A near B": OK-Robot takes the 10 best voxels for A and the 50 best for B, and picks the A voxel closest to any B voxel. That is how it chooses the right mug when there are two.',
      'Speak the command, or tap a suggestion. Voice is this demo\'s addition: OK-Robot itself takes typed text. Speech-to-text simply turns your words into the same text query.',
      'Check the pins to see what the robot thinks you meant, then send it.',
    ],
  },
  nav: {
    title: 'Step 9 · Driving there',
    body: [
      'First the robot picks where to stand: close enough to reach the object, but not jammed against furniture. The paper scores each free spot with s = s1 + 8·s2 + 8·s3: s1 is the distance to the object, s2 = 40 − min(distance, 40) punishes being closer than 40, and s3 = 1/(distance to the nearest obstacle) within 30. The lowest s wins, so the robot ends up about 40 cm away (units read as cm; the paper prints none).',
      'Then [[concept:astar|A*]] (Hart, Nilsson and Raphael, 1968) searches the grid. Each cell costs f = g + h: the distance travelled so far plus a straight-line estimate of the distance left. As in the paper, s3 is added to every step\'s cost so paths keep off furniture (the weight, 10, is ours; the paper gives none). A* always expands the cell with the lowest f, so it heads toward the goal without missing shorter routes.',
      'Pale cells were considered, darker cells were finished, and the bright line is the final path.',
      'At the object, a fresh head-camera view takes over. AnyGrasp proposes grasps on everything it sees, LangSam keeps those on the right object, and the best by S − θ⁴/10 is used. At the target, the drop height is 0.2 m above the near half of its points. (Grasp scores here are simulated; the selection rules are the paper\'s.)',
    ],
    concepts: ['astar'],
  },
  result: {
    title: 'Why it worked, or didn\'t',
    body: [
      'In the paper, the most common failures were semantic memory retrieval (9.3%: it went for the wrong thing), hard manipulation poses (8.0%) and hardware issues (7.5%).',
      'Try raising the clutter, or shuffle the room after scanning and use the old map, to see the static-memory problem.',
    ],
  },
};
