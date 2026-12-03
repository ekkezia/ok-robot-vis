// A*: expand the cell with the lowest f = g (cost so far) + h (estimate to the goal).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Stat } from './kit.jsx';

const W = 26, H = 16;
const START = [2, 8], GOAL = [23, 8];
function defaultWalls() { const w = new Set(); for (let y = 2; y < 14; y++) w.add(`12,${y}`); for (let x = 6; x < 12; x++) w.add(`${x},3`); for (let x = 13; x < 19; x++) w.add(`${x},12`); return w; }
function solve(walls, mode) {
  const H0 = { astar: 1, dijkstra: 0, greedy: 4 }[mode]; const h = (x, y) => H0 * Math.hypot(x - GOAL[0], y - GOAL[1]);
  const g = {}, came = {}, closed = new Set(), order = []; const k0 = START.join(','); g[k0] = 0; const open = [[h(...START), ...START]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [, x, y] = open.shift(); const k = `${x},${y}`; if (closed.has(k)) continue; closed.add(k); order.push([x, y, g[k], h(x, y)]);
    if (x === GOAL[0] && y === GOAL[1]) { const path = []; let c = k; while (c) { path.push(c.split(',').map(Number)); c = came[c]; } return { order, path: path.reverse() }; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const X = x + dx, Y = y + dy, K = `${X},${Y}`; if (X < 0 || Y < 0 || X >= W || Y >= H || walls.has(K)) continue; if (dx && dy && (walls.has(`${x + dx},${y}`) || walls.has(`${x},${y + dy}`))) continue;
      const ng = g[k] + Math.hypot(dx, dy); if (g[K] === undefined || ng < g[K]) { g[K] = ng; came[K] = k; open.push([ng + h(X, Y), X, Y]); }
    }
  }
  return { order, path: null };
}
export default function AStar() {
  const [walls, setWalls] = useState(defaultWalls); const [mode, setMode] = useState('astar'); const [step, setStep] = useState(0); const [play, setPlay] = useState(true); const [hover, setHover] = useState(null); const painting = useRef(null);
  const res = useMemo(() => solve(walls, mode), [walls, mode]);
  useEffect(() => { setStep(0); setPlay(true); }, [res]);
  useEffect(() => { if (!play) return; const t = setInterval(() => setStep(s => (s >= res.order.length ? (setPlay(false), s) : s + 2)), 30); return () => clearInterval(t); }, [play, res]);
  const shown = new Map(res.order.slice(0, step).map(([x, y, g, h], i) => [`${x},${y}`, { g, h, i }]));
  const done = step >= res.order.length; const onPath = new Set(done && res.path ? res.path.map(p => p.join(',')) : []);
  const toggle = (k, add) => setWalls(w => { const n = new Set(w); add ? n.add(k) : n.delete(k); return n; });
  const hv = hover && shown.get(hover);
  return (
    <div>
      <p>A* finds the shortest path between two cells on a grid. It keeps a list of cells waiting to be explored and always expands the one with the lowest estimated total cost, <b>f = g + h</b>, where <b>g</b> is the distance travelled from the start and <b>h</b> is a straight-line estimate of the distance left to the goal. Because h never overestimates the true distance, the first path A* completes is the shortest one. Because h pulls the search toward the goal, A* explores far fewer cells than a search that spreads out evenly.</p>
      <p>Setting h to zero turns A* into Dijkstra's algorithm, which spreads out evenly in every direction. Weighting h heavily (greedy search) reaches the goal sooner but can return a longer route. OK-Robot runs A* on its 2D navigation map and adds a cost for passing close to obstacles, so its paths keep away from furniture.</p>
      <p>Below, drag on the grid to draw or erase walls and compare the three modes. Green marks the start (the robot) and purple the goal (its standing spot). Light cells have been explored, darker cells were expanded most recently, and orange cells form the final path. Hover over a cell to see its g, h and f.</p>
      <div className="c-astar" style={{ gridTemplateColumns: `repeat(${W}, 1fr)` }} onPointerUp={() => (painting.current = null)} onPointerLeave={() => (painting.current = null)}>
          {Array.from({ length: W * H }, (_, i) => { const x = i % W, y = Math.floor(i / W), k = `${x},${y}`; const isS = x === START[0] && y === START[1], isG = x === GOAL[0] && y === GOAL[1]; const c = shown.get(k);
            const cls = isS ? 'start' : isG ? 'goal' : walls.has(k) ? 'wall' : onPath.has(k) ? 'path' : c ? (c.i > step - 30 ? 'front' : 'closed') : '';
            return <i key={k} className={cls} onPointerDown={() => { if (isS || isG) return; painting.current = !walls.has(k); toggle(k, painting.current); }} onPointerEnter={() => { setHover(k); if (painting.current !== null && !isS && !isG) toggle(k, painting.current); }} />; })}
      </div>
      <div className="c-chips">{[['astar', 'A* (h = distance)'], ['dijkstra', 'Dijkstra (h = 0)'], ['greedy', 'Greedy (h × 4)']].map(([k, l]) => <button key={k} className={k === mode ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>)}</div>
      <Stat k="Cells expanded" v={`${Math.min(step, res.order.length)} / ${res.order.length}`} />
      <Stat k="Path length" v={res.path ? `${(res.path.length - 1)} steps` : done ? 'no path' : '…'} />
      {hv && <Stat k={`Cell ${hover}`} v={`g ${hv.g.toFixed(1)} + h ${hv.h.toFixed(1)} = f ${(hv.g + hv.h).toFixed(1)}`} />}
      <div className="c-chips"><button onClick={() => { setStep(0); setPlay(true); }}>Replay</button><button onClick={() => setWalls(new Set())}>Clear walls</button><button onClick={() => setWalls(defaultWalls())}>Reset</button></div>
    </div>
  );
}
