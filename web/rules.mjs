export const SIZE = 7;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const tiles = [
  ["Meandr", "mrrm"], ["Stezka podél řeky", "cmrm"],
  ["Horská stezka", "ccmm"], ["Podhůří", "mcmm"],
  ["Říční údolí", "rmrm"], ["Pramen", "rmmm"],
  ["Rozcestí", "ccmc"], ["Louka", "mmmm"],
  ["Lesní cesta", "cmcm"], ["Jezírko u stezky", "mcmr"],
  ["Břeh", "mmrr"], ["Háj u cesty", "mmcc"]
].map(([name, edges]) => ({ name, edges: [...edges] }));

export function createGame(random = Math.random) {
  const board = Array(SIZE * SIZE).fill(null);
  board[3 * SIZE + 3] = { tile: { name: "U soutoku", edges: [..."mcrc"] }, rotation: 0 };
  board[3 * SIZE + 2] = { tile: tiles[2], rotation: 0 };
  board[3 * SIZE + 4] = { tile: tiles[2], rotation: 3 };
  board[4 * SIZE + 3] = { tile: tiles[4], rotation: 0 };
  const deck = [...tiles.slice(1), ...tiles.slice(2, 8)];
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  deck.unshift(tiles[0]);
  return { board, deck, rotation: 0, player: 0, scores: [0, 0], last: null };
}

export function edgesOf({ tile, rotation }) {
  return tile.edges.map((_, side) => tile.edges[(side - rotation + 4) % 4]);
}

export function inspect(game, index, rotation = game.rotation) {
  if (!game.deck.length) return { error: "Partie už skončila." };
  if (game.board[index]) return { error: "Tady už dílek leží." };
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);
  const edges = edgesOf({ tile: game.deck[0], rotation });
  let score = 0;
  for (const [side, [dx, dy]] of directions.entries()) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE) continue;
    const neighbor = game.board[ny * SIZE + nx];
    if (!neighbor) continue;
    const edge = edges[side];
    if (edge !== edgesOf(neighbor)[(side + 2) % 4]) {
      return { error: "Okraje nesedí. Otoč dílek nebo zkus jiné pole." };
    }
    score += edge === "m" ? 1 : 2;
  }
  return score ? { score } : { error: "Dílek musí sdílet stranu s mapou." };
}

export function hasMove(game) {
  return game.board.some((_, index) =>
    [0, 1, 2, 3].some(rotation => !inspect(game, index, rotation).error));
}

function advance(game) {
  game.deck.shift();
  game.rotation = 0;
  if (game.deck.length) game.player = 1 - game.player;
}

export function place(game, index) {
  const result = inspect(game, index);
  if (result.error) return result;
  game.board[index] = { tile: game.deck[0], rotation: game.rotation };
  game.scores[game.player] += result.score;
  game.last = index;
  advance(game);
  return result;
}

export function skip(game) {
  if (!game.deck.length || hasMove(game)) return false;
  advance(game);
  return true;
}
