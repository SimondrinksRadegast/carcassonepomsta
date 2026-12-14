import { start, bend, stream, pack } from "./tiles.mjs";
import { cell, frontier, neighborAt, validCell } from "./board.mjs";

export const LENGTHS = [24, 72, 144, 288];
export const BEACONS = 3;
export function createGame(random = Math.random, players = 2, length = 72, { names = [], goal = 0 } = {}) {
  if (!Number.isInteger(players) || players < 2 || players > 4) throw new RangeError("Neplatný počet hráčů.");
  if (!Number.isInteger(goal) || goal < 0 || goal > 999) throw new RangeError("Neplatný bodový cíl.");
  if (!LENGTHS.includes(length)) throw new RangeError("Neplatná délka partie.");
  const board = Object.create(null);
  board[cell(3, 3)] = { tile: start, rotation: 0 };
  board[cell(2, 3)] = { tile: bend, rotation: 0 };
  board[cell(4, 3)] = { tile: bend, rotation: 3 };
  board[cell(3, 4)] = { tile: stream, rotation: 0 };
  const deck = Array.from({ length: length / pack.length }, () => pack).flat();
  deck.shift(); // Keep one introductory bend aside until after shuffling.
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  deck.unshift(pack[0]);
  return {
    names: Array.from({ length: players }, (_, i) => names[i]?.trim() || "Hráč " + (i + 1)),
    goal, goalReached: false,
    board, deck, length, rotation: 0, player: 0, scores: Array(players).fill(0),
    last: null, pending: null, beacons: [], history: []
  };
}

export function edgesOf({ tile, rotation }) {
  return tile.edges.map((_, side) => tile.edges[(side - rotation + 4) % 4]);
}

export function rotateCurrent(game, direction) {
  if (!game.deck.length || game.pending) return false;
  game.rotation = (game.rotation + direction + 4) % 4;
  return true;
}

export function inspect(game, index, rotation = game.rotation) {
  if (game.pending) return { error: "Nejdřív dokonči tah." };
  if (!game.deck.length) return { error: "Partie už skončila." };
  if (!validCell(index)) {
    return { error: "Neplatné souřadnice pole." };
  }
  if (game.board[index]) return { error: "Tady už dílek leží." };
  const edges = edgesOf({ tile: game.deck[0], rotation });
  let score = 0;
  for (const [side, edge] of edges.entries()) {
    const neighbor = game.board[neighborAt(index, side)];
    if (!neighbor) continue;
    if (edge !== edgesOf(neighbor)[(side + 2) % 4]) {
      return { error: "Okraje nesedí. Otoč dílek nebo zkus jiné pole." };
    }
    score += edge === "m" ? 1 : 2;
  }
  return score ? { score } : { error: "Dílek musí sdílet stranu s mapou." };
}

export function hasMove(game) {
  if (game.pending || !game.deck.length) return false;
  for (const key of frontier(game.board)) {
    if ([0, 1, 2, 3].some(rotation => !inspect(game, key, rotation).error)) return true;
  }
  return false;
}

function networkAt(game, origin, type) {
  const cells = new Set([origin]);
  let openings = 0;
  for (const index of cells) {
    for (const [side, edge] of edgesOf(game.board[index]).entries()) {
      if (edge !== type) continue;
      const neighbor = neighborAt(index, side);
      const entry = game.board[neighbor];
      if (entry && edgesOf(entry)[(side + 2) % 4] === type) cells.add(neighbor);
      else openings++;
    }
  }
  return { type, cells, openings };
}

function markersOn(game, network) {
  return game.beacons.filter(marker =>
    marker.type === network.type && network.cells.has(marker.index));
}

export function reserve(game, player) {
  return BEACONS - game.beacons.filter(marker => marker.player === player).length;
}

export function expeditionChoices(game) {
  if (!game.pending || !reserve(game, game.player)) return [];
  return game.pending.networks.filter(network => network.openings &&
    !markersOn(game, network).some(marker => marker.player === game.player));
}

function award(game, network, markers, final = false) {
  const points = final ? Math.floor(network.cells.size / 3) : 2 + Math.floor(network.cells.size / 2);
  if (!points) return [];
  return [...new Set(markers.map(marker => marker.player))].map(player => {
    game.scores[player] += points;
    return { player, type: network.type, points };
  });
}

function advance(game) {
  game.deck.shift();
  game.rotation = 0;
  const next = (game.player + 1) % game.scores.length;
  if (game.goal && game.scores.some(score => score >= game.goal)) game.goalReached = true;
  if (game.goalReached && next === 0) game.deck.length = 0;
  if (game.deck.length) {
    game.player = next;
    return [];
  }
  const bonuses = [];
  const counted = new Set();
  for (const marker of game.beacons) {
    if (counted.has(marker)) continue;
    const network = networkAt(game, marker.index, marker.type);
    const markers = markersOn(game, network);
    markers.forEach(item => counted.add(item));
    bonuses.push(...award(game, network, markers, true));
  }
  return bonuses;
}

export function place(game, index) {
  const result = inspect(game, index);
  if (result.error) return result;
  const entry = { tile: game.deck[0], rotation: game.rotation };
  game.board[index] = entry;
  game.last = index;
  const networks = ["r", "c"].filter(type => entry.tile.edges.includes(type))
    .map(type => networkAt(game, index, type));
  game.pending = { index, score: result.score, networks };
  return result;
}

export function finishTurn(game, type = null) {
  const pending = game.pending;
  if (!pending) return { error: "Nejdřív polož dílek." };
  if (type !== null && !expeditionChoices(game).some(network => network.type === type)) {
    return { error: "Sem značku umístit nemůžeš." };
  }
  const player = game.player;
  if (type !== null) game.beacons.push({ index: pending.index, type, player });
  game.scores[player] += pending.score;
  const bonuses = [];
  for (const network of pending.networks) {
    if (network.openings) continue;
    const markers = markersOn(game, network);
    bonuses.push(...award(game, network, markers));
    game.beacons = game.beacons.filter(marker => !markers.includes(marker));
  }
  game.pending = null;
  const finalBonuses = advance(game);
  const event = { player, score: pending.score, bonuses, finalBonuses };
  game.history.unshift(event);
  return event;
}

export function skip(game) {
  if (game.pending || !game.deck.length || hasMove(game)) return false;
  const event = { player: game.player, score: 0, skipped: true, bonuses: [], finalBonuses: advance(game) };
  game.history.unshift(event);
  return true;
}
