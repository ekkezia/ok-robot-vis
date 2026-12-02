// THE STORY — who lives in the studio and what they say. Nothing here is tied to specific furniture:
// lines use placeholders filled from the room at runtime ({name}, {example}, {places}; see fillStory in
// rooms.js), and `goals` are only preferred commands: any whose objects are missing are dropped and the
// rest are generated from whatever objects are in the room (chipsFor in store.js). Swap this file to
// change the story; the apartment (rooms.js) and the pipeline do not need to change.
export const STORY = {
  character: { name: 'Rosa', persona: 'Home cook; her whole life fits in one studio', color: '#e0664f', pos: [3.4, 3.0], yaw: 0 },
  profile: {
    job: 'Home cook & caterer', doing: 'Cooking dinner in her one-room studio',
    why: 'Kitchen, couch, bed and desk share one room, so things drift between them. The robot puts them back while she cooks.',
    stats: [['Time', 25], ['Tidiness', 30], ['Energy', 60]],
  },
  lines: {
    hi: "Hi, I'm {name}. My whole place is one studio, so things drift everywhere: right now {example}. Before the robot can help, it has to see the room. Tap the [[rec|red record button]] on my phone and I'll turn around slowly.",
    cmd: 'Tap the [[mic|mic]] and tell the robot what to move, or pick a suggestion.',
    scan: "Recording a 3D video now. I'll turn slowly so every corner gets captured.",
    saved: 'Done. The 3D video is ready right away, with no processing wait. Tap [[upload|Export & upload]] to send it to the robot\'s computer.',
    uploading: "Uploading to the robot's computer…",
  },
  // Preferred commands (A from B to C). Kept only if A, B and C exist in the room.
  goals: [
    { a: 'mug', b: 'kitchen counter', c: 'sink' },
    { a: 'remote', b: 'couch', c: 'coffee table' },
    { a: 'clothes', b: 'bed', c: 'laundry hamper' },
    { a: 'cup', b: 'desk', c: 'trash can' },
    { a: 'book', b: 'coffee table', c: 'bookshelf' },
  ],
};
