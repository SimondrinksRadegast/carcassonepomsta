const exits = [[50, 0], [100, 50], [50, 100], [0, 50]];
const tau = 2 * Math.PI;

function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, tau);
  ctx.fill();
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function stroke(ctx, width, color) {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function ground(ctx, tile) {
  let seed = tile.name.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ctx.fillStyle = "#b5cb7e";
  ctx.fillRect(0, 0, 100, 100);
  for (let i = 0; i < 55; i++) {
    oval(ctx, random()*100, random()*100, 3+random()*11, 2+random()*6, i % 2 ? "#e1db6942" : "#799e5240");
  }
  for (let i = 0; i < 85; i++) {
    oval(ctx, random()*100, random()*100, 1, .7, i % 3 ? "#68935180" : "#ffefaf");
  }

  for (const [x, y] of [[15, 15], [84, 15], [15, 85], [84, 85]]) {
    if (tile.landmark === "fields" || (tile.landmark === "village" && x === y)) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.4 * (random() - .5));
      ctx.fillStyle = "#ca9949";
      ctx.fillRect(-13, -10, 26, 20);
      ctx.fillStyle = "#f3ce68";
      for (let i = -12; i <= 11; i += 4) ctx.fillRect(i, -10, 2, 20);
      ctx.restore();
      continue;
    }
    const count = tile.landmark === "woods" ? 7 : 3;
    for (let i = 0; i < count; i++) {
      const a = x + (random() - .5) * 22, b = y - 10 + i * 19 / count;
      oval(ctx, a+2, b+5, 6, 3, "#536f426e");
      if (tile.landmark === "rocks") {
        polygon(ctx, [[a-8,b+5],[a,b-9],[a+8,b+5]], "#73796b");
        polygon(ctx, [[a-8,b+5],[a,b-9],[a+1,b+3]], "#d8d5af");
      } else if (tile.landmark === "woods" || random() < .4) {
        ctx.fillStyle = "#6b5331";
        ctx.fillRect(a-1, b, 2, 7);
        polygon(ctx, [[a-5,b+4],[a,b-8],[a+5,b+4]], "#285844");
        polygon(ctx, [[a-5,b+4],[a,b-8],[a,b+2]], "#528252");
      } else {
        oval(ctx, a, b, 5, 5, "#376947");
        oval(ctx, a-1, b-1, 4, 4, "#719d47");
        oval(ctx, a-2, b-2, 2, 2, "#a2bc54");
      }
    }
  }
}

function route(ctx, ends, center, river) {
  if (!ends.length) return;
  ctx.beginPath();
  if (ends.length === 2) {
    const [[x, y], [u, v]] = ends;
    ctx.moveTo(x, y);
    if (x === u || y === v) {
      // The bridge needs a straight channel. Other straights meander gently.
      const offset = center[0] === 50 ? 0 : 9;
      const dx = x === u ? offset : 0, dy = y === v ? offset : 0;
      ctx.bezierCurveTo((x+50)/2+dx, (y+50)/2+dy, (u+50)/2-dx, (v+50)/2-dy, u, v);
    } else {
      ctx.quadraticCurveTo(50, 50, u, v);
    }
  } else {
    for (const [x, y] of ends) {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x+50)/2, (y+50)/2, ...center);
    }
  }
  ctx.lineCap = "round";
  if (river) {
    stroke(ctx, 22, "#dce09c");
    stroke(ctx, 17, "#327885");
    stroke(ctx, 13, "#57adba");
    ctx.setLineDash([6, 5]);
    stroke(ctx, 1.4, "#bce4d9");
    ctx.setLineDash([]);
  } else {
    stroke(ctx, 11, "#916739");
    stroke(ctx, 7, "#f7d893");
    stroke(ctx, 2, "#ffe6ac");
  }
}

function house(ctx, x, y, tower = false) {
  const h = tower ? 23 : 12;
  oval(ctx, x+2, y, 12, 4, "#60442766");
  ctx.fillStyle = "#714425";
  ctx.fillRect(x-9, y-h, 18, h);
  ctx.fillStyle = "#fff1c7";
  ctx.fillRect(x-7, y-h, 14, h-2);
  ctx.fillStyle = "#593724";
  ctx.fillRect(x-2, y-7, 4, 7);
  if (tower) ctx.fillRect(x-1, y-16, 2, 5);
  polygon(ctx, [[x-12,y-h+3],[x,y-h-8],[x+12,y-h+3]], "#80382a");
  polygon(ctx, [[x-10,y-h+1],[x,y-h-8],[x+8,y-h+1]], "#d65f32");
}

function landmark(ctx, kind) {
  switch (kind) {
    case "village":
      oval(ctx, 50, 49, 22, 20, "#d1a459");
      oval(ctx, 50, 49, 20, 18, "#f2d89d");
      house(ctx, 48, 45);
      house(ctx, 36, 61);
      house(ctx, 61, 64);
      break;
    case "junction":
      oval(ctx, 50, 50, 10, 10, "#895930");
      oval(ctx, 50, 50, 8, 8, "#ffe3a3");
      ctx.fillStyle = "#553824";
      ctx.fillRect(48, 35, 4, 19);
      polygon(ctx, [[41,35],[57,35],[62,39],[57,43],[41,43]], "#774322");
      ctx.fillStyle = "#ffca62";
      ctx.fillRect(43, 37, 13, 3);
      break;
    case "bridge":
    case "dock": {
      const bridge = kind === "bridge";
      ctx.save();
      ctx.translate(50, 50);
      if (!bridge) ctx.rotate(Math.PI / 2);
      const half = bridge ? 15 : 10;
      ctx.fillStyle = "#653f26";
      ctx.fillRect(-half, -9, half*2, 18);
      ctx.fillStyle = "#d79b53";
      for (let x = -half+1; x < half; x += 5) ctx.fillRect(x, -6, 4, 12);
      ctx.restore();
      break;
    }
    case "tower":
      house(ctx, 50, 63, true);
      break;
    case "mill":
      house(ctx, 32, 54);
      oval(ctx, 42, 55, 9, 9, "#70402c");
      for (let i = 0; i < 8; i++) {
        const angle = tau*i/8;
        oval(ctx, 42+5*Math.cos(angle), 55+5*Math.sin(angle), 1.6, 1.6, "#eeb465");
      }
      break;
  }
}

export function paint(canvas, entry) {
  const ctx = canvas.getContext("2d");
  const { tile, rotation } = entry;
  ctx.save();
  ctx.setTransform(canvas.width / 100, 0, 0, canvas.height / 100, 0, 0);
  ctx.translate(50, 50);
  ctx.rotate(rotation * Math.PI / 2);
  ctx.translate(-50, -50);
  ground(ctx, tile);
  const river = exits.filter((_, side) => tile.edges[side] === "r");
  const path = exits.filter((_, side) => tile.edges[side] === "c");
  const center = tile.landmark === "bridge" ? [50, 50] : [51, 50];
  route(ctx, river, center, true);
  if (river.length === 1) {
    const radius = tile.landmark === "lake" ? 24 : 12;
    oval(ctx, 50, 50, radius, radius*.86, "#327885");
    oval(ctx, 50, 50, radius-2, radius*.86-2, "#57adba");
    oval(ctx, 47, 47, 5, 1, "#bce4d9");
  }
  route(ctx, path, tile.landmark === "mill" ? [32, 50] : center, false);
  landmark(ctx, tile.landmark);
  ctx.restore();
}
