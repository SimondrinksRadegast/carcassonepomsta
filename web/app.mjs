import {
  SIZE, createGame, edgesOf, expeditionChoices, finishTurn, hasMove, inspect, place, reserve, rotateCurrent, skip
} from "./rules.mjs";
import { paint } from "./landscape.mjs";

const element = id => document.getElementById(id);
const board = element("board");
const message = element("message");
const dialog = element("restart-dialog");
const terrain = { r: "řeka", c: "stezka", m: "louka" };
const survey = { r: "Označit řeku", c: "Označit stezku" };
let game = createGame();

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
    const result = place(game, index);
    if (result.error) {
      status(result.error, true);
      return;
    }
    const choices = expeditionChoices(game);
    render();
    element(choices.length ? "beacon-" + choices[0].type : "finish").focus();
  });
  board.append(cell);
  return { cell, index, entry: null, marker: null };
});

function renderMap(finished) {
  const markers = new Map(game.beacons.map(marker => [marker.index, marker]));
  cells.forEach(drawing => {
    const { cell, index } = drawing;
    const entry = game.board[index];
    const marker = markers.get(index) ?? null;
    cell.disabled = Boolean(entry) || Boolean(game.pending) || finished;
    cell.dataset.legal = !inspect(game, index).error;
    cell.dataset.last = index === game.last;
    const position = String.fromCharCode(65 + index % SIZE) + (1 + Math.floor(index / SIZE));
    let label = cell.dataset.legal === "true" ? "Dílek lze položit" : "Prázdné pole";
    if (entry) {
      label = describe(entry);
      if (marker) label += ". Značka hráče " + (marker.player + 1) + ", " + terrain[marker.type];
    }
    cell.setAttribute("aria-label", position + ": " + label);
    if (entry === drawing.entry && marker === drawing.marker) return;
    drawing.entry = entry;
    drawing.marker = marker;
    cell.replaceChildren();
    if (!entry) return;
    const art = document.createElement("canvas");
    art.width = art.height = 144;
    art.setAttribute("aria-hidden", "true");
    cell.append(art);
    paint(art, entry);
    if (!marker) return;
    const badge = document.createElement("span");
    badge.className = "marker";
    badge.dataset.player = marker.player;
    badge.textContent = marker.player + 1;
    badge.setAttribute("aria-hidden", "true");
    cell.append(badge);
  });
}
function createScoreboard() {
  const players = element("players");
  players.replaceChildren();
  return game.scores.map((_, player) => {
    const card = document.createElement("div");
    const name = document.createElement("span");
    const score = document.createElement("strong");
    const supply = document.createElement("small");
    card.className = "player";
    card.dataset.player = player;
    name.textContent = "Hráč " + (player + 1);
    card.append(name, score, supply);
    players.append(card);
    return { card, score, supply };
  });
}
let scoreboard = createScoreboard();

function describeTurn(event) {
  const lines = [
    "Hráč " + (event.player + 1) + (event.skipped ? " odložil dílek." : " · +" + event.score + " b.")
  ];
  for (const bonus of event.bonuses) {
    lines.push("Uzavření, " + terrain[bonus.type] + ": hráč " + (bonus.player + 1) + " +" + bonus.points + " b.");
  }
  for (const bonus of event.finalBonuses) {
    lines.push("Na konci, " + terrain[bonus.type] + ": hráč " + (bonus.player + 1) + " +" + bonus.points + " b.");
  }
  return lines.join(" ");
}

function render(note = "") {
  const current = game.deck[0];
  const finished = !current;
  const pending = game.pending;
  const canSkip = !finished && !pending && !hasMove(game);
  let title = "Na tahu: hráč " + (game.player + 1);
  if (finished) {
    const best = Math.max(...game.scores);
    const winners = game.scores.flatMap((score, player) => score === best ? [player + 1] : []);
    title = winners.length === 1 ? "Vyhrál hráč " + winners[0] : "Remíza: hráči " + winners.join(", ");
  }
  element("turn").textContent = title;
  element("remaining").textContent = "Zbývá dílků: " + game.deck.length;
  element("tile-details").hidden = finished || Boolean(pending);
  element("expedition").hidden = !pending;
  element("skip").hidden = !canSkip;

  scoreboard.forEach(({card, score, supply}, player) => {
    score.textContent = game.scores[player];
    supply.textContent = "Značky: " + reserve(game, player);
    card.dataset.active = !finished && player === game.player;
  });

  if (current && !pending) {
    const entry = { tile: current, rotation: game.rotation };
    const preview = element("tile");
    paint(preview, entry);
    preview.setAttribute("aria-label", describe(entry));
    element("tile-name").textContent = current.name;
    edgesOf(entry).forEach((edge, side) => {
      const label = element("edge-" + "nesw"[side]);
      label.textContent = terrain[edge];
      label.dataset.terrain = edge;
    });
  }

  if (pending) {
    const choices = expeditionChoices(game);
    element("expedition-note").textContent = choices.length
      ? "Polož jednu značku nebo dokonči tah. Za okraje získáš " + pending.score + " b."
      : "Za okraje získáš " + pending.score + " b. Tah můžeš dokončit.";
    for (const type of ["r", "c"]) {
      const button = element("beacon-" + type);
      const option = choices.find(network => network.type === type);
      button.hidden = !option;
      if (option) button.textContent = survey[type] + " · polí v síti: " + option.cells.size;
    }
    element("finish").textContent = choices.length ? "Dokončit bez značky" : "Dokončit tah";
  }

  renderMap(finished);
  element("history").hidden = !game.history.length;
  element("history-list").replaceChildren(...game.history.slice(0, 5).map(event => {
    const row = document.createElement("li");
    row.textContent = describeTurn(event);
    return row;
  }));

  const guidance = finished ? title + ". Balíček je dobraný."
    : pending ? ""
    : canSkip ? "Dílek nikam nepasuje. Odlož ho a předej tah."
    : "Vyber označené pole nebo otoč dílek.";
  status([note, guidance].filter(Boolean).join(" "));
}

function rotate(direction) {
  if (!rotateCurrent(game, direction)) return;
  render("Dílek otočen o 90° " + (direction === 1 ? "doprava." : "doleva."));
}

function next(type = null) {
  const event = finishTurn(game, type);
  if (event.error) {
    status(event.error, true);
    return;
  }
  render(describeTurn(event));
  (game.deck.length ? element("rotate") : element("restart")).focus();
}

element("rotate").addEventListener("click", () => rotate(1));
element("rotate-left").addEventListener("click", () => rotate(-1));
element("finish").addEventListener("click", () => next());
element("beacon-r").addEventListener("click", () => next("r"));
element("beacon-c").addEventListener("click", () => next("c"));

document.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r" && !event.repeat && !dialog.open
      && !event.ctrlKey && !event.metaKey && !event.altKey) rotate(event.shiftKey ? -1 : 1);
});
element("skip").addEventListener("click", () => {
  if (skip(game)) {
    render(describeTurn(game.history[0]));
    (game.deck.length ? element("rotate") : element("restart")).focus();
  }
});
element("restart").addEventListener("click", () => {
  dialog.returnValue = "";
  element("player-count").value = game.scores.length;
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "restart") return;
  game = createGame(Math.random, Number(element("player-count").value));
  scoreboard = createScoreboard();
  element("history").open = false;
  render("Nová partie zahájena.");
});
render();
