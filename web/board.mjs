// Stable keys keep markers and pending moves valid when the map grows west or north.
export const cell = (x, y) => x + "," + y;
export const coordinates = key => key.split(",").map(Number);
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function validCell(key) {
  if (typeof key !== "string") return false;
  const [x, y] = coordinates(key);
  return cell(x, y) === key && Number.isSafeInteger(x) && Number.isSafeInteger(y);
}

export function neighborAt(key, side) {
  const [x, y] = coordinates(key);
  const [dx, dy] = directions[side];
  return cell(x + dx, y + dy);
}

// All legal placements must be on this frontier, even on a long, narrow map.
export function frontier(board) {
  const empty = new Set();
  for (const key of Object.keys(board)) {
    for (let side = 0; side < 4; side++) {
      const neighbor = neighborAt(key, side);
      if (!board[neighbor]) empty.add(neighbor);
    }
  }
  return empty;
}

export function bounds(keys) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const key of keys) {
    const [x, y] = coordinates(key);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { left, right, top, bottom };
}
