const exits = [[50, 0], [100, 50], [50, 100], [0, 50]];
const shades = ["#a6bd79", "#9eb473", "#adbf7d", "#a9bc78"];
const rotations = [
  [1, 0, 0, 1, 0, 0],
  [0, 1, -1, 0, 100, 0],
  [-1, 0, 0, -1, 100, 100],
  [0, -1, 1, 0, 0, 100]
];

function route(ctx, sides, center, width, color) {
  ctx.beginPath();
  for (const [x, y] of sides) {
    ctx.moveTo(x, y);
    ctx.bezierCurveTo((x + 50) / 2, (y + 50) / 2, center[0], center[1], ...center);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

export function paint(canvas, entry) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / 100, 0, 0, canvas.height / 100, 0, 0);
  ctx.transform(...rotations[entry.rotation]);
  const { edges } = entry.tile;
  let seed = entry.tile.name.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ctx.fillStyle = "#a9bc78";
  ctx.fillRect(0, 0, 100, 100);
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.beginPath();
    ctx.ellipse(random()*100, random()*100, 3+random()*15, 2+random()*6, -.35, 0, 2*Math.PI);
    ctx.fill();
  }
  for (const [x, y] of [[17, 15], [78, 20], [20, 77], [79, 76]]) {
    for (let i = 0; i < 5; i++) {
      const tx = x + (random()-.5)*23;
      const ty = y + (random()-.5)*20;
      ctx.fillStyle = "#738f53";
      ctx.beginPath();
      ctx.ellipse(tx+2, ty+4, 5, 2, .15, 0, 2*Math.PI);
      ctx.fill();
      ctx.fillStyle = i % 2 ? "#527e57" : "#3e7153";
      ctx.beginPath();
      ctx.arc(tx, ty, 2.8+random()*3, 0, 2*Math.PI);
      ctx.fill();
      ctx.fillStyle = "#87a465";
      ctx.beginPath();
      ctx.arc(tx-1, ty-1, 1.7, 0, 2*Math.PI);
      ctx.fill();
    }
  }
  const river = exits.filter((_, side) => edges[side] === "r");
  const path = exits.filter((_, side) => edges[side] === "c");
  if (river.length) {
    route(ctx, river, [53, 48], 19, "#d0d5a2");
    route(ctx, river, [53, 48], 14, "#477f86");
    route(ctx, river, [53, 48], 9, "#69a3a6");
  }
  if (path.length) {
    route(ctx, path, [48, 50], 9, "#8d784e");
    route(ctx, path, [48, 50], 5.5, "#e5ba77");
  }
}
