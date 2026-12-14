import { BEACONS, reserve } from "./rules.mjs";
import { breakdown, ranking } from "./scores.mjs";

const element = id => document.getElementById(id);
const symbols = ["▲", "◆", "✦", "●"];

function node(tag, className, text) {
  const result = document.createElement(tag);
  result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}

export function badge(player) {
  const icon = node("span", "marker", symbols[player]);
  icon.dataset.player = player;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

export function setupNames(names) {
  const fields = element("names");
  fields.replaceChildren();
  for (let i = 0; i < 4; i++) {
    const label = node("label", "name-field");
    const input = document.createElement("input");
    input.maxLength = 16;
    input.placeholder = "Hráč " + (i + 1);
    input.setAttribute("aria-label", "Jméno hráče " + (i + 1));
    input.value = names[i] ?? "";
    label.append(badge(i), input);
    fields.append(label);
  }
  const count = element("player-count");
  count.onchange = () => {
    Array.from(fields.children).forEach((label, i) => { label.hidden = i >= Number(count.value); });
  };
  count.onchange();
}

export function renderPlayers(game) {
  const players = element("players");
  const finished = !game.deck.length;
  const best = Math.max(...game.scores);
  const cards = game.scores.map((score, i) => {
    const card = node("div", "player");
    const active = !finished && i === game.player;
    card.dataset.player = i;
    card.dataset.active = active;
    const name = node("strong", "player-name", game.names[i]);
    const info = node("div", "player-info");
    const state = finished ? (score === best ? "Vítězství" : "Dohráno") : active ? "Na tahu" : "Čeká";
    const supply = reserve(game, i);
    info.append(name, node("small", "", state + " · Značky " + supply + "/" + BEACONS));
    const points = node("div", "player-points", score);
    points.append(node("small", "", " b."));
    card.append(badge(i), info, points);
    return card;
  });
  players.replaceChildren(...cards);
  element("round").textContent = "Kolo " + Math.ceil((game.history.length + (finished ? 0 : 1)) / cards.length);
  element("target").textContent = game.goalReached ? (finished ? "Cíl splněn" : "Poslední kolo")
    : game.goal ? "Cíl " + game.goal + " b." : "Do dobrání";
  element("show-scores").textContent = finished ? "Výsledky" : "Přehled bodů";
}

export function showScores(game) {
  const finished = !game.deck.length;
  element("scores-title").textContent = finished ? "Výsledky partie" : "Průběžné pořadí";
  const rows = ranking(game.scores);
  const scale = Math.max(1, rows[0].score, game.goal);
  const list = element("ranking");
  list.replaceChildren();
  for (const { player, rank, score } of rows) {
    const row = node("li", "rank-row");
    row.dataset.player = player;
    const heading = node("div", "rank-heading");
    heading.append(node("span", "", rank + "."), badge(player),
      node("strong", "", game.names[player]), node("b", "", score + " b."));
    const track = node("div", "track");
    const bar = node("div", "bar-fill");
    bar.style.width = 100 * score / scale + "%";
    track.append(bar);
    const { edges, closed, final } = breakdown(game.history, player);
    const detail = node("small", "", "Okraje " + edges + " · Uzavření " + closed + " · Závěr " + final);
    row.append(heading, track, detail);
    list.append(row);
  }
  element("score-note").textContent = game.goal
    ? "Bodový cíl " + game.goal + " b. Po jeho dosažení se dohraje kolo a přičtou závěrečné bonusy."
    : "Hraje se do dobrání balíčku. Závěrečné bonusy se přičtou po posledním tahu.";
  element("scores-dialog").showModal();
}
