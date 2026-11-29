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

// Breadth-first search from `start` to the nearest free hex within `range` of `goal`.
// `blocked` is a Uint8Array over hex indices (1 = occupied). Returns the first step, or -1.
export function firstStepToward(start, goal, range, blocked) {
  if (DIST[start][goal] <= range) return start;
  const prev = new Int16Array(N_HEX).fill(-1);
  const queue = new Int16Array(N_HEX);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  prev[start] = start;
  while (head < tail) {
    const cur = queue[head++];
    for (const nb of NEIGHBORS[cur]) {
      if (prev[nb] !== -1 || blocked[nb]) continue;
      prev[nb] = cur;
      if (DIST[nb][goal] <= range) {
        let step = nb;
        while (prev[step] !== start) step = prev[step];
        return step;
      }
      queue[tail++] = nb;
    }
  }
  return -1;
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
