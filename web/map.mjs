import { bounds, coordinates, frontier } from "./board.mjs";
import { edgesOf, inspect } from "./rules.mjs";
import { badge } from "./players.mjs";
import { paint } from "./landscape.mjs";

export function createMap(describe, onPlace) {
  const view = document.getElementById("viewport");
  const board = document.getElementById("board");
  const drawings = new Map();
  let game, area, size, legal;
  let step = 0;
  let drag = null;

  function center() {
    return [
      area.left + (view.scrollLeft + Math.min(board.offsetWidth, view.clientWidth) / 2) / size - .5,
      area.top + (view.scrollTop + Math.min(board.offsetHeight, view.clientHeight) / 2) / size - .5
    ];
  }

  function focusAt([x, y]) {
    view.scrollLeft = (x - area.left + .5) * size - view.clientWidth / 2;
    view.scrollTop = (y - area.top + .5) * size - view.clientHeight / 2;
  }

  function layout(target) {
    board.style.setProperty("--size", size + "px");
    board.style.width = (area.right - area.left + 1) * size + "px";
    board.style.height = (area.bottom - area.top + 1) * size + "px";
    board.dataset.small = size < 32;
    for (const [key, { cell }] of drawings) {
      const [x, y] = coordinates(key);
      cell.style.left = (x - area.left) * size + "px";
      cell.style.top = (y - area.top) * size + "px";
    }
    focusAt(target);
    document.getElementById("zoom-in").disabled = size >= 128;
    document.getElementById("zoom-out").disabled = size <= 24;
  }

  function zoom(pixels, target = center()) {
    size = Math.min(128, Math.max(24, pixels));
    layout(target);
  }

  function fit() {
    const width = area.right - area.left + 1;
    const height = area.bottom - area.top + 1;
    size = Math.min(96, Math.floor(view.clientWidth / width), Math.floor(view.clientHeight / height));
    size = Math.max(1, size);
    layout([(area.left + area.right) / 2, (area.top + area.bottom) / 2]);
  }

  document.getElementById("zoom-in").onclick = () => zoom(size + 16);
  document.getElementById("zoom-out").onclick = () => zoom(size - 16);
  document.getElementById("fit").onclick = () => { highlight(null); fit(); };
  document.getElementById("last").onclick = () => zoom(Math.max(56, size), coordinates(game.last));
  document.getElementById("find").onclick = () => {
    const key = legal[step++ % legal.length];
    zoom(Math.max(48, size), coordinates(key));
    drawings.get(key).cell.focus({ preventScroll: true });
  };

  // Touch uses native scrolling. Capture the mouse only after an actual drag.
  view.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button === 0) {
      drag = { x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop };
    }
  });
  view.addEventListener("pointermove", event => {
    if (!drag || event.buttons !== 1) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && !view.hasPointerCapture(event.pointerId)) return;
    view.setPointerCapture(event.pointerId);
    view.scrollLeft = drag.left - dx;
    view.scrollTop = drag.top - dy;
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
    view.addEventListener(name, () => { drag = null; });
  }

  function newCell(key) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.onclick = () => {
      if (size < 24) zoom(64, coordinates(key));
      else onPlace(key);
    };
    board.append(cell);
    const drawing = { cell };
    drawings.set(key, drawing);
    return drawing;
  }

  function update(drawing, entry, marker) {
    if (entry === drawing.entry && marker === drawing.marker) return;
    drawing.entry = entry;
    drawing.marker = marker;
    drawing.cell.replaceChildren();
    if (!entry) return;
    const art = document.createElement("canvas");
    art.width = art.height = 160;
    art.setAttribute("aria-hidden", "true");
    drawing.cell.append(art);
    paint(art, entry);
    if (!marker) return;
    const token = badge(marker.player);
    if (marker.side !== undefined) token.dataset.side = marker.side;
    else if (marker.type !== "v" && entry.tile.edges.includes("r") && entry.tile.edges.includes("c")) {
      token.dataset.side = edgesOf(entry).indexOf(marker.type);
    }
    if (marker.type === "v") token.dataset.village = true;
    drawing.cell.append(token);
  }

  function highlight(network) {
    for (const [key, { cell }] of drawings) {
      cell.classList.toggle("highlight", Boolean(network?.cells.has(key)));
    }
  }

  function locate(network) {
    const box = bounds(network.cells);
    const width = box.right - box.left + 3;
    const height = box.bottom - box.top + 3;
    const pixels = Math.floor(Math.min(96, view.clientWidth / width, view.clientHeight / height));
    const middle = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    zoom(pixels, pixels < 24 ? coordinates(network.origin) : middle);
    highlight(network);
    view.scrollIntoView({ block: "nearest" });
  }

  function renderMap(state) {
    highlight(null);
    const reset = game !== state;
    const target = !reset && center();
    game = state;
    if (reset) {
      board.replaceChildren();
      drawings.clear();
    }
    const empty = frontier(game.board);
    area = bounds(empty);
    const markers = new Map(game.beacons.map(marker => [marker.index, marker]));
    legal = [];
    step = 0;
    for (const key of [...Object.keys(game.board), ...empty]) {
      const entry = game.board[key], marker = markers.get(key);
      const drawing = drawings.get(key) ?? newCell(key);
      const { cell } = drawing;
      const allowed = !entry && !inspect(game, key).error;
      if (allowed) legal.push(key);
      cell.disabled = Boolean(entry || game.pending || !game.deck.length);
      cell.tabIndex = allowed ? 0 : -1;
      cell.dataset.legal = allowed;
      cell.dataset.last = key === game.last;
      const label = entry ? describe(entry, marker) : allowed ? "Dílek lze položit" : "Prázdné pole";
      cell.setAttribute("aria-label", key + ": " + label);
      if (entry) cell.title = label;
      update(drawing, entry, marker);
    }
    document.getElementById("last").disabled = !game.last;
    document.getElementById("find").disabled = !legal.length;
    if (reset) fit();
    else layout(target);
  }
  return { renderMap, highlight, locate };
}
