import { pack } from "./tiles.mjs";
import { paint } from "./landscape.mjs";

export function showAtlas(game) {
  const list = document.getElementById("atlas-list");
  const counts = new Map();
  // Between placing and confirming, the first card is already on the map.
  for (const tile of game.deck.slice(game.pending ? 1 : 0)) {
    counts.set(tile, (counts.get(tile) ?? 0) + 1);
  }
  list.replaceChildren();
  for (const tile of pack) {
    const row = document.createElement("li");
    const art = document.createElement("canvas");
    art.width = art.height = 160;
    paint(art, { tile, rotation: 0 });
    const text = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = tile.name + " · " + (counts.get(tile) ?? 0) + "×";
    text.append(title, tile.description);
    row.append(art, text);
    list.append(row);
  }
  document.getElementById("atlas").showModal();
}
