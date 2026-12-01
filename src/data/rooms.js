// Room definitions. Units: metres. Room-local coords: x in [0,W], z in [0,D], y up.
// Labels follow ScanNet200-style class names (verify exact strings against the official list).
export const ROOM_W = 5, ROOM_D = 4, WALL_H = 2.4;

const F = (label, w, h, d, x, z, color, extra = {}) => ({ label, size: [w, h, d], pos: [x, z], color, ...extra });
const O = (label, w, h, d, color, home, shape = 'box') => ({ label, size: [w, h, d], color, home, shape });

export const ROOMS = [
  {
    id: 'kitchen', profile: { job: 'Home cook & caterer', doing: 'Prepping a dinner order for 12', why: 'Mid-recipe, the counter fills up fast. She needs things moved to the sink without stopping to tidy.', stats: [['Time', 25], ['Tidiness', 30], ['Energy', 60]] }, name: 'Kitchen', offset: [0, 0], floor: '#d9c7a3', wall: '#f3e3b8',
    character: { name: 'Rosa', persona: 'Home cook, always mid-recipe', color: '#e0664f', pos: [2.4, 2.3], yaw: 0 },
    dock: [0.5, 3.5],
    furniture: [
      F('kitchen counter', 2.6, 0.9, 0.6, 1.5, 0.35, '#c9b79a', { surface: true }),
      F('stove', 0.7, 0.9, 0.6, 3.25, 0.35, '#8b8f96', { surface: true }),
      F('sink', 0.8, 0.9, 0.6, 4.1, 0.35, '#b8c4cc', { surface: true, container: true }),
      F('refrigerator', 0.8, 1.9, 0.7, 0.45, 1.3, '#e8eef0'),
      F('table', 1.2, 0.75, 0.8, 3.4, 2.6, '#a8774f', { surface: true }),
      F('chair', 0.45, 0.9, 0.45, 2.6, 2.75, '#7a5236'),
      F('chair', 0.45, 0.9, 0.45, 4.25, 2.55, '#7a5236'),
      F('dish rack', 0.5, 0.3, 0.35, 4.55, 1.4, '#9fb0bb', { surface: true, container: true, onFloor: false, y: 0 }),
    ],
    objects: [
      O('mug', 0.09, 0.1, 0.09, '#f2f2f2', 'kitchen counter', 'cyl'),
      O('cup', 0.08, 0.11, 0.08, '#e6e1ff', 'table', 'cyl'),
      O('bowl', 0.16, 0.07, 0.16, '#f6d8a8', 'table', 'cyl'),
      O('bottle', 0.08, 0.26, 0.08, '#3f8f5f', 'stove', 'cyl'),
      O('pot', 0.26, 0.16, 0.26, '#5d6168', 'stove', 'cyl'),
      O('kettle', 0.18, 0.2, 0.16, '#c84b3c', 'kitchen counter', 'cyl'),
      O('plate', 0.24, 0.03, 0.24, '#ffffff', 'kitchen counter', 'cyl'),
    ],
    extras: ['mug', 'cup', 'bottle', 'bowl', 'paper towel roll', 'plate', 'cup', 'box', 'bag'],
    chips: [
      { a: 'mug', b: 'kitchen counter', c: 'sink' },
      { a: 'bowl', b: 'table', c: 'dish rack' },
      { a: 'bottle', b: 'stove', c: 'kitchen counter' },
    ],
  },
  {
    id: 'living', profile: { job: 'Retired teacher', doing: 'Reading in the armchair', why: 'Bending down to pick things up is hard on his back. The robot fetches and tidies for him.', stats: [['Mobility', 35], ['Tidiness', 55], ['Comfort', 75]] }, name: 'Living room', offset: [5.4, 0], floor: '#b9c9a6', wall: '#dfe8d0',
    character: { name: 'Joe', persona: 'Retiree; the living room doubles as his study corner', color: '#4f7fd9', pos: [2.4, 2.1], yaw: 0 },
    dock: [4.5, 3.5],
    furniture: [
      F('couch', 2.0, 0.8, 0.85, 2.3, 0.5, '#6f86b8', { surface: true }),
      F('coffee table', 1.1, 0.42, 0.6, 2.3, 1.55, '#9a6b45', { surface: true }),
      F('armchair', 0.85, 0.85, 0.85, 0.6, 1.8, '#c98f5a', { surface: true }),
      F('tv stand', 1.4, 0.5, 0.4, 2.3, 3.75, '#5a4636', { surface: true }),
      F('storage bin', 0.5, 0.4, 0.4, 4.5, 1.0, '#e2c35a', { container: true, surface: true }),
      F('bookshelf', 0.9, 1.8, 0.35, 4.6, 2.4, '#8a6a4a', { surface: true }),
    ],
    objects: [
      O('remote', 0.05, 0.03, 0.17, '#222222', 'couch'),
      O('pillow', 0.4, 0.14, 0.4, '#f0c94a', 'couch'),
      O('blanket', 0.5, 0.08, 0.4, '#c25b7a', 'armchair'),
      O('book', 0.16, 0.04, 0.23, '#2f6f8f', 'coffee table'),
      O('bottle', 0.08, 0.24, 0.08, '#4aa0c8', 'coffee table', 'cyl'),
      O('basket', 0.3, 0.2, 0.25, '#b98a4e', 'tv stand'),
    ],
    extras: ['pillow', 'book', 'remote', 'bottle', 'cup', 'blanket', 'box', 'bag', 'book'],
    chips: [
      { a: 'remote', b: 'couch', c: 'coffee table' },
      { a: 'pillow', b: 'floor', c: 'couch' },
      { a: 'blanket', b: 'armchair', c: 'storage bin' },
    ],
  },
  {
    id: 'bedroom', profile: { job: 'Robotics grad student', doing: 'Cramming for a quiz', why: 'No time to tidy before his roommate gets home. Clothes pile up on every surface.', stats: [['Time', 15], ['Tidiness', 20], ['Energy', 30]] }, name: 'Bedroom', offset: [0, 4.4], floor: '#c7b3d1', wall: '#eadcf0',
    character: { name: 'Theo', persona: 'Grad student; tight room, clothes everywhere', color: '#3fa37a', pos: [3.3, 1.9], yaw: 0 },
    dock: [4.5, 3.5],
    furniture: [
      F('bed', 1.5, 0.55, 2.0, 1.0, 1.1, '#7b8fd0', { surface: true }),
      F('nightstand', 0.45, 0.55, 0.4, 2.05, 0.3, '#9a7350', { surface: true }),
      F('laundry hamper', 0.45, 0.6, 0.45, 4.5, 0.5, '#d9d0b8', { container: true, surface: true }),
      F('wardrobe', 1.2, 2.0, 0.6, 3.6, 0.35, '#a88763', {}),
      F('shelf', 0.8, 1.2, 0.3, 4.75, 2.6, '#8a6a4a', { surface: true }),
      F('chair', 0.45, 0.9, 0.45, 1.6, 3.4, '#5d5d6e', { surface: true }),
    ],
    objects: [
      O('clothes', 0.45, 0.08, 0.35, '#d65a5a', 'bed'),
      O('book', 0.16, 0.04, 0.23, '#2f6f8f', 'floor'),
      O('backpack', 0.32, 0.42, 0.2, '#355c7d', 'bed'),
      O('laptop', 0.33, 0.03, 0.23, '#9aa3ad', 'nightstand'),
      O('shoe', 0.12, 0.1, 0.28, '#3a3a3a', 'floor'),
      O('pillow', 0.45, 0.13, 0.32, '#f4f1e8', 'bed'),
    ],
    extras: ['clothes', 'clothes', 'shoe', 'book', 'bottle', 'cup', 'bag', 'towel', 'box'],
    chips: [
      { a: 'clothes', b: 'bed', c: 'laundry hamper' },
      { a: 'book', b: 'floor', c: 'nightstand' },
      { a: 'backpack', b: 'bed', c: 'chair' },
    ],
  },
  {
    id: 'office', profile: { job: 'Freelance designer', doing: 'On a client video call', why: 'She cannot leave the call to clear cups and books off her desk.', stats: [['Focus', 40], ['Tidiness', 45], ['Time', 30]] }, name: 'Home office', offset: [5.4, 4.4], floor: '#a9c0cc', wall: '#d6e4ec',
    character: { name: 'Ada', persona: 'Freelance designer', color: '#d9a13f', pos: [2.2, 2.4], yaw: 0 },
    dock: [0.5, 3.5],
    furniture: [
      F('desk', 1.6, 0.75, 0.75, 2.4, 0.45, '#b48a60', { surface: true }),
      F('office chair', 0.55, 1.0, 0.55, 2.4, 1.25, '#3b3f48', { surface: true }),
      F('bookshelf', 1.0, 1.9, 0.35, 0.3, 1.8, '#7d5e40', { surface: true, rot: Math.PI / 2 }),
      F('file cabinet', 0.45, 0.7, 0.55, 4.6, 0.4, '#8f9aa5', { surface: true }),
      F('trash can', 0.3, 0.4, 0.3, 4.6, 1.3, '#56606b', { container: true }),
      F('monitor', 0.6, 0.4, 0.15, 2.4, 0.2, '#1f2329', { y: 0.75 }),
    ],
    objects: [
      O('keyboard', 0.44, 0.03, 0.14, '#e8e8e8', 'desk'),
      O('cup', 0.08, 0.11, 0.08, '#f6b26b', 'desk', 'cyl'),
      O('book', 0.17, 0.04, 0.24, '#8f2f5f', 'desk'),
      O('headphones', 0.18, 0.08, 0.18, '#222222', 'office chair'),
      O('plant', 0.18, 0.35, 0.18, '#4f9a4f', 'file cabinet', 'cyl'),
      O('mouse', 0.06, 0.03, 0.1, '#cccccc', 'desk'),
    ],
    extras: ['cup', 'mug', 'book', 'book', 'paper', 'bottle', 'box', 'bag', 'headphones'],
    chips: [
      { a: 'cup', b: 'desk', c: 'trash can' },
      { a: 'book', b: 'desk', c: 'bookshelf' },
      { a: 'headphones', b: 'office chair', c: 'desk' },
    ],
  },
];

export const EXTRA_DEFS = {
  mug: [0.09, 0.1, 0.09, '#ffffff', 'cyl'], cup: [0.08, 0.11, 0.08, '#cfe8ff', 'cyl'], bottle: [0.08, 0.25, 0.08, '#6bb38a', 'cyl'],
  bowl: [0.16, 0.07, 0.16, '#ffd9a8', 'cyl'], plate: [0.24, 0.03, 0.24, '#fafafa', 'cyl'], 'paper towel roll': [0.12, 0.25, 0.12, '#ffffff', 'cyl'],
  box: [0.35, 0.25, 0.3, '#c9a46b', 'box'], bag: [0.35, 0.3, 0.15, '#b14f3f', 'box'], pillow: [0.4, 0.13, 0.4, '#e0b84a', 'box'],
  book: [0.16, 0.04, 0.23, '#5a3f8f', 'box'], remote: [0.05, 0.03, 0.17, '#333333', 'box'], blanket: [0.5, 0.08, 0.4, '#8a5ab0', 'box'],
  clothes: [0.45, 0.08, 0.35, '#5a8fd6', 'box'], shoe: [0.12, 0.1, 0.28, '#7a4a2a', 'box'], towel: [0.4, 0.05, 0.3, '#f0e6d0', 'box'],
  paper: [0.21, 0.01, 0.3, '#ffffff', 'box'], headphones: [0.18, 0.08, 0.18, '#444444', 'box'],
};

// [[kind|text]] marks a button name; the chat bubble colours it like the on-screen button.
export const DIALOGUE = {
  kitchen: { hi: "Hi, I'm Rosa. I'm catering dinner for twelve tonight and my counter is already buried. I'd love the robot to clear things to the sink while I cook, but first it has to see this kitchen. Tap the [[rec|red record button]] on my phone and I'll turn around slowly.", cmd: 'The robot is ready and listening. Tap the [[mic|mic]] and tell it what to move, or pick a suggestion.' },
  living: { hi: "Joe here. My back doesn't like bending down anymore, and things always end up on the floor in this room. Let's show the robot around. Tap the [[rec|red record button]] on my phone and I'll do a slow turn.", cmd: 'Right, it is listening. Tap the [[mic|mic]] and tell it what to fetch, or pick a suggestion.' },
  bedroom: { hi: "I'm Theo. Quiz tomorrow, roommate home in an hour, clothes on every surface. If the robot learns this room it could save me. Tap the [[rec|red record button]] on my phone and I'll record it.", cmd: 'OK robot, help me out. Tap the [[mic|mic]] and say what to move, or pick a suggestion.' },
  office: { hi: "I'm Ada. I'm about to jump on a client call and can't leave my desk, but cups and books keep piling up around me. If the robot learns this room, it can tidy while I work. Tap the [[rec|red record button]] on my phone to record the office.", cmd: 'Call starts soon. Tap the [[mic|mic]] and tell the robot what to clear, or pick a suggestion.' },
};
export const SHARED_LINES = {
  scan: "Recording a 3D video now. I'll turn slowly so every corner gets captured.",
  saved: "Done. The 3D video is ready right away, with no processing wait. Tap [[upload|Export & upload]] to send it to the robot's computer.",
  uploading: "Uploading to the robot's computer…",
};
