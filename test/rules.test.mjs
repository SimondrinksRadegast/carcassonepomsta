import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame, edgesOf, expeditionChoices, finishTurn, hasMove, inspect, place,
  reserve, rotateCurrent, skip
} from "../web/rules.mjs";

import { cell } from "../web/board.mjs";

const tile = edges => ({ name: edges, edges: [...edges] });

const west = cell(2, 3);
const middle = cell(3, 3);
const east = cell(4, 3);

test("turns the same tile in all four orientations without changing the deck", () => {
  const game = createGame(() => 0.1);
  const tile = game.deck[0];
  for (const expected of ["mmrr", "rmmr", "rrmm", "mrrm"]) {
    assert.equal(rotateCurrent(game, 1), true);
    assert.equal(edgesOf({ tile, rotation: game.rotation }).join(""), expected);
    assert.equal(game.deck[0], tile);
  }
  assert.equal(rotateCurrent(game, -1), true);
  assert.equal(game.rotation, 3);
  assert.equal(tile.edges.join(""), "mrrm");
});

test("checks both touching edges and preserves the orientation on the board", () => {
  const game = createGame(() => 0.1);
  const target = cell(2, 4);
  assert.match(inspect(game, target).error, /Okraje nesedí/);
  rotateCurrent(game, 1);
  assert.deepEqual(inspect(game, target), { score: 2 });
  assert.deepEqual(place(game, target), { score: 2 });
  assert.equal(rotateCurrent(game, -1), false);
  assert.equal(game.board[target].rotation, 1);
  finishTurn(game);
  assert.equal(game.rotation, 0);
  assert.equal(game.board[target].rotation, 1);
});

function line(next, players = 2) {
  const game = createGame(() => 0.1, players);
  game.board = Object.create(null);
  game.board[west] = { tile: tile("mcmm"), rotation: 0 };
  game.board[middle] = { tile: tile("mcmc"), rotation: 0 };
  game.deck = next.map(tile);
  return game;
}

test("refuses a mismatch and keeps the turn pending until the expedition choice", () => {
  const game = line(["mrrm", "mmmm"]);
  const original = JSON.stringify(game);
  assert.ok(place(game, east).error);
  assert.equal(JSON.stringify(game), original);
  game.rotation = 2;
  assert.ok(place(game, east).error);
  game.deck[0] = tile("mcmc");
  assert.equal(place(game, east).score, 2);
  assert.equal(game.player, 0);
  assert.equal(skip(game), false);
  assert.ok(finishTurn(game, "r").error);
  assert.ok(place(game, cell(5, 3)).error);
  assert.equal(finishTurn(game, "c").score, 2);
  assert.equal(game.player, 1);
  assert.equal(reserve(game, 0), 2);
});

test("rewards both expedition owners when another player closes a network", () => {
  const game = line(["mmmc", "mmmm"], 3);
  game.player = 2;
  game.beacons.push({ type: "c", index: west, player: 0 }, { type: "c", index: middle, player: 1 });
  assert.equal(place(game, east).score, 2);
  assert.deepEqual(expeditionChoices(game), []);
  const event = finishTurn(game);
  assert.equal(event.bonuses.length, 2);
  assert.deepEqual(game.scores, [3, 3, 2]);
  assert.deepEqual(game.beacons, []);
  assert.equal(reserve(game, 0), 3);
  assert.equal(game.player, 0);
});

test("scores a merged open network once per owner, after consuming the final tile", () => {
  const game = line(["mcmc"]);
  game.beacons.push({ type: "c", index: west, player: 0 }, { type: "c", index: middle, player: 0 });
  game.player = 1;
  assert.equal(place(game, east).score, 2);
  assert.equal(expeditionChoices(game)[0].cells.size, 3);
  const event = finishTurn(game, "c");
  assert.equal(event.finalBonuses.length, 2);
  assert.deepEqual(game.scores, [1, 3]);
  assert.ok(finishTurn(game).error);
  assert.equal(skip(game), false);
});

test("only the owner's existing marker blocks a new expedition on that network", () => {
  const game = line(["mcmc"]);
  game.beacons.push({ type: "c", index: west, player: 0 });
  place(game, east);
  assert.deepEqual(expeditionChoices(game), []);
  assert.ok(finishTurn(game, "c").error);
  assert.equal(game.beacons.length, 1);
});

test("counts all tiles once when a new tile closes a four-tile loop", () => {
  const game = line(["cmmc", "mmmm"]);
  const north = cell(4, 2);
  const northwest = cell(3, 2);
  delete game.board[west];
  game.board[north] = { tile: tile("mmcc"), rotation: 0 };
  game.board[northwest] = { tile: tile("mccm"), rotation: 0 };
  game.board[middle] = { tile: tile("ccmm"), rotation: 0 };
  game.beacons.push({ type: "c", index: north, player: 0 });
  assert.equal(place(game, east).score, 4);
  assert.deepEqual(finishTurn(game).bonuses, [{ player: 0, type: "c", points: 4 }]);
  assert.deepEqual(game.scores, [8, 0]);
});

test("allows discarding a tile only when all its orientations are impossible", () => {
  const game = line(["rrrr", "mmmm"], 4);
  game.board = Object.create(null);
  game.board[middle] = { tile: tile("mmmm"), rotation: 0 };
  game.player = 3;
  assert.equal(hasMove(game), false);
  assert.equal(skip(game), true);
  assert.equal(game.player, 0);
  assert.equal(skip(game), false);
});
