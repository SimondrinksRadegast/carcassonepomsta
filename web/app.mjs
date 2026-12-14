import {
  createGame, edgesOf, expeditionChoices, finishTurn, hasMove, place, rotateCurrent, skip
} from "./rules.mjs";
import { renderPlayers, setupNames, showScores } from "./players.mjs";
import { paint } from "./landscape.mjs";

import { showAtlas } from "./atlas.mjs";
import { createMap } from "./map.mjs";

const element = id => document.getElementById(id);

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

const renderMap = createMap((entry, marker) => {
  const badge = marker ? ". Značka: " + game.names[marker.player] + ", " + terrain[marker.type] : "";
  return describe(entry) + badge;
}, index => {
  const result = place(game, index);
  if (result.error) {
    status(result.error, true);
    return;
  }
  const choices = expeditionChoices(game);
  render();
  element(choices.length ? "beacon-" + choices[0].type : "finish").focus();
});

function describeTurn(event) {
  const lines = [
    game.names[event.player] + (event.skipped ? " · odložení dílku." : " · +" + event.score + " b.")
  ];
  for (const bonus of event.bonuses) {
    lines.push("Uzavření, " + terrain[bonus.type] + ": " + game.names[bonus.player] + " +" + bonus.points + " b.");
  }
  for (const bonus of event.finalBonuses) {
    lines.push("Na konci, " + terrain[bonus.type] + ": " + game.names[bonus.player] + " +" + bonus.points + " b.");
  }
  return lines.join(" ");
}

function render(note = "") {
  const current = game.deck[0];
  const finished = !current;
  const pending = game.pending;
  const canSkip = !finished && !pending && !hasMove(game);
  let title = "Na tahu: " + game.names[game.player];
  if (finished) {
    const best = Math.max(...game.scores);
    const winners = game.scores.flatMap((score, player) => score === best ? [game.names[player]] : []);
    title = winners.length === 1 ? "Vítězství: " + winners[0] : "Remíza: " + winners.join(", ");
  }
  element("turn").textContent = title;
  element("remaining").textContent = "Zbývá dílků: " + game.deck.length;
  element("tile-details").hidden = finished || Boolean(pending);
  element("expedition").hidden = !pending;
  element("skip").hidden = !canSkip;

  renderPlayers(game);

  if (current && !pending) {
    const entry = { tile: current, rotation: game.rotation };
    const preview = element("tile");
    paint(preview, entry);
    preview.setAttribute("aria-label", describe(entry));
    element("tile-name").textContent = current.name;
    element("tile-description").textContent = current.description;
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

  renderMap(game);
  element("history").hidden = !game.history.length;
  element("history-list").replaceChildren(...game.history.slice(0, 5).map(event => {
    const row = document.createElement("li");
    row.textContent = describeTurn(event);
    return row;
  }));

  const guidance = finished ? (game.goalReached ? "Bodový cíl splněn. Kolo skončilo." : "Balíček je dobraný.")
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
  (game.deck.length ? element("rotate") : element("show-scores")).focus();
}

element("rotate").addEventListener("click", () => rotate(1));
element("rotate-left").addEventListener("click", () => rotate(-1));
element("finish").addEventListener("click", () => next());
element("beacon-r").addEventListener("click", () => next("r"));
element("beacon-c").addEventListener("click", () => next("c"));

document.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r" && !event.repeat && !document.querySelector("dialog[open]")
      && !event.ctrlKey && !event.metaKey && !event.altKey) rotate(event.shiftKey ? -1 : 1);
});
element("skip").addEventListener("click", () => {
  if (skip(game)) {
    render(describeTurn(game.history[0]));
    (game.deck.length ? element("rotate") : element("show-scores")).focus();
  }
});
element("show-scores").addEventListener("click", () => showScores(game));
element("show-atlas").addEventListener("click", () => showAtlas(game));
element("restart").addEventListener("click", () => {
  dialog.returnValue = "";
  element("player-count").value = game.scores.length;
  element("length").value = game.length;
  element("goal").value = game.goal || "";
  setupNames(game.names);
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "restart") return;
  game = createGame(Math.random, Number(element("player-count").value), Number(element("length").value), {
    names: Array.from(element("names").querySelectorAll("input"), input => input.value),
    goal: Number(element("goal").value)
  });
  element("history").open = false;
  render("Nová partie zahájena.");
});
render();
