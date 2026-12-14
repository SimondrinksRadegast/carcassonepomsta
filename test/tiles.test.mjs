import assert from "node:assert/strict";
import test from "node:test";
import { createGame, edgesOf, LENGTHS } from "../web/rules.mjs";
import { pack, start } from "../web/tiles.mjs";
import { neighborAt } from "../web/board.mjs";

test("each pack contains all 24 landscapes exactly once and art has matching exits", () => {
  assert.equal(new Set(pack.map(tile => tile.name)).size, 24);
  for (const tile of [...pack, start]) {
    const edges = tile.edges.join("");
    assert.match(edges, /^[rcm]{4}$/);
    const roads = tile.edges.filter(edge => edge === "c").length;
    if (roads >= 3) assert.ok(["village", "junction"].includes(tile.landmark));
    if (roads === 1) assert.ok(["village", "tower", "dock", "mill"].includes(tile.landmark));
    if (tile.landmark === "bridge") assert.equal(edges, "rcrc");
    for (let rotation = 0; rotation < 4; rotation++) {
      const rotated = edgesOf({ tile, rotation });
      for (let side = 0; side < 4; side++) assert.equal(rotated[(side + rotation) % 4], tile.edges[side]);
    }
  }
  for (const length of LENGTHS) {
    const { deck } = createGame(Math.random, 2, length);
    for (const tile of pack) assert.equal(deck.filter(item => item === tile).length, length / 24);
  }
});

test("starting landscape has matching shared edges", () => {
  const { board } = createGame();
  for (const [key, entry] of Object.entries(board)) {
    edgesOf(entry).forEach((edge, side) => {
      const other = board[neighborAt(key, side)];
      if (other) assert.equal(edgesOf(other)[(side + 2) % 4], edge);
    });
  }
});
