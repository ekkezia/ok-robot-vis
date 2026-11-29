// Everything the characters and the robot say, plus each character's profile card.
// Writers can edit this file without touching room geometry (rooms.js) or the sidebar (explainer.js).
// [[kind|text]] marks a button name; the chat bubble colours it like the on-screen button.
// Kinds in use: rec, upload, mic, send, build.

// ---- Characters: name, one-line persona, and the profile card (bottom left) ----
// Colours, positions and furniture stay in rooms.js.
export const PEOPLE = {
  kitchen: {
    name: 'Rosa', persona: 'Home cook, always mid-recipe',
    profile: { job: 'Home cook & caterer', doing: 'Prepping a dinner order for 12', why: 'Mid-recipe, the counter fills up fast. She needs things moved to the sink without stopping to tidy.', stats: [['Time', 25], ['Tidiness', 30], ['Energy', 60]] },
  },
  living: {
    name: 'Joe', persona: 'Retiree; the living room doubles as his study corner',
    profile: { job: 'Retired teacher', doing: 'Reading in the armchair', why: 'Bending down to pick things up is hard on his back. The robot fetches and tidies for him.', stats: [['Mobility', 35], ['Tidiness', 55], ['Comfort', 75]] },
  },
  bedroom: {
    name: 'Theo', persona: 'Grad student; tight room, clothes everywhere',
    profile: { job: 'Robotics grad student', doing: 'Cramming for a quiz', why: 'No time to tidy before his roommate gets home. Clothes pile up on every surface.', stats: [['Time', 15], ['Tidiness', 20], ['Energy', 30]] },
  },
  office: {
    name: 'Ada', persona: 'Freelance designer',
    profile: { job: 'Freelance designer', doing: 'On a client video call', why: 'She cannot leave the call to clear cups and books off her desk.', stats: [['Focus', 40], ['Tidiness', 45], ['Time', 30]] },
  },
};

// ---- Per-room lines: hi = greeting before recording, cmd = prompt once the robot is ready ----
export const DIALOGUE = {
  kitchen: { hi: "Hi, I'm Rosa. I'm catering dinner for twelve tonight and my counter is already buried. I'd love the robot to clear things to the sink while I cook, but first it has to see this kitchen. Tap the [[rec|red record button]] on my phone and I'll turn around slowly.", cmd: 'The robot is ready and listening. Tap the [[mic|mic]] and tell it what to move, or pick a suggestion.' },
  living: { hi: "Joe here. My back doesn't like bending down anymore, and things always end up on the floor in this room. Let's show the robot around. Tap the [[rec|red record button]] on my phone and I'll do a slow turn.", cmd: 'Right, it is listening. Tap the [[mic|mic]] and tell it what to fetch, or pick a suggestion.' },
  bedroom: { hi: "I'm Theo. Quiz tomorrow, roommate home in an hour, clothes on every surface. If the robot learns this room it could save me. Tap the [[rec|red record button]] on my phone and I'll record it.", cmd: 'OK robot, help me out. Tap the [[mic|mic]] and say what to move, or pick a suggestion.' },
  office: { hi: "I'm Ada. I'm about to jump on a client call and can't leave my desk, but cups and books keep piling up around me. If the robot learns this room, it can tidy while I work. Tap the [[rec|red record button]] on my phone to record the office.", cmd: 'Call starts soon. Tap the [[mic|mic]] and tell the robot what to clear, or pick a suggestion.' },
};

// ---- Rooms added with the + button in Build mode ----
export const CUSTOM_ROOM = {
  person: {
    name: 'You', persona: 'Testing how OK-Robot generalizes',
    profile: { job: 'Robot tester', doing: 'Designing a room to test the robot', why: 'Build your own layout and see whether OK-Robot still finds things it was never tuned for.', stats: [['Curiosity', 90], ['Tidiness', 50], ['Time', 60]] },
  },
  lines: { hi: 'An empty test room. Add furniture and objects with [[build|Build]] in my card at the bottom left, then tap the [[rec|red record button]] on the phone to record it.', cmd: 'Tap the [[mic|mic]] and tell the robot what to move, or pick a suggestion.' },
};

// ---- Lines every character shares, by stage ----
export const SHARED_LINES = {
  scan: "Recording a 3D video now. I'll turn slowly so every corner gets captured.",
  saved: "Done. The 3D video is ready right away, with no processing wait. Tap [[upload|Export & upload]] to send it to the robot's computer.",
  uploading: "Uploading to the robot's computer…",
  listening: 'Listening…',
  confirmA: a => `The robot thinks A is the highlighted ${a}. If that's right, tap [[send|Send to robot]].`,
  resultOk: 'It did it!',
  resultFail: 'Hmm, that did not go to plan.',
};

// ---- What the robot says while navigating (speaker shown as "Robot") ----
// obj = the object it is looking for, picked = what it actually grabbed, c = destination.
export const ROBOT_LINES = {
  retrieve: ({ obj }) => `Looking up "${obj}" in my voxel memory.`,
  stand: () => 'Choosing where to stand.',
  astar: () => 'Planning a path with A*.',
  drive: () => 'Driving.',
  face: () => 'Turning to face it.',
  grasp: ({ missing, picked }) => (missing ? 'Nothing here to grab…' : `Grasping the ${picked} (skipped in this version).`),
  drop: ({ c }) => `Placing it at the ${c}.`,
  done: () => 'Done.',
};
