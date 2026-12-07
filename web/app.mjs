import { SIZE, createGame, edgesOf, hasMove, inspect, place, skip } from "./rules.mjs";
import { paint } from "./landscape.mjs";

const element = id => document.getElementById(id);
const board = element("board");
const message = element("message");
const dialog = element("restart-dialog");
const terrain = { r: "řeka", c: "stezka", m: "louka" };
let game = createGame();
let drawn = Array(SIZE * SIZE).fill(null);

function describe(entry) {
  const sides = ["sever", "východ", "jih", "západ"];
  return entry.tile.name + ". " + edgesOf(entry)
    .map((edge, index) => sides[index] + " – " + terrain[edge]).join(", ");
}

function status(text, error = false) {
  message.textContent = text;
  message.dataset.error = error;
}

const cells = Array.from({ length: SIZE * SIZE }, (_, index) => {
  const cell = document.createElement("button");
  cell.type = "button";
  cell.className = "cell";
  cell.addEventListener("click", () => {
    const player = game.player + 1;
    const result = place(game, index);
    if (result.error) {
      status(result.error, true);
      return;
    }
    render("Hráč " + player + " získal " + result.score + " b.");
    if (game.deck.length) element("rotate").focus();
    else element("restart").focus();
  });
  board.append(cell);
  return cell;
});

function render(note = "") {
  const current = game.deck[0];
  const finished = !current;
  const canSkip = !finished && !hasMove(game);
  let title = "Na tahu: hráč " + (game.player + 1);
  if (finished) {
    const [first, second] = game.scores;
    title = first === second ? "Remíza" : "Vyhrál hráč " + (first > second ? "1" : "2");
  }
  element("turn").textContent = title;
  element("remaining").textContent = "Zbývá dílků: " + game.deck.length;
  element("tile-details").hidden = finished;
  element("skip").hidden = !canSkip;
  game.scores.forEach((score, player) => {
    element("score-" + player).textContent = score;
    element("player-" + player).dataset.active = !finished && player === game.player;
  });

  if (current) {
    const entry = { tile: current, rotation: game.rotation };
    const preview = element("tile");
    paint(preview, entry);
    preview.setAttribute("aria-label", describe(entry));
    element("tile-name").textContent = current.name;
  }

  cells.forEach((cell, index) => {
    const entry = game.board[index];
    cell.disabled = Boolean(entry) || finished;
    cell.dataset.legal = !inspect(game, index).error;
    cell.dataset.last = index === game.last;
    const position = String.fromCharCode(65 + index % SIZE) + (1 + Math.floor(index / SIZE));
    const label = entry ? describe(entry) : cell.dataset.legal === "true" ? "Dílek lze položit" : "Prázdné pole";
    cell.setAttribute("aria-label", position + ": " + label);
    if (entry === drawn[index]) return;
    cell.replaceChildren();
    drawn[index] = entry;
    if (!entry) return;
    const art = document.createElement("canvas");
    art.width = art.height = 144;
    art.setAttribute("aria-hidden", "true");
    cell.append(art);
    paint(art, entry);
  });

  const guidance = finished ? title + ". Balíček je dobraný."
    : canSkip ? "Dílek nikam nepasuje. Odlož ho a předej tah."
    : "Vyber označené pole nebo otoč dílek.";
  status(note ? note + " " + guidance : guidance);
}

function rotate() {
  if (!game.deck.length) return;
  game.rotation = (game.rotation + 1) % 4;
  render("Dílek otočen o 90° doprava.");
}

element("rotate").addEventListener("click", rotate);
document.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r" && !event.repeat && !dialog.open
      && !event.ctrlKey && !event.metaKey && !event.altKey) rotate();
});
element("skip").addEventListener("click", () => {
  if (skip(game)) {
    render("Dílek odložen.");
    (game.deck.length ? element("rotate") : element("restart")).focus();
  }
});
element("restart").addEventListener("click", () => {
  dialog.returnValue = "";
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "restart") return;
  game = createGame();
  render("Nová partie zahájena.");
});
render();
