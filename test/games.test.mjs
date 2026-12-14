import assert from "node:assert/strict";
import test from "node:test";
import {
  createGame, BEACONS, edgesOf, expeditionChoices, finishTurn, inspect, place, reserve, rotateCurrent, skip
} from "../web/rules.mjs";
import { frontier, neighborAt } from "../web/board.mjs";
import { markedNetworks } from "../web/features.mjs";
import { breakdown } from "../web/scores.mjs";

function randomSequence(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function play(game, random) {
  const keys = [...frontier(game.board)];
  const start = Math.floor(random() * keys.length);
  for (let rotation = 0; rotation < 4; rotation++) {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(i + start) % keys.length];
      if (inspect(game, key).error) continue;
      assert.ok(place(game, key).score);
      const choices = expeditionChoices(game);
      const target = choices[Math.floor(random() * choices.length)];
      const event = finishTurn(game, target?.id ?? null);
      assert.ok(!event.error);
      return;
    }
    rotateCurrent(game, 1);
  }
  assert.ok(skip(game));
}

for (const mode of ["expeditions", "stewards"]) {
  for (const [players, length] of [[2, 24], [3, 72], [4, 288]]) {
    test(mode + ": complete game of " + length + " tiles for " + players + " players", () => {
      const random = randomSequence(length);
      const game = createGame(random, players, length, { mode });
      for (let i = 0; i < length; i++) {
        assert.equal(game.player, i % players);
        play(game, random);
        assert.equal(game.deck.length, length - i - 1);
        assert.equal(game.pending, null);
        const groups = markedNetworks(game);
        assert.ok(groups.every(({ network }) => network.openings > 0));
        assert.equal(groups.flatMap(group => group.markers).length, game.beacons.length);
        for (let player = 0; player < players; player++) {
          const left = reserve(game, player);
          assert.ok(left >= 0 && left <= BEACONS);
        }
      }
      assert.equal(game.history.length, length);
      assert.equal(Object.keys(game.board).length, 4 + length - game.history.filter(e => e.skipped).length);
      for (const [key, entry] of Object.entries(game.board)) {
        edgesOf(entry).forEach((edge, side) => {
          const other = game.board[neighborAt(key, side)];
          if (other) assert.equal(edge, edgesOf(other)[(side + 2) % 4]);
        });
      }
      game.scores.forEach((score, player) => {
        const { edges, closed, final } = breakdown(game.history, player);
        assert.equal(score, edges + closed + final);
      });
    });
  }
}
