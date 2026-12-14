import assert from "node:assert/strict";
import test from "node:test";
import { createGame, finishTurn, place, skip } from "../web/rules.mjs";
import { breakdown, ranking } from "../web/scores.mjs";

test("defaults empty names and validates custom goals", () => {
  const { names } = createGame(Math.random, 3, 24, { names: [" Petr ", "  "] });
  assert.deepEqual(names, ["Petr", "Hráč 2", "Hráč 3"]);
  for (const goal of [-1, 0.1, NaN, 1000]) {
    assert.throws(() => createGame(Math.random, 2, 24, { goal }), RangeError);
  }
});

test("target ends the game after equal turns and resolves final awards once", () => {
  const game = createGame(Math.random, 3, 24, { goal: 1 });
  const tile = { edges: [..."mcmc"] };
  game.board = { "0,0": { tile, rotation: 0 } };
  game.deck.fill(tile);
  for (let i = 0; i < 3; i++) {
    assert.equal(game.player, i);
    assert.ok(place(game, (i + 1) + ",0").score);
    finishTurn(game, "c");
    assert.ok(game.goalReached);
  }
  assert.equal(game.deck.length, 0);
  assert.deepEqual(game.scores, [3, 3, 3]);
  assert.ok(finishTurn(game).error);
  assert.equal(skip(game), false);
  assert.deepEqual(breakdown(game.history, 1), { edges: 2, closed: 0, final: 1 });
});

test("closing someone else's expedition triggers the target, a discard can finish the round", () => {
  const game = createGame(Math.random, 2, 24, { goal: 3 });
  game.board = { "0,0": { tile: { edges: [..."mcmm"] }, rotation: 0 } };
  game.beacons.push({ player: 1, index: "0,0", type: "c" });
  game.deck[0] = { edges: [..."mmmc"] };
  game.deck[1] = { edges: [..."rrrr"] };
  place(game, "1,0");
  finishTurn(game);
  assert.equal(game.goalReached, true);
  assert.equal(skip(game), true);
  assert.equal(game.deck.length, 0);
  assert.deepEqual(breakdown(game.history, 1), { edges: 0, closed: 3, final: 0 });
});

test("ranking awards equal places to ties without reordering players", () => {
  const scores = [8, 10, 10, 3];
  assert.deepEqual(ranking(scores).map(row => [row.player, row.rank]), [[1,1],[2,1],[0,3],[3,4]]);
  assert.deepEqual(scores, [8, 10, 10, 3]);
});
