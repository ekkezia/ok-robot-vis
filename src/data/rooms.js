import { STORY } from './story.js';
// Room definitions. Units: metres. Room-local coords: x in [0,W], z in [0,D], y up.
// Labels follow ScanNet200-style class names (verify exact strings against the official list).
export const ROOM_W = 7, ROOM_D = 5.5, WALL_H = 2.4; // one studio apartment (≈ 38 m²)

const F = (label, w, h, d, x, z, color, extra = {}) => ({ label, size: [w, h, d], pos: [x, z], color, ...extra });
const O = (label, w, h, d, color, home, shape = 'box') => ({ label, size: [w, h, d], color, home, shape });

// ---------------------------------------------------------------------------------------------
// THE APARTMENT (layout only, no story). One open-plan studio that holds every function the old
// four rooms had: kitchen + dining (back left), office (back right), living area (front left),
// sleeping area (front right). The middle is kept clear so the robot can drive between zones.
// Swap furniture / objects freely: suggested commands and dialogue are built from what is here.
// ---------------------------------------------------------------------------------------------
export const STUDIO = {
  id: 'studio', name: 'Studio apartment', offset: [0, 0], floor: '#d6c4a2', wall: '#f1e6cf', floorKind: 'planks', wallKind: 'plain',
  dock: [4.3, 2.4],
  furniture: [
    // kitchen + dining
    F('refrigerator', 0.8, 1.9, 0.7, 0.45, 0.4, '#e8eef0'),
    F('kitchen counter', 1.8, 0.9, 0.6, 1.8, 0.35, '#c9b79a', { surface: true }),
    F('stove', 0.7, 0.9, 0.6, 3.05, 0.35, '#8b8f96', { surface: true }),
    F('sink', 0.8, 0.9, 0.6, 3.8, 0.35, '#b8c4cc', { surface: true, container: true }),
    F('table', 1.2, 0.75, 0.8, 2.4, 1.75, '#a8774f', { surface: true }),
    F('chair', 0.45, 0.9, 0.45, 2.4, 2.45, '#7a5236'),
    // office
    F('desk', 1.4, 0.75, 0.7, 5.3, 0.4, '#b48a60', { surface: true }),
    F('monitor', 0.6, 0.4, 0.15, 5.3, 0.2, '#1f2329', { y: 0.75 }),
    F('office chair', 0.55, 1.0, 0.55, 5.3, 1.15, '#3b3f48', { surface: true }),
    F('file cabinet', 0.45, 0.7, 0.55, 6.5, 0.35, '#8f9aa5', { surface: true }),
    F('trash can', 0.3, 0.4, 0.3, 6.6, 1.0, '#56606b', { container: true }),
    F('bookshelf', 1.0, 1.9, 0.35, 6.8, 2.1, '#7d5e40', { surface: true, rot: Math.PI / 2 }),
    // living area
    F('couch', 2.0, 0.8, 0.85, 1.5, 5.0, '#6f86b8', { surface: true }),
    F('coffee table', 1.1, 0.42, 0.6, 1.5, 3.95, '#9a6b45', { surface: true }),
    F('armchair', 0.85, 0.85, 0.85, 3.2, 4.8, '#c98f5a', { surface: true }),
    F('tv stand', 1.4, 0.5, 0.4, 0.25, 3.0, '#5a4636', { surface: true, rot: Math.PI / 2 }),
    F('storage bin', 0.5, 0.4, 0.4, 4.05, 5.2, '#e2c35a', { container: true, surface: true }),
    // sleeping area
    F('bed', 1.5, 0.55, 2.0, 5.9, 4.4, '#7b8fd0', { surface: true }),
    F('nightstand', 0.45, 0.55, 0.4, 4.85, 5.2, '#9a7350', { surface: true }),
    F('laundry hamper', 0.45, 0.6, 0.45, 6.7, 2.95, '#d9d0b8', { container: true, surface: true }),
  ],
  objects: [
    O('mug', 0.09, 0.1, 0.09, '#f2f2f2', 'kitchen counter', 'cyl'),
    O('kettle', 0.18, 0.2, 0.16, '#c84b3c', 'kitchen counter', 'cyl'),
    O('plate', 0.24, 0.03, 0.24, '#ffffff', 'kitchen counter', 'cyl'),
    O('pot', 0.26, 0.16, 0.26, '#5d6168', 'stove', 'cyl'),
    O('bowl', 0.16, 0.07, 0.16, '#f6d8a8', 'table', 'cyl'),
    O('cup', 0.08, 0.11, 0.08, '#e6e1ff', 'table', 'cyl'),
    O('keyboard', 0.44, 0.03, 0.14, '#e8e8e8', 'desk'),
    O('mouse', 0.06, 0.03, 0.1, '#cccccc', 'desk'),
    O('cup', 0.08, 0.11, 0.08, '#f6b26b', 'desk', 'cyl'),
    O('headphones', 0.18, 0.08, 0.18, '#222222', 'office chair'),
    O('plant', 0.18, 0.35, 0.18, '#4f9a4f', 'file cabinet', 'cyl'),
    O('remote', 0.05, 0.03, 0.17, '#222222', 'couch'),
    O('pillow', 0.4, 0.14, 0.4, '#f0c94a', 'couch'),
    O('book', 0.16, 0.04, 0.23, '#2f6f8f', 'coffee table'),
    O('blanket', 0.5, 0.08, 0.4, '#c25b7a', 'armchair'),
    O('clothes', 0.45, 0.08, 0.35, '#d65a5a', 'bed'),
    O('backpack', 0.32, 0.42, 0.2, '#355c7d', 'bed'),
    O('laptop', 0.33, 0.03, 0.23, '#9aa3ad', 'nightstand'),
    O('shoe', 0.12, 0.1, 0.28, '#3a3a3a', 'floor'),
  ],
  extras: ['mug', 'cup', 'bottle', 'bowl', 'book', 'book', 'clothes', 'shoe', 'paper', 'box', 'bag', 'pillow', 'towel', 'headphones'],
};

// The story (character, profile, lines, preferred commands) lives in story.js and is merged in here.
export const ROOMS = [{ ...STUDIO, profile: STORY.profile, character: { ...STORY.character }, chips: STORY.goals }];

export const EXTRA_DEFS = {
  mug: [0.09, 0.1, 0.09, '#ffffff', 'cyl'], cup: [0.08, 0.11, 0.08, '#cfe8ff', 'cyl'], bottle: [0.08, 0.25, 0.08, '#6bb38a', 'cyl'],
  bowl: [0.16, 0.07, 0.16, '#ffd9a8', 'cyl'], plate: [0.24, 0.03, 0.24, '#fafafa', 'cyl'], 'paper towel roll': [0.12, 0.25, 0.12, '#ffffff', 'cyl'],
  box: [0.35, 0.25, 0.3, '#c9a46b', 'box'], bag: [0.35, 0.3, 0.15, '#b14f3f', 'box'], pillow: [0.4, 0.13, 0.4, '#e0b84a', 'box'],
  book: [0.16, 0.04, 0.23, '#5a3f8f', 'box'], remote: [0.05, 0.03, 0.17, '#333333', 'box'], blanket: [0.5, 0.08, 0.4, '#8a5ab0', 'box'],
  clothes: [0.45, 0.08, 0.35, '#5a8fd6', 'box'], shoe: [0.12, 0.1, 0.28, '#7a4a2a', 'box'], towel: [0.4, 0.05, 0.3, '#f0e6d0', 'box'],
  paper: [0.21, 0.01, 0.3, '#ffffff', 'box'], headphones: [0.18, 0.08, 0.18, '#444444', 'box'],
};

// [[kind|text]] marks a button name; the chat bubble colours it like the on-screen button.
// Lines come from story.js; {name}, {example} etc. are filled in by fillStory() from the room as it is.
export const DIALOGUE = { [STUDIO.id]: { hi: STORY.lines.hi, cmd: STORY.lines.cmd } };
export const SHARED_LINES = { scan: STORY.lines.scan, saved: STORY.lines.saved, uploading: STORY.lines.uploading };

// Fill story placeholders from the live room: {name}, {example} ("the remote is on the couch"), {places}.
export function fillStory(text, room, chips = [], items = []) {
  const c = chips[0]; const at = c && c.b; // chips already carry where A really is (chipsFor)
  const example = c ? `the ${c.a} is ${at === 'floor' ? 'on the floor' : `on the ${at}`}` : 'nothing is where it should be';
  const places = [...new Set((room?.furniture || []).filter(f => f.surface).map(f => f.label))].slice(0, 4).join(', ');
  return String(text).replace(/\{name\}/g, room?.character?.name || 'I').replace(/\{example\}/g, example).replace(/\{places\}/g, places);
}
