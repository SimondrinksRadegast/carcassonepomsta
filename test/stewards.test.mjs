import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame, expeditionChoices, finishTurn, place, reserve, skip
} from "../web/rules.mjs";
import { cell } from "../web/board.mjs";
import { networkAt } from "../web/features.mjs";

const tile = (edges, landmark = "woods") => ({ edges: [...edges], landmark });
const road = tile("mcmc");
const cross = tile("cccc", "junction");
const meadow = tile("mmmm");
const village = tile("mmmm", "village");

function setup(...deck) {
  const game = createGame(Math.random, 3, 24, { mode: "stewards" });
  game.board = Object.create(null);
  game.deck = deck;
  return game;
}

function add(game, x, y, tile, player, type = "c", side) {
  const index = cell(x, y);
  game.board[index] = { tile, rotation: 0 };
  if (player !== undefined) game.beacons.push({ player, index, type, side });
}

const choices = game => expeditionChoices(game).map(network => network.id);

test("a rotated junction separates its arms, releases the old owner and retains the new claim", () => {
  const game = setup(tile("ccmc", "junction"), tile("mmmc"), meadow);
  add(game, 0, -1, tile("mmcm"), 1);
  game.rotation = 1;
  assert.equal(place(game, "0,0").score, 2);
  assert.deepEqual(choices(game), ["c1", "c2"]);
  assert.ok(finishTurn(game, "c0").error);
  assert.ok(finishTurn(game, "c").error);
  const event = finishTurn(game, "c1");
  assert.deepEqual(event.bonuses, [{ player: 1, type: "c", points: 2 }]);
  assert.equal(reserve(game, 1), 3);
  assert.equal(reserve(game, 0), 2);
  assert.equal(game.beacons[0].side, 1);
  assert.equal(place(game, "1,0").score, 2);
  assert.deepEqual(choices(game), []);
  assert.equal(finishTurn(game).bonuses[0].player, 0);
  assert.equal(reserve(game, 0), 3);
});

test("roads rejoining outside a crossroads give one choice and score each physical tile once", () => {
  const game = setup(cross, meadow);
  add(game, 0, -1, tile("mccm"));
  add(game, 1, -1, tile("mmcc"));
  add(game, 1, 0, tile("cmmc"));
  place(game, "0,0");
  assert.deepEqual(choices(game), ["c0", "c2", "c3"]);
  assert.deepEqual([...game.pending.networks[0].arms.get("0,0")], [0, 1]);
  const event = finishTurn(game, "c0");
  assert.deepEqual(event.bonuses, [{ player: 0, type: "c", points: 4 }]);
  assert.deepEqual(game.beacons, []);
});

test("a marker on one crossroads arm does not occupy another arm", () => {
  const game = setup(road);
  add(game, 0, 0, cross, 0, "c", 0);
  place(game, "1,0");
  assert.deepEqual(choices(game), ["c"]);
  const event = finishTurn(game, "c");
  assert.deepEqual(event.finalBonuses.map(b => b.points), [1, 2]);
});

test("the village, the two road ends and the joined river are independent", () => {
  const game = setup(tile("mcrc", "village"), meadow);
  add(game, 0, 1, tile("rmmm"), 1, "r");
  place(game, "0,0");
  assert.deepEqual(choices(game), ["v", "c1", "c3"]);
  const event = finishTurn(game, "v");
  assert.deepEqual(event.bonuses, [{ player: 1, type: "r", points: 4 }]);
  assert.equal(networkAt(game, "0,0", "v").openings, 7);
  assert.equal(game.beacons[0].type, "v");
});

test("one tile can complete two villages, including one diagonal, and claim a third", () => {
  const game = setup(village);
  for (let x = -2; x <= 1; x++) {
    for (let y = -2; y <= 1; y++) {
      if (x !== 0 || y !== 0) add(game, x, y, meadow);
    }
  }
  add(game, -1, -1, village, 1, "v");
  add(game, 0, -1, village, 2, "v");
  place(game, "0,0");
  assert.deepEqual(choices(game), ["v"]);
  const event = finishTurn(game, "v");
  assert.equal(event.bonuses.length, 3);
  assert.deepEqual(game.scores, [13, 9, 9]);
  assert.deepEqual(event.finalBonuses, []);
  assert.deepEqual(game.beacons, []);
});

test("a last discard counts the village itself and occupied neighbours exactly once", () => {
  const game = setup(village, tile("rrrr"));
  add(game, 0, 1, meadow);
  add(game, -1, -1, meadow);
  place(game, "0,0");
  finishTurn(game, "v");
  assert.equal(skip(game), true);
  assert.deepEqual(game.history[0].finalBonuses, [{ player: 0, type: "v", points: 3 }]);
  assert.equal(skip(game), false);
  assert.deepEqual(game.scores, [4, 0, 0]);
});

test("a bridge connects opposite exits only and both routes may close on one move", () => {
  const game = setup(tile("rcrc", "bridge"));
  add(game, 0, -1, tile("mmrm"), 1, "r");
  add(game, 0, 1, tile("rmmm"));
  add(game, -1, 0, tile("mcmm"), 2);
  add(game, 1, 0, tile("mmmc"));
  place(game, "0,0");
  assert.deepEqual(choices(game), []);
  const event = finishTurn(game);
  assert.deepEqual(event.bonuses.map(b => b.points), [6, 3]);
  assert.deepEqual(game.scores, [8, 6, 3]);
  assert.deepEqual(game.beacons, []);
});

test("majority after merging rivers scores only the leader, equal leaders both get full points", () => {
  for (const tied of [true, false]) {
    const game = setup(tile("rrrm"), meadow);
    add(game, 0, -1, tile("mmrm"), 0, "r");
    add(game, 1, 0, tile("mmmr"), 1, "r");
    add(game, 0, 1, tile("rmmm"), tied ? undefined : 1, "r");
    place(game, "0,0");
    assert.ok(finishTurn(game, "r").error);
    const event = finishTurn(game);
    assert.deepEqual(event.bonuses.map(b => b.player), tied ? [0, 1] : [1]);
    assert.deepEqual(game.scores, tied ? [14, 8, 0] : [6, 8, 0]);
    assert.deepEqual(game.beacons, []);
  }
});

test("an open river gets one point per tile at the end and is counted once per leader", () => {
  const game = setup(tile("rrrm"));
  add(game, 0, -1, tile("rmrm"), 0, "r");
  add(game, 1, 0, tile("mmmr"), 1, "r");
  add(game, 0, 1, tile("rmmm"), 1, "r");
  place(game, "0,0");
  assert.deepEqual(choices(game), []);
  const event = finishTurn(game);
  assert.deepEqual(event.finalBonuses, [{ player: 1, type: "r", points: 4 }]);
});

test("no fourth marker, even when the new tile would complete immediately", () => {
  const game = setup(tile("mmmc"));
  add(game, 0, 0, tile("mcmm"));
  for (let i = 1; i <= 3; i++) add(game, 0, i, village, 0, "v");
  place(game, "1,0");
  assert.deepEqual(choices(game), []);
  assert.ok(finishTurn(game, "c").error);
});
