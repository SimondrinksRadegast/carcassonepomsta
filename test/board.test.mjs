import assert from "node:assert/strict";
import test from "node:test";
import { cell, coordinates, frontier, bounds, neighborAt } from "../web/board.mjs";
import { createGame, finishTurn, hasMove, inspect, LENGTHS, place } from "../web/rules.mjs";

test("length controls the pile, not the board", () => {
  for (const length of LENGTHS) {
    const game = createGame(Math.random, 2, length);
    assert.equal(game.deck.length, length);
    assert.equal(Object.keys(game.board).length, 4);
    assert.ok(hasMove(game));
  }
  assert.throws(() => createGame(Math.random, 3, 73), RangeError);
});

test("placements extend in all directions without wrapping or moving an expedition", () => {
  const game = createGame();
  const start = cell(0, 0);
  const road = { edges: [..."cccc"] };
  game.board = { [start]: { tile: road, rotation: 0 } };
  game.deck = Array(401).fill(road);
  game.beacons.push({ index: start, player: 0, type: "c" });
  for (let side = 0; side < 4; side++) {
    let key = start;
    for (let step = 0; step < 100; step++) {
      key = neighborAt(key, side);
      assert.equal(place(game, key).score, 2);
      finishTurn(game);
    }
  }
  assert.deepEqual(coordinates(game.last), [-100, 0]);
  assert.equal(game.beacons[0].index, start);
  assert.equal(Object.keys(game.board).length, 401);
  assert.deepEqual(bounds(frontier(game.board)), { left: -101, right: 101, top: -101, bottom: 101 });
  assert.equal(frontier(game.board).size, 800);
  assert.ok(hasMove(game));
});

test("invalid, isolated and occupied cells are rejected", () => {
  const game = createGame();
  for (const key of [1, null, "01,0", "0,0,0", "1.5,2", "__proto__", "Infinity,2", "3,3", "-9,-9"]) {
    assert.ok(inspect(game, key).error);
  }
});
