import {
  createGame, edgesOf, expeditionChoices, finishTurn, hasMove, place, rotateCurrent, skip
} from "./rules.mjs";
import { markedNetworks, owners, pointsFor } from "./features.mjs";
import { renderPlayers, setupNames, showScores } from "./players.mjs";
import { paint } from "./landscape.mjs";
import { showAtlas } from "./atlas.mjs";
import { createMap } from "./map.mjs";

const element = id => document.getElementById(id);

const message = element("message");
const dialog = element("restart-dialog");
const terrain = { r: "řeka", c: "stezka", m: "louka", v: "vesnice" };
const survey = { r: "Označit řeku", c: "Označit stezku", v: "Spravovat vesnici" };
const sides = ["sever", "východ", "jih", "západ"];
let game = createGame();

function describe(entry) {
  return entry.tile.name + ". " + edgesOf(entry)
    .map((edge, index) => sides[index] + " – " + terrain[edge]).join(", ");
}

function status(text, error = false) {
  message.textContent = text;
  message.dataset.error = error;
}

const { renderMap, highlight, locate } = createMap((entry, marker) => {
  const badge = marker ? ". Značka: " + game.names[marker.player] + ", " + terrain[marker.type] : "";
  const arm = marker?.side !== undefined ? " – " + sides[marker.side] : "";
  return describe(entry) + badge + arm;
}, index => {
  const result = place(game, index);
  if (result.error) {
    status(result.error, true);
    return;
  }
  render();
  (element("choices").firstElementChild ?? element("finish")).focus();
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

function renderClaims() {
  const groups = markedNetworks(game);
  element("claims").hidden = !groups.length;
  const buttons = groups.map(({ network, markers }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "outline";
    const title = document.createElement("strong");
    const arm = network.side === undefined ? "" : " · " + sides[network.side];
    const label = { r: "Řeka", c: "Stezka", v: "Vesnice" }[network.type];
    const detail = network.type === "v" ? network.cells.size + "/9" : "Dílků: " + network.cells.size;
    title.textContent = label + arm + " · " + detail;
    const leaders = owners(game, markers);
    const names = leaders.map(i => game.names[i]).join(", ");
    const control = markers.length > 1 && game.mode === "stewards"
      ? (leaders.length === 1 ? "Převaha: " : "Shoda: ") + names
      : names;
    const status = document.createElement("small");
    const open = network.type === "v" ? "Chybí polí" : "Volných konců";
    status.textContent = game.deck.length
      ? open + ": " + network.openings
      : "Závěrečný bonus: " + pointsFor(game, network, true) + " b.";
    button.append(title, control, status);
    button.onclick = () => locate(network);
    return button;
  });
  element("claims-list").replaceChildren(...buttons);
}

function renderChoices() {
  const choices = expeditionChoices(game);
  const buttons = choices.map(network => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "outline";
    button.id = "beacon-" + network.id;
    let title = survey[network.type];
    if (network.side !== undefined) {
      title = "Stezka · " + [...network.arms.get(network.origin)].map(side => sides[side]).join(" + ");
    }
    const detail = document.createElement("small");
    if (network.type === "v" && network.openings) {
      detail.textContent = "Obsazeno " + network.cells.size + " z 9 polí";
    } else if (network.openings) {
      detail.textContent = "Dílků: " + network.cells.size + " · volných konců: " + network.openings;
    } else {
      detail.textContent = "Uzavřeno · ihned +" + pointsFor(game, network) + " b.";
    }
    button.append(title, detail);
    button.onfocus = button.onpointerenter = () => highlight(network);
    button.onblur = button.onpointerleave = () => highlight(null);
    button.onclick = () => next(network.id);
    return button;
  });
  const hint = choices.length ? "Vyber, kam dáš značku, nebo dokonči tah bez ní."
    : "Zde nejde umístit značku.";
  element("expedition-note").textContent = "Za okraje +" + game.pending.score + " b. " + hint;
  element("choices").replaceChildren(...buttons);
  element("finish").textContent = choices.length ? "Dokončit bez značky" : "Dokončit tah";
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

  if (pending) renderChoices();
  const stewards = game.mode === "stewards";
  element("mode-title").textContent = stewards ? "Správci údolí" : "Expedice údolím";
  element("expedition-rules").hidden = stewards;
  element("steward-rules").hidden = !stewards;
  renderMap(game);
  renderClaims();
  element("history").hidden = !game.history.length;
  element("history-list").replaceChildren(...game.history.slice(0, 5).map(event => {
    const row = document.createElement("li");
    row.textContent = describeTurn(event);
    return row;
  }));

  const guidance = finished ? (game.goalReached ? "Bodový cíl splněn. Kolo skončilo." : "Balíček je dobraný.")
    : pending ? ""
    : canSkip ? "Dílek nikam nepasuje. Odlož ho a předej tah."
    : element("find").disabled ? "V tomto směru dílek nesedí. Otoč ho."
    : "Vyber označené pole nebo otoč dílek.";
  status([note, guidance].filter(Boolean).join(" "));
}

function rotate(direction) {
  if (!rotateCurrent(game, direction)) return;
  render("Dílek otočen o 90° " + (direction === 1 ? "doprava." : "doleva."));
}

function next(choiceId = null) {
  const event = finishTurn(game, choiceId);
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
  element("mode").value = game.mode;
  setupNames(game.names);
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "restart") return;
  game = createGame(Math.random, Number(element("player-count").value), Number(element("length").value), {
    names: Array.from(element("names").querySelectorAll("input"), input => input.value),
    mode: element("mode").value,
    goal: Number(element("goal").value)
  });
  element("history").open = false;
  element("claims").open = false;
  render("Nová partie zahájena.");
});
render();
