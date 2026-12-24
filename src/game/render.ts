import type { Building, Dir, Npc, Tree, World } from "./types";
import {
  COLS,
  ROWS,
  T_FLOWER,
  T_GRASS2,
  T_LOT,
  T_PATH,
  T_PLAZA,
  T_SAND,
  T_WATER,
  TILE,
} from "./types";
import { tileAt } from "./world";
import { drawHero, isHeroId, type HeroId } from "./heroes";

const UI_FONT = "Rajdhani, Inter, Space Grotesk, sans-serif";

function uiFont(weight: number, size: number) {
  const family =
    typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || UI_FONT : UI_FONT;
  return `${weight} ${size}px ${family}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function bakeGround(world: World): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * TILE;
  canvas.height = ROWS * TILE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#070b12");
  sky.addColorStop(0.45, "#0c141c");
  sky.addColorStop(1, "#0a1210");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = tileAt(world, x, y);
      const px = x * TILE;
      const py = y * TILE;
      if (tile === T_WATER) {
        const water = ctx.createLinearGradient(px, py, px, py + TILE);
        water.addColorStop(0, "#123044");
        water.addColorStop(1, "#0b2233");
        ctx.fillStyle = water;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = "rgba(90, 190, 230, 0.12)";
        ctx.fillRect(px + 4, py + 10, 16, 2);
      } else if (tile === T_SAND) {
        ctx.fillStyle = "#2a3038";
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = "rgba(240, 193, 74, 0.08)";
        ctx.fillRect(px + 6, py + 8, 10, 3);
      } else if (tile === T_PATH || tile === T_PLAZA) {
        const stone = ctx.createLinearGradient(px, py, px + TILE, py + TILE);
        stone.addColorStop(0, tile === T_PLAZA ? "#323a46" : "#2a313b");
        stone.addColorStop(1, tile === T_PLAZA ? "#222933" : "#1e252e");
        ctx.fillStyle = stone;
        ctx.fillRect(px, py, TILE, TILE);
        if (x % 2 === 0 && y % 2 === 0) {
          ctx.strokeStyle = "rgba(180, 200, 220, 0.07)";
          ctx.strokeRect(px + 0.5, py + 0.5, TILE * 2 - 1, TILE * 2 - 1);
        }
        ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
        ctx.fillRect(px + 4, py + 5, TILE - 12, 4);
        if ((x * 3 + y) % 7 === 0) {
          ctx.fillStyle = "rgba(240, 193, 74, 0.1)";
          ctx.fillRect(px + 6, py + 20, 16, 2);
        }
      } else if (tile === T_LOT) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#171c24" : "#141920";
        ctx.fillRect(px, py, TILE, TILE);
        if (x % 3 === 0) {
          ctx.fillStyle = "rgba(240, 193, 74, 0.55)";
          ctx.fillRect(px + 14, py + 4, 3, 12);
        }
      } else {
        const grass = ctx.createLinearGradient(px, py, px, py + TILE);
        const deep = tile === T_GRASS2 ? "#0c1814" : "#0e1c16";
        grass.addColorStop(0, deep);
        grass.addColorStop(1, "#0a1410");
        ctx.fillStyle = grass;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = "rgba(40, 80, 50, 0.18)";
        ctx.fillRect(px + ((x * 7) % 22), py + ((y * 5) % 20), 4, 2);
        if (tile === T_FLOWER) {
          ctx.fillStyle = "rgba(240, 176, 74, 0.85)";
          ctx.beginPath();
          ctx.arc(px + 16, py + 18, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(240, 176, 74, 0.18)";
          ctx.beginPath();
          ctx.arc(px + 16, py + 18, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const vignette = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.2,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.72,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function drawWaterShimmer(ctx: CanvasRenderingContext2D, world: World, time: number) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (tileAt(world, x, y) !== T_WATER) continue;
      const wave = Math.sin(time / 280 + x * 0.7 + y * 0.4);
      ctx.fillStyle = wave > 0.35 ? "rgba(140, 220, 255, 0.28)" : "rgba(70, 150, 190, 0.12)";
      ctx.fillRect(x * TILE + 5, y * TILE + 11 + wave * 3, 16, 2);
    }
  }
}

export function drawFountain(ctx: CanvasRenderingContext2D, time: number, victory = false) {
  const cx = 39 * TILE + 16;
  const cy = 31 * TILE + 16;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 40, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const rim = ctx.createRadialGradient(cx, cy + 8, 8, cx, cy + 10, 36);
  rim.addColorStop(0, "#3a4452");
  rim.addColorStop(1, "#1a212b");
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 36, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(240,193,74,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const water = ctx.createRadialGradient(cx - 4, cy + 4, 2, cx, cy + 8, 26);
  water.addColorStop(0, victory ? "#ffe7a0" : "#7ad7ff");
  water.addColorStop(1, "#12384c");
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a3340";
  ctx.fillRect(cx - 6, cy - 22, 12, 30);
  ctx.fillStyle = victory ? "#f0c14a" : "#9be7ff";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 22, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (victory) {
    const glow = 0.22 + Math.sin(time / 180) * 0.12;
    ctx.fillStyle = `rgba(240, 193, 74, ${glow})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 44, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    const a = time / 180 + i * 0.7;
    const dx = Math.cos(a) * (7 + (i % 3) * 4);
    const dy = -26 - ((time / 36 + i * 8) % 18);
    ctx.fillStyle = i % 2 === 0 ? "rgba(180,235,255,0.9)" : "rgba(90,190,230,0.7)";
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function litWindows(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cols: number,
  rows: number,
  gapX = 20,
  gapY = 22,
) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + c * gapX;
      const wy = y + r * gapY;
      const paneW = Math.max(12, gapX - 8);
      const paneH = Math.max(16, gapY - 8);
      const glow = ctx.createLinearGradient(wx, wy, wx + paneW, wy + paneH);
      glow.addColorStop(0, "#ffe9bc");
      glow.addColorStop(0.55, "#e0a24a");
      glow.addColorStop(1, "#8a5418");
      ctx.fillStyle = "#0a1016";
      roundRect(ctx, wx, wy, paneW, paneH, 2);
      ctx.fill();
      ctx.fillStyle = glow;
      roundRect(ctx, wx + 1.5, wy + 1.5, paneW - 3, paneH - 3, 1.5);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(wx + 3, wy + 3, Math.max(3, paneW * 0.28), 4);
    }
  }
}

function uplight(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const g = ctx.createRadialGradient(x + w / 2, y, 4, x + w / 2, y, w * 0.55);
  g.addColorStop(0, "rgba(240, 176, 74, 0.42)");
  g.addColorStop(1, "rgba(240, 176, 74, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y, w * 0.42, 16, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, time: number, tier = 1) {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const w = b.w * TILE;
  const h = b.h * TILE;

  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 8, y + h - 2, w / 2 - 6, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  uplight(ctx, x, y + h - 4, w);

  if (b.style === "pad") drawPad(ctx, b, time, tier);
  else if (b.style === "lot") drawLot(ctx, b, time, tier);
  else if (b.style === "garage") drawGarage(ctx, b, time, tier);
  else if (b.id === "hq") drawHq(ctx, b, time, tier);
  else drawEstate(ctx, b, time, tier);

  const pulse = 0.45 + Math.sin(time / 240) * 0.28;
  const dx = b.doorX * TILE;
  const dy = b.doorY * TILE;
  ctx.fillStyle = `rgba(255, 196, 90, ${0.18 + pulse * 0.28})`;
  ctx.beginPath();
  ctx.ellipse(dx + 16, dy + 24, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#121820";
  roundRect(ctx, dx + 6, dy + 2, 20, 26, 3);
  ctx.fill();
  const door = ctx.createLinearGradient(dx + 8, dy + 4, dx + 8, dy + 26);
  door.addColorStop(0, "#ffe7b0");
  door.addColorStop(1, "#c9842a");
  ctx.fillStyle = door;
  roundRect(ctx, dx + 8, dy + 4, 16, 22, 2);
  ctx.fill();
  ctx.fillStyle = "#6a3e16";
  ctx.beginPath();
  ctx.arc(dx + 20, dy + 16, 1.4, 0, Math.PI * 2);
  ctx.fill();

  if (tier >= 2) {
    ctx.fillStyle = b.accent;
    ctx.shadowColor = b.accent;
    ctx.shadowBlur = 8;
    ctx.fillRect(x + 10, y + 10, 12, 4);
    ctx.fillRect(x + w - 22, y + 10, 12, 4);
    ctx.shadowBlur = 0;
  }
  if (tier >= 3) {
    ctx.fillStyle = "rgba(122, 215, 255, 0.55)";
    roundRect(ctx, x + w / 2 - 10, y - 14, 20, 16, 3);
    ctx.fill();
    ctx.fillStyle = "#e8fbff";
    ctx.fillRect(x + w / 2 - 2, y - 20, 4, 8);
  }
  if (tier >= 4) {
    ctx.fillStyle = "#f0c14a";
    ctx.shadowColor = "#f0c14a";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y - 30);
    ctx.lineTo(x + w / 2 + 8, y - 16);
    ctx.lineTo(x + w / 2 - 8, y - 16);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  drawSign(ctx, b);
}

function drawSign(ctx: CanvasRenderingContext2D, b: Building) {
  const x = b.doorX * TILE - 38;
  const y = b.doorY * TILE - 22;
  ctx.fillStyle = "#0c1218";
  ctx.fillRect(x + 42, y + 16, 3, 12);
  ctx.fillStyle = "rgba(10,14,22,0.92)";
  roundRect(ctx, x, y, 104, 18, 4);
  ctx.fill();
  ctx.strokeStyle = b.accent;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = b.accent;
  ctx.font = uiFont(700, 10);
  ctx.textAlign = "center";
  ctx.fillText(b.sign, x + 52, y + 13);
}

function drawEstate(ctx: CanvasRenderingContext2D, b: Building, time: number, tier: number) {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const base = (b.y + b.h) * TILE;
  const w = b.w * TILE;
  const h = b.h * TILE;
  const rise = Math.max(h - 10, 150 + tier * 12);

  const wall = ctx.createLinearGradient(x, base - rise, x + w, base);
  wall.addColorStop(0, "#2c3848");
  wall.addColorStop(0.4, "#18202c");
  wall.addColorStop(1, "#0d131b");
  ctx.fillStyle = wall;
  roundRect(ctx, x + 6, base - rise, w - 12, rise - 4, 8);
  ctx.fill();

  ctx.fillStyle = "#0b1016";
  ctx.beginPath();
  ctx.moveTo(x + 2, base - rise + 10);
  ctx.lineTo(x + w / 2, base - rise - 36 - tier * 4);
  ctx.lineTo(x + w - 2, base - rise + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = b.accent;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;

  const glass = ctx.createLinearGradient(x + 16, base - rise + 20, x + w - 16, base - 24);
  glass.addColorStop(0, "rgba(190, 225, 255, 0.2)");
  glass.addColorStop(1, "rgba(20, 40, 60, 0.28)");
  ctx.fillStyle = glass;
  roundRect(ctx, x + 16, base - rise + 18, w - 32, rise - 46, 5);
  ctx.fill();

  const cols = Math.max(4, Math.floor((w - 56) / 24));
  const rows = Math.max(3, Math.floor((rise - 70) / 26));
  litWindows(ctx, x + 26, base - rise + 32, cols, rows, 24, 26);

  ctx.fillStyle = b.accent;
  ctx.shadowColor = b.accent;
  ctx.shadowBlur = 14;
  ctx.fillRect(x + 14, base - 18, w - 28, 4);
  ctx.shadowBlur = 0;

  ctx.fillStyle = b.accent;
  ctx.font = uiFont(700, 12);
  ctx.textAlign = "center";
  ctx.fillText(b.sign, x + w / 2, y + 18);

  if (b.style === "glass") {
    ctx.fillStyle = "#9be7ff";
    ctx.font = uiFont(700, 11);
    ctx.fillText("SPY   QQQ   NOGP", x + w / 2, base - rise + 16);
  }
  if (b.style === "warehouse") {
    ctx.fillStyle = "#ffe0b0";
    ctx.font = uiFont(700, 12);
    ctx.fillText("CASH OFFERS", x + w / 2, base - rise + 16);
  }
  if (b.style === "lab") {
    ctx.strokeStyle = "rgba(94, 240, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + w - 36, base - rise + 36, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (b.style === "atelier") {
    const pulse = 0.45 + Math.sin(time / 200) * 0.2;
    ctx.fillStyle = `rgba(255, 111, 181, ${pulse})`;
    ctx.fillRect(x + 18, base - rise + 12, w - 36, 5);
  }
  if (b.style === "bungalow") {
    ctx.strokeStyle = "rgba(255, 93, 122, 0.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, base - rise + 14, w - 24, rise - 28);
  }
}

function drawHq(ctx: CanvasRenderingContext2D, b: Building, time: number, tier: number) {
  const x = b.x * TILE;
  const base = (b.y + b.h) * TILE;
  const w = b.w * TILE;
  const rise = 230 + tier * 10;

  ctx.fillStyle = "#1a222c";
  ctx.fillRect(x + 10, base - 16, w - 20, 12);

  const wing = ctx.createLinearGradient(x + 12, base - 168, x + 120, base);
  wing.addColorStop(0, "#314052");
  wing.addColorStop(1, "#121820");
  ctx.fillStyle = wing;
  roundRect(ctx, x + 10, base - 176, 118, 164, 5);
  ctx.fill();
  roundRect(ctx, x + w - 128, base - 176, 118, 164, 5);
  ctx.fill();
  litWindows(ctx, x + 24, base - 156, 3, 4, 30, 30);
  litWindows(ctx, x + w - 114, base - 156, 3, 4, 30, 30);

  const tower = ctx.createLinearGradient(x + w / 2 - 70, base - rise, x + w / 2 + 70, base);
  tower.addColorStop(0, "#3a4a5c");
  tower.addColorStop(0.35, "#1c2632");
  tower.addColorStop(1, "#0e141c");
  ctx.fillStyle = tower;
  roundRect(ctx, x + w / 2 - 78, base - rise, 156, rise - 8, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(240,193,74,0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const glass = ctx.createLinearGradient(x + w / 2 - 60, base - rise + 48, x + w / 2 + 60, base - 40);
  glass.addColorStop(0, "rgba(255, 220, 150, 0.16)");
  glass.addColorStop(1, "rgba(20, 30, 40, 0.2)");
  ctx.fillStyle = glass;
  roundRect(ctx, x + w / 2 - 62, base - rise + 52, 124, rise - 96, 4);
  ctx.fill();
  litWindows(ctx, x + w / 2 - 50, base - rise + 64, 4, 5, 26, 28);

  ctx.fillStyle = "#f0c14a";
  ctx.shadowColor = "#f0c14a";
  ctx.shadowBlur = 22;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const r = i % 2 === 0 ? 22 : 9;
    const px = x + w / 2 + Math.cos(a) * r;
    const py = base - rise + 30 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#ffe08a";
  ctx.font = uiFont(700, 18);
  ctx.textAlign = "center";
  ctx.shadowColor = "#f0c14a";
  ctx.shadowBlur = 10;
  ctx.fillText("FUND HQ", x + w / 2, base - 42);
  ctx.shadowBlur = 0;

  const pulse = 0.3 + Math.sin(time / 260) * 0.12;
  ctx.fillStyle = `rgba(240, 193, 74, ${pulse})`;
  ctx.fillRect(x + w / 2 - 56, base - 30, 112, 4);

  ctx.fillStyle = "#2a3340";
  ctx.fillRect(x + w / 2 - 28, base - 18, 56, 10);
  ctx.fillStyle = "rgba(255, 220, 150, 0.35)";
  ctx.fillRect(x + w / 2 - 22, base - 16, 44, 3);
}

function drawPorsche(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(2.15, 2.15);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(2, 18, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createLinearGradient(-48, -16, 50, 16);
  body.addColorStop(0, "#f2f6fa");
  body.addColorStop(0.35, "#b7c2cc");
  body.addColorStop(0.7, "#6d7a88");
  body.addColorStop(1, "#3d4854");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-46, 8);
  ctx.quadraticCurveTo(-44, -4, -30, -8);
  ctx.quadraticCurveTo(-18, -16, -4, -14);
  ctx.quadraticCurveTo(10, -20, 24, -12);
  ctx.quadraticCurveTo(42, -8, 50, 2);
  ctx.quadraticCurveTo(52, 8, 46, 12);
  ctx.lineTo(-40, 13);
  ctx.quadraticCurveTo(-48, 12, -46, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#151c24";
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.quadraticCurveTo(-2, -18, 16, -12);
  ctx.lineTo(12, -3);
  ctx.lineTo(-14, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(122,215,255,0.42)";
  ctx.fill();

  ctx.fillStyle = "#0d1218";
  ctx.beginPath();
  ctx.ellipse(-24, 13, 9, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(26, 13, 9, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d5dee6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-24, 13, 5, 0, Math.PI * 2);
  ctx.arc(26, 13, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#8a97a4";
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.lineTo(-24, 18);
  ctx.moveTo(-29, 13);
  ctx.lineTo(-19, 13);
  ctx.moveTo(26, 8);
  ctx.lineTo(26, 18);
  ctx.moveTo(21, 13);
  ctx.lineTo(31, 13);
  ctx.stroke();

  ctx.fillStyle = "#f4fbff";
  ctx.shadowColor = "#9be7ff";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(42, 1, 6, 2.8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff4d4d";
  ctx.fillRect(-47, 3, 6, 3.5);

  ctx.fillStyle = "#1c242e";
  ctx.fillRect(-10, -24, 28, 3.5);
  ctx.fillRect(14, -24, 3.5, 10);
  ctx.fillStyle = "#2a3340";
  ctx.fillRect(8, 2, 10, 5);

  const glow = 0.4 + Math.sin(time / 220) * 0.16;
  ctx.strokeStyle = `rgba(122, 215, 255, ${glow})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, 10, 56, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPedestal(ctx: CanvasRenderingContext2D, x: number, y: number, kind: "boat" | "golf", time: number) {
  ctx.fillStyle = "#1a2430";
  ctx.fillRect(x - 10, y, 20, 16);
  ctx.fillStyle = "rgba(122,215,255,0.18)";
  ctx.fillRect(x - 12, y - 4, 24, 6);
  ctx.strokeStyle = "rgba(192, 132, 255, 0.8)";
  ctx.lineWidth = 1.4;
  const bob = Math.sin(time / 240 + x) * 2;
  ctx.save();
  ctx.translate(x, y - 16 + bob);
  if (kind === "boat") {
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(12, 4);
    ctx.lineTo(7, 10);
    ctx.lineTo(-7, 10);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(0, -8);
    ctx.lineTo(8, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(2, 10, 8, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGarage(ctx: CanvasRenderingContext2D, b: Building, time: number, tier: number) {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const w = b.w * TILE;
  const h = b.h * TILE;

  ctx.fillStyle = "#101820";
  roundRect(ctx, x + 6, y + 18, w - 12, h - 24, 8);
  ctx.fill();

  const glass = ctx.createLinearGradient(x, y, x + w, y + h);
  glass.addColorStop(0, "rgba(90, 210, 255, 0.16)");
  glass.addColorStop(1, "rgba(180, 80, 220, 0.12)");
  ctx.fillStyle = glass;
  roundRect(ctx, x + 14, y + 28, w - 28, h - 46, 6);
  ctx.fill();

  ctx.strokeStyle = "#5ce1ff";
  ctx.shadowColor = "#5ce1ff";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 2.4;
  roundRect(ctx, x + 12, y + 26, w - 24, h - 42, 8);
  ctx.stroke();
  ctx.strokeStyle = "#e070ff";
  ctx.shadowColor = "#e070ff";
  roundRect(ctx, x + 8, y + 22, w - 16, h - 34, 10);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#ffe08a";
  ctx.font = uiFont(700, 12);
  ctx.textAlign = "center";
  ctx.fillText("TROPHY GARAGE", x + w / 2, y + 20);

  drawPorsche(ctx, x + w / 2, y + h / 2 + 18, time);
  drawPedestal(ctx, x + 42, y + h - 58, "boat", time);
  drawPedestal(ctx, x + w - 42, y + h - 58, "golf", time);

  if (tier >= 2) {
    ctx.fillStyle = "rgba(92,225,255,0.35)";
    ctx.fillRect(x + 20, y + 32, w - 40, 3);
  }
}

function drawPad(ctx: CanvasRenderingContext2D, b: Building, time: number, tier: number) {
  const cx = (b.x + b.w / 2) * TILE;
  const cy = (b.y + b.h / 2) * TILE + 6;
  ctx.fillStyle = "#121820";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 90, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5ef0ff";
  ctx.shadowColor = "#5ef0ff";
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 66, 36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(192,132,255,0.8)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 42, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  const hull = ctx.createLinearGradient(cx, cy - 52, cx, cy + 12);
  hull.addColorStop(0, "#e8eefc");
  hull.addColorStop(1, "#6a7688");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 54);
  ctx.quadraticCurveTo(cx + 16, cy - 10, cx + 12, cy + 10);
  ctx.lineTo(cx - 12, cy + 10);
  ctx.quadraticCurveTo(cx - 16, cy - 10, cx, cy - 54);
  ctx.fill();
  ctx.fillStyle = "#6d5cff";
  ctx.beginPath();
  ctx.arc(cx, cy - 18, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff6b4a";
  ctx.fillRect(cx - 5, cy + 10, 10, 12 + Math.sin(time / 70) * 4);
  ctx.fillStyle = "#2a3340";
  ctx.fillRect(cx + 48, cy - 36, 7, 58);
  ctx.fillRect(cx + 34, cy - 36, 28, 6);
  ctx.fillStyle = "#5ef0ff";
  ctx.fillRect(cx + 50, cy - 30, 3, 8);
  if (tier >= 3) {
    ctx.strokeStyle = "rgba(240,193,74,0.7)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 78, 42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLot(ctx: CanvasRenderingContext2D, b: Building, time: number, tier: number) {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const w = b.w * TILE;
  ctx.fillStyle = "#141a22";
  roundRect(ctx, x + 12, y + 18, 110, 72, 8);
  ctx.fill();
  ctx.strokeStyle = "#f0c14a";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#f0c14a";
  ctx.font = uiFont(700, 11);
  ctx.textAlign = "center";
  ctx.fillText("4 KILL TESTS", x + 67, y + 38);
  ctx.fillStyle = "#d5dbe6";
  ctx.font = uiFont(600, 10);
  ctx.fillText("PARK  ·  KILL  ·  SURVIVE", x + 67, y + 56);
  const blink = Math.sin(time / 180) > 0;
  ctx.fillStyle = blink ? "#ffe08a" : "#8a7040";
  ctx.beginPath();
  ctx.arc(x + 40, y + 74, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? "#8a7040" : "#ffe08a";
  ctx.beginPath();
  ctx.arc(x + 94, y + 74, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a3340";
  ctx.fillRect(x + w - 78, y + 36, 8, 52);
  ctx.fillStyle = "#e24b4b";
  ctx.fillRect(x + w - 78, y + 36, 44, 8);
  if (tier >= 2) {
    ctx.strokeStyle = "rgba(240,193,74,0.45)";
    ctx.strokeRect(x + 8, y + 12, w - 16, b.h * TILE - 24);
  }
}

export function drawHologram(
  ctx: CanvasRenderingContext2D,
  b: Building,
  time: number,
  silhouette: string,
  label: string,
) {
  const x = (b.x + b.w / 2) * TILE;
  const y = b.y * TILE + 8;
  const bob = Math.sin(time / 260) * 3;
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.strokeStyle = "#9be7ff";
  ctx.shadowColor = "#9be7ff";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "rgba(122, 215, 255, 0.2)";
  ctx.lineWidth = 2;
  if (silhouette === "car") {
    ctx.strokeRect(x - 28, y + bob, 56, 16);
    ctx.beginPath();
    ctx.arc(x - 16, y + 18 + bob, 5, 0, Math.PI * 2);
    ctx.arc(x + 16, y + 18 + bob, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (silhouette === "boat") {
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 10 + bob);
    ctx.lineTo(x + 30, y + 10 + bob);
    ctx.lineTo(x + 18, y + 22 + bob);
    ctx.lineTo(x - 18, y + 22 + bob);
    ctx.closePath();
    ctx.stroke();
  } else if (silhouette === "rod") {
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 22 + bob);
    ctx.lineTo(x + 16, y - 10 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 18, y - 8 + bob, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (silhouette === "clubs" || silhouette === "golf") {
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 20 + bob);
    ctx.lineTo(x - 2, y - 12 + bob);
    ctx.lineTo(x + 10, y - 8 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 20 + bob, 12, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (silhouette === "charter") {
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 12 + bob);
    ctx.lineTo(x + 22, y + 12 + bob);
    ctx.lineTo(x + 12, y + 22 + bob);
    ctx.lineTo(x - 12, y + 22 + bob);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 12 + bob);
    ctx.lineTo(x, y - 8 + bob);
    ctx.lineTo(x + 12, y + 4 + bob);
    ctx.stroke();
  } else if (silhouette === "house") {
    ctx.strokeRect(x - 16, y + 2 + bob, 32, 20);
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 4 + bob);
    ctx.lineTo(x, y - 12 + bob);
    ctx.lineTo(x + 20, y + 4 + bob);
    ctx.stroke();
  } else if (silhouette === "trip") {
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 18 + bob);
    ctx.lineTo(x - 4, y - 8 + bob);
    ctx.lineTo(x + 8, y + 6 + bob);
    ctx.lineTo(x + 18, y - 4 + bob);
    ctx.lineTo(x + 22, y + 18 + bob);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(x, y + 8 + bob, 16, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = uiFont(700, 10);
  ctx.textAlign = "center";
  ctx.fillStyle = "#e8fbff";
  ctx.fillText(label.length > 22 ? `${label.slice(0, 20)}…` : label, x, y - 10 + bob);
}

export function drawTree(ctx: CanvasRenderingContext2D, tree: Tree, time: number) {
  const x = tree.x * TILE + 16;
  const y = tree.y * TILE + 26;
  const sway = Math.sin(time / 640 + tree.x * 0.7) * 1.2;
  const tall = tree.kind === 0 ? 62 : tree.kind === 1 ? 54 : 70;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2118";
  ctx.fillRect(x - 2.5, y - 6, 5, 16);
  const greens = tree.kind === 1 ? ["#0d2418", "#143322", "#1b4330"] : ["#0b1f16", "#123024", "#18402c"];
  for (let i = 0; i < 3; i++) {
    const top = y - tall + i * 12;
    ctx.fillStyle = greens[i] ?? "#123024";
    ctx.beginPath();
    ctx.moveTo(x + sway * (1 - i * 0.2), top);
    ctx.lineTo(x + 22 - i * 2, top + 24);
    ctx.lineTo(x - 22 + i * 2, top + 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(240, 176, 74, 0.08)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Dir,
  frame: number,
  heroId: string,
  walking: boolean,
  attacking = false,
  time = 0,
) {
  const id: HeroId = isHeroId(heroId) ? heroId : "jonathan";
  drawHero(ctx, id, x, y, dir, frame, walking, attacking, time);
}

export function drawNameplate(ctx: CanvasRenderingContext2D, x: number, y: number, name: string) {
  ctx.font = uiFont(700, 12);
  const w = Math.max(44, ctx.measureText(name).width + 14);
  ctx.fillStyle = "rgba(10,14,22,0.86)";
  roundRect(ctx, x - w / 2, y - 86, w, 16, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(122,215,255,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#e8fbff";
  ctx.textAlign = "center";
  ctx.fillText(name, x, y - 74);
}

export function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  ctx.font = uiFont(600, 12);
  const w = Math.min(260, Math.max(120, ctx.measureText(text).width + 18));
  const left = x - w / 2;
  const top = y - 118;
  ctx.fillStyle = "rgba(10,14,22,0.94)";
  ctx.strokeStyle = "rgba(240,193,74,0.55)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, left, top, w, 32, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, top + 32);
  ctx.lineTo(x, top + 40);
  ctx.lineTo(x + 6, top + 32);
  ctx.fillStyle = "rgba(10,14,22,0.94)";
  ctx.fill();
  ctx.fillStyle = "#f4efe4";
  ctx.textAlign = "center";
  const shown = ctx.measureText(text).width > w - 14 ? text.slice(0, 40) + "…" : text;
  ctx.fillText(shown, x, top + 20);
}

export function drawSeasonLandmarks(ctx: CanvasRenderingContext2D, time: number, unlocked: number[]) {
  if (unlocked.includes(10)) {
    const x = 34 * TILE;
    const y = 32 * TILE;
    ctx.fillStyle = "#2a2418";
    ctx.fillRect(x + 10, y + 18, 16, 10);
    ctx.fillStyle = "#f0c14a";
    ctx.shadowColor = "#f0c14a";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 18);
    ctx.lineTo(x + 18, y + 2);
    ctx.lineTo(x + 28, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (unlocked.includes(25)) {
    const x = 44 * TILE;
    const y = 28 * TILE;
    const wave = Math.sin(time / 200) * 3;
    ctx.fillStyle = "#3a3018";
    ctx.fillRect(x + 4, y, 4, 36);
    ctx.fillStyle = "#7ad7ff";
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 4);
    ctx.lineTo(x + 34 + wave, y + 10);
    ctx.lineTo(x + 8, y + 18);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawNightAtmosphere(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.78);
  g.addColorStop(0, "rgba(8,12,20,0)");
  g.addColorStop(1, "rgba(4,6,12,0.42)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawMinimap(
  ctx: CanvasRenderingContext2D,
  world: World,
  playerX: number,
  playerY: number,
  w: number,
  h: number,
) {
  ctx.clearRect(0, 0, w, h);
  const sx = w / (COLS * TILE);
  const sy = h / (ROWS * TILE);
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const tile = tileAt(world, x, y);
      ctx.fillStyle =
        tile === T_WATER ? "#123044" : tile === T_PATH || tile === T_PLAZA ? "#2a313c" : tile === T_LOT ? "#171c24" : "#0e1c16";
      ctx.fillRect(x * TILE * sx, y * TILE * sy, TILE * sx + 0.5, TILE * sy + 0.5);
    }
  }
  for (const b of world.buildings) {
    ctx.fillStyle = b.id === "garage" ? "#5ce1ff" : b.id === "hq" ? "#f0c14a" : "#3a4656";
    ctx.fillRect(b.x * TILE * sx, b.y * TILE * sy, b.w * TILE * sx, b.h * TILE * sy);
  }
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.arc(playerX * sx, playerY * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0a0e16";
  ctx.lineWidth = 1;
  ctx.stroke();
}

export type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string };

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

export function npcPixel(npc: Npc): { x: number; y: number } {
  return { x: npc.x * TILE, y: npc.y * TILE };
}
