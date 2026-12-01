import { ROOMS } from './data/rooms.js';
import * as S from './sim/sim.js';
import { charPos, live } from './store.js';
export const A_COL = '#f28c28', B_COL = '#3b82f6', C_COL = '#9b5de5';
// World-space anchors for DOM labels (character tags, A/B/C pins)
export function anchorList(s) {
  const out = [];
  if (s.stage === 'overview' && !s.build) for (const r of ROOMS) out.push({ id: 'ch-' + r.id, kind: 'tag', room: r, pos: [r.offset[0] + charPos(r)[0], 2.05, r.offset[1] + charPos(r)[1]] });
  const { scan, retrieval, chip, roomId } = s;
  // Green "Robot" marker above the robot (hidden in nav: we are looking through its camera then)
  if (roomId && !s.build && ['enter', 'scan', 'upload', 'command', 'result'].includes(s.stage)) {
    const r = ROOMS.find(x => x.id === roomId); const rb = live.robot[roomId] || { x: r.dock[0], z: r.dock[1] };
    out.push({ id: 'robot-' + roomId, kind: 'robot', pos: [r.offset[0] + rb.x, (live.beaconTop?.[roomId] ?? 2.1) + 0.02, r.offset[1] + rb.z] }); // right on top of the beacon
  }
  if (scan && retrieval && chip && scan.roomId === roomId && ['command', 'nav'].includes(s.stage)) {
    const r = ROOMS.find(x => x.id === roomId); const [ox, oz] = r.offset; const w = p => [ox + p[0], p[1] + 0.3, oz + p[2]];
    out.push({ id: 'pin-A', kind: 'pin', col: A_COL, letter: 'A', text: chip.a, pos: w(S.voxCenter(scan.voxels[retrieval.chosen])) });
    if (retrieval.idxB.length) { const pts = retrieval.idxB.slice(0, 20).map(i => S.voxCenter(scan.voxels[i])); out.push({ id: 'pin-B', kind: 'pin', col: B_COL, letter: 'B', text: chip.b, pos: w([0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length)) }); }
    out.push({ id: 'pin-C', kind: 'pin', col: C_COL, letter: 'C', text: chip.c, pos: w(S.voxCenter(scan.voxels[retrieval.target])) });
  }
  return out;
}
