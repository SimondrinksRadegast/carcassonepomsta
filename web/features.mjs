import { cell, coordinates, neighborAt } from "./board.mjs";

export function edgesOf({ tile, rotation }) {
  return tile.edges.map((_, side) => tile.edges[(side - rotation + 4) % 4]);
}

function separatesRoads(game, key, type) {
  const { landmark } = game.board[key].tile;
  return game.mode === "stewards" && type === "c" &&
    (landmark === "village" || landmark === "junction");
}

function villageAt(game, origin) {
  const [x, y] = coordinates(origin);
  const cells = new Set();
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const key = cell(x + dx, y + dy);
      if (game.board[key]) cells.add(key);
    }
  }
  return { origin, cells, type: "v", id: "v", openings: 9 - cells.size };
}

// A road may enter the same crossroads twice via a loop outside the tile.
// Visit each arm separately, but count the physical tile just once for points.
export function networkAt(game, origin, type, side) {
  if (type === "v") return villageAt(game, origin);
  const cells = new Set();
  const arms = new Map();
  const queue = [[origin, side]];
  let openings = 0;
  for (const [key, incoming] of queue) {
    const split = separatesRoads(game, key, type);
    if (split) {
      if (!arms.has(key)) arms.set(key, new Set());
      if (arms.get(key).has(incoming)) continue;
      arms.get(key).add(incoming);
    } else if (cells.has(key)) continue;
    cells.add(key);
    for (const [exit, edge] of edgesOf(game.board[key]).entries()) {
      if (edge !== type || (split && incoming !== exit)) continue;
      const adjacent = neighborAt(key, exit);
      if (!game.board[adjacent]) openings++;
      else queue.push([adjacent, (exit + 2) % 4]);
    }
  }
  const network = { origin, type, cells, arms, openings, id: type };
  if (arms.has(origin)) {
    network.side = side;
    network.id += side;
  }
  return network;
}

export function markersOn(game, network) {
  return game.beacons.filter(marker => {
    if (marker.type !== network.type) return false;
    if (marker.type === "v") return marker.index === network.origin;
    const arms = network.arms.get(marker.index);
    return arms ? arms.has(marker.side) : network.cells.has(marker.index);
  });
}

export function networksAtPlacement(game, key) {
  const entry = game.board[key];
  const networks = [];
  if (game.mode === "stewards" && entry.tile.landmark === "village") {
    networks.push(villageAt(game, key));
  }
  const edges = edgesOf(entry);
  if (edges.includes("r")) networks.push(networkAt(game, key, "r"));
  if (separatesRoads(game, key, "c")) {
    for (const [side, edge] of edges.entries()) {
      if (edge !== "c" || networks.some(n => n.arms?.get(key)?.has(side))) continue;
      networks.push(networkAt(game, key, "c", side));
    }
  } else if (edges.includes("c")) networks.push(networkAt(game, key, "c"));
  return networks;
}

// An adjacent placement can complete several villages including diagonals.
// Those villages may score but may never be claimed on this turn.
export function nearbyVillages(game, key) {
  return game.beacons.filter(marker => marker.type === "v" && marker.index !== key)
    .map(marker => villageAt(game, marker.index))
    .filter(network => network.cells.has(key));
}

export function pointsFor(game, network, final = false) {
  const size = network.cells.size;
  if (game.mode === "stewards") return network.type === "r" && !final ? 2 * size : size;
  return final ? Math.floor(size / 3) : 2 + Math.floor(size / 2);
}

export function owners(game, markers) {
  const counts = new Map();
  for (const { player } of markers) counts.set(player, (counts.get(player) ?? 0) + 1);
  const players = [...counts.keys()];
  if (game.mode !== "stewards") return players;
  const best = Math.max(...counts.values());
  return players.filter(player => counts.get(player) === best);
}

// Group markers once for both the live overview and final settlement.
export function markedNetworks(game) {
  const groups = [];
  const counted = new Set();
  for (const marker of game.beacons) {
    if (counted.has(marker)) continue;
    const network = networkAt(game, marker.index, marker.type, marker.side);
    const markers = markersOn(game, network);
    markers.forEach(item => counted.add(item));
    groups.push({ network, markers });
  }
  return groups;
}
