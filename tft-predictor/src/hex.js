// Board geometry. The combat board is 8 rows x 7 columns of pointy-top hexes ("odd-r" layout:
// odd rows are shifted half a hex to the right). Team 0 ("you") stands on rows 4-7, team 1 on rows 0-3.
export const ROWS = 8;
export const COLS = 7;
const SQRT3_2 = Math.sqrt(3) / 2;

export const inBounds = (row, col) => row >= 0 && row < ROWS && col >= 0 && col < COLS;
export const hexIndex = (row, col) => row * COLS + col;
export const hexOf = (index) => ({ row: Math.floor(index / COLS), col: index % COLS });

// Axial coordinates for distance math.
const toAxial = (row, col) => ({ q: col - (row - (row & 1)) / 2, r: row });

export function hexDistance(a, b) {
  const p = toAxial(a.row, a.col);
  const s = toAxial(b.row, b.col);
  const dq = p.q - s.q;
  const dr = p.r - s.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

// Centre of a hex in "hex widths", used for straight-line distance, lines and cones.
export function center(h) {
  return { x: h.col + 0.5 * (h.row & 1), y: h.row * SQRT3_2 };
}

export function euclid(a, b) {
  const p = center(a);
  const s = center(b);
  return Math.hypot(p.x - s.x, p.y - s.y);
}

const EVEN_DIRS = [[0, 1], [0, -1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
const ODD_DIRS = [[0, 1], [0, -1], [-1, 0], [-1, 1], [1, 0], [1, 1]];

export function neighbors(h) {
  const dirs = h.row & 1 ? ODD_DIRS : EVEN_DIRS;
  const out = [];
  for (const [dr, dc] of dirs) {
    const row = h.row + dr;
    const col = h.col + dc;
    if (inBounds(row, col)) out.push({ row, col });
  }
  return out;
}

// Precomputed neighbour and distance tables (56 hexes) so the simulator never recomputes them.
export const N_HEX = ROWS * COLS;
export const NEIGHBORS = Array.from({ length: N_HEX }, (_, i) => neighbors(hexOf(i)).map((h) => hexIndex(h.row, h.col)));
export const DIST = Array.from({ length: N_HEX }, (_, i) =>
  Array.from({ length: N_HEX }, (_, j) => hexDistance(hexOf(i), hexOf(j))),
);
export const EUCLID = Array.from({ length: N_HEX }, (_, i) =>
  Array.from({ length: N_HEX }, (_, j) => euclid(hexOf(i), hexOf(j))),
);

// Attack range. Units are not points: the game measures reach from the edge of one unit to the edge
// of the other, which adds about 0.72 of a hex (two unit radii of ~65 world units over a 180-unit hex,
// as in the League engine TFT grew out of). So a unit reaches a hex if it is within `range` hex steps,
// or its centre is within range + 0.72 hex widths. For melee units (range 1) this changes nothing:
// the nearest non-adjacent hexes are 1.73 away. A range-4 caster in a back corner, though, can hit an
// enemy 5 steps away at 4.6 hex widths without walking, which is what happens in game (checked against
// a recorded fight: LeBlanc and Karma stand still).
export const RANGE_SLACK = 0.72;
export const inReach = (a, b, range) => DIST[a][b] <= range || EUCLID[a][b] <= range + RANGE_SLACK;

// Next hex to step to, walking toward `goal` until it is within `range`.
// `blocked` is a Uint8Array over hex indices (1 = can't walk there). Returns `start` if already in
// range, or -1 if no route exists.
// Among the routes that are equally short, it takes the step that heads most directly at the goal,
// so a unit walks in a straight line when it can instead of drifting sideways.
export function firstStepToward(start, goal, range, blocked) {
  if (inReach(start, goal, range)) return start;
  // steps from every hex to the nearest free hex within range of the goal (breadth-first, from the goal side)
  const steps = new Int16Array(N_HEX).fill(-1);
  const queue = new Int16Array(N_HEX);
  let head = 0;
  let tail = 0;
  for (let h = 0; h < N_HEX; h++) {
    if (inReach(h, goal, range) && !blocked[h]) {
      steps[h] = 0;
      queue[tail++] = h;
    }
  }
  while (head < tail) {
    const cur = queue[head++];
    for (const nb of NEIGHBORS[cur]) {
      if (steps[nb] !== -1 || blocked[nb]) continue;
      steps[nb] = steps[cur] + 1;
      queue[tail++] = nb;
    }
  }
  let best = -1;
  for (const nb of NEIGHBORS[start]) {
    if (blocked[nb] || steps[nb] === -1) continue;
    if (best === -1 || steps[nb] < steps[best] || (steps[nb] === steps[best] && EUCLID[nb][goal] < EUCLID[best][goal] - 1e-9)) best = nb;
  }
  return best;
}

// Walking steps from `start` to every hex, moving only through hexes that aren't blocked
// (-1 = can't get there). Used to rank targets by how many steps it really takes to reach them.
export function stepsFrom(start, blocked) {
  const steps = new Int16Array(N_HEX).fill(-1);
  const queue = new Int16Array(N_HEX);
  let head = 0;
  let tail = 0;
  steps[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    for (const nb of NEIGHBORS[cur]) {
      if (steps[nb] !== -1 || blocked[nb]) continue;
      steps[nb] = steps[cur] + 1;
      queue[tail++] = nb;
    }
  }
  return steps;
}

// Number of steps a unit needs to walk before `goal` is in range (ignoring other units).
export const stepsToRange = (from, goal, range) => Math.max(0, DIST[from][goal] - range);

// Hexes whose centres lie within `width` of the ray from `from` through `to` (for line abilities).
export function hexesOnLine(from, to, width = 0.55) {
  const a = center(hexOf(from));
  const b = center(hexOf(to));
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const out = [];
  for (let i = 0; i < N_HEX; i++) {
    if (i === from) continue;
    const c = center(hexOf(i));
    const px = c.x - a.x;
    const py = c.y - a.y;
    const along = px * ux + py * uy;
    if (along <= 0) continue;
    const off = Math.abs(px * uy - py * ux);
    if (off <= width) out.push({ hex: i, along });
  }
  return out.sort((p, q) => p.along - q.along).map((p) => p.hex);
}

// Hexes within `radius` of `from` and within `halfAngle` radians of the direction to `to` (for cones).
export function hexesInCone(from, to, radius = 2, halfAngle = Math.PI / 3 - 0.05) {
  const a = center(hexOf(from));
  const b = center(hexOf(to));
  const dir = Math.atan2(b.y - a.y, b.x - a.x);
  const out = [];
  for (let i = 0; i < N_HEX; i++) {
    if (i === from || DIST[from][i] > radius) continue;
    const c = center(hexOf(i));
    let ang = Math.atan2(c.y - a.y, c.x - a.x) - dir;
    while (ang > Math.PI) ang -= 2 * Math.PI;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    if (Math.abs(ang) <= halfAngle + 1e-9) out.push(i);
  }
  return out;
}

// Mirror a hex from a player's own perspective (row 0 = their back row, row 3 = front row)
// onto the global board for the given team.
export function placeForTeam(team, row, col) {
  if (team === 0) return hexIndex(7 - row, col);
  return hexIndex(row, COLS - 1 - col);
}
