import type { Bot, CombatWorld, Enemy } from "@/lib/combat";
import { gearTier } from "@/lib/combat";
import { TILE } from "./types";

export type FloatText = { x: number; y: number; text: string; life: number; color: string };
export type Orb = { x: number; y: number; tx: number; ty: number; life: number };
export type Shockwave = { x: number; y: number; life: number; max: number };

const UI_FONT = "Rajdhani, Inter, Space Grotesk, sans-serif";

function uiFont(weight: number, size: number) {
  const family =
    typeof document !== "undefined" ? getComputedStyle(document.body).fontFamily || UI_FONT : UI_FONT;
  return `${weight} ${size}px ${family}`;
}

export function enemyPixel(enemy: Enemy): { x: number; y: number } {
  return { x: enemy.x * TILE, y: enemy.y * TILE };
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  if (enemy.status === "slain") return;
  const { x, y } = enemyPixel(enemy);
  const bob = Math.sin(time / 220 + enemy.x) * 2.4;
  const boss = enemy.kind === "boss";
  const mirage = enemy.kind === "mirage";
  const openLoop = enemy.kind === "open_loop";

  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(x, y + 16, boss ? 38 : 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(boss ? 1.7 : 1.55, boss ? 1.7 : 1.55);
  ctx.translate(-x, -y);

  if (mirage) {
    ctx.globalAlpha = 0.7 + Math.sin(time / 180) * 0.18;
    const g = ctx.createRadialGradient(x, y - 8 + bob, 2, x, y - 4 + bob, 20);
    g.addColorStop(0, "#f3e8ff");
    g.addColorStop(1, "#7c5cff");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y - 6 + bob, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x - 4, y - 10 + bob, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 10 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (openLoop) {
    drawWraith(ctx, x, y, bob, time);
  } else if (boss) {
    drawTitan(ctx, x, y, bob, time);
  } else {
    drawGlitchBeast(ctx, x, y, bob, time);
  }
  ctx.restore();

  const width = boss ? 72 : 48;
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.fillStyle = "rgba(10,14,22,0.82)";
  ctx.fillRect(x - width / 2, y - (boss ? 72 : 52) + bob, width, 5);
  ctx.fillStyle = ratio > 0.4 ? "#5ce1ff" : "#f0c14a";
  ctx.fillRect(x - width / 2, y - (boss ? 72 : 52) + bob, width * ratio, 5);

  ctx.font = uiFont(700, 11);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f4efe4";
  const short = enemy.name.length > 18 ? `${enemy.name.slice(0, 16)}…` : enemy.name;
  ctx.fillText(short, x, y - (boss ? 76 : 56) + bob);
  if (openLoop && enemy.finishLine) {
    ctx.font = uiFont(700, 10);
    const label = `Finish Line: ${enemy.finishLine}`;
    const plate = Math.min(280, Math.max(140, ctx.measureText(label).width + 16));
    ctx.fillStyle = "rgba(48, 22, 78, 0.9)";
    ctx.fillRect(x - plate / 2, y + 36 + bob, plate, 16);
    ctx.fillStyle = "#f3e8ff";
    const shown = ctx.measureText(label).width > plate - 10 ? `${label.slice(0, 46)}…` : label;
    ctx.fillText(shown, x, y + 48 + bob);
  }

  const badge = enemy.status === "needs_you" ? "!" : enemy.status === "review" ? "?" : enemy.status === "blocked" ? "!" : "";
  if (badge) {
    const bounce = Math.sin(time / 140) * 3;
    ctx.fillStyle = enemy.status === "review" ? "#4aa3e0" : enemy.status === "blocked" ? "#e24b4b" : "#f0c14a";
    ctx.beginPath();
    ctx.arc(x + 22, y - 50 + bounce, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a0e16";
    ctx.font = uiFont(700, 12);
    ctx.fillText(badge, x + 22, y - 46 + bounce);
  }

  if (enemy.status === "needs_you" || enemy.status === "review") {
    ctx.strokeStyle = enemy.status === "review" ? "rgba(120,190,255,0.8)" : "rgba(240,193,74,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 4, boss ? 46 : 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGlitchBeast(ctx: CanvasRenderingContext2D, x: number, y: number, bob: number, time: number) {
  const jitter = Math.sin(time / 40 + x) * 1.4;
  ctx.save();
  ctx.translate(x + jitter, y + bob);
  const body = ctx.createLinearGradient(-16, -22, 16, 10);
  body.addColorStop(0, "#2a1830");
  body.addColorStop(1, "#0c0810");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.lineTo(-12, -8);
  ctx.lineTo(-20, -20);
  ctx.lineTo(-6, -14);
  ctx.lineTo(-2, -26);
  ctx.lineTo(4, -14);
  ctx.lineTo(18, -22);
  ctx.lineTo(14, -8);
  ctx.lineTo(18, 10);
  ctx.lineTo(8, 6);
  ctx.lineTo(0, 12);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ff4d8a";
  ctx.shadowColor = "#ff4d8a";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff5a7a";
  ctx.shadowColor = "#ff5a7a";
  ctx.shadowBlur = 8;
  ctx.fillRect(-7, -9, 4, 3.5);
  ctx.fillRect(4, -9, 4, 3.5);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(192,132,255,0.85)";
  ctx.beginPath();
  ctx.moveTo(-10, 2);
  ctx.lineTo(-2, 6);
  ctx.lineTo(10, 3);
  ctx.stroke();
  ctx.restore();
}

function drawTitan(ctx: CanvasRenderingContext2D, x: number, y: number, bob: number, time: number) {
  ctx.save();
  ctx.translate(x, y + bob);
  const body = ctx.createLinearGradient(-22, -40, 22, 16);
  body.addColorStop(0, "#3a2048");
  body.addColorStop(0.5, "#1a1020");
  body.addColorStop(1, "#0a0810");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-20, 12);
  ctx.lineTo(-24, -16);
  ctx.lineTo(-12, -36);
  ctx.lineTo(0, -44);
  ctx.lineTo(14, -34);
  ctx.lineTo(24, -14);
  ctx.lineTo(20, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#c084ff";
  ctx.shadowColor = "#c084ff";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  const crack = 0.45 + Math.sin(time / 160) * 0.25;
  ctx.strokeStyle = `rgba(255, 70, 110, ${crack})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -28);
  ctx.lineTo(-2, -12);
  ctx.lineTo(-8, 2);
  ctx.moveTo(8, -24);
  ctx.lineTo(4, -8);
  ctx.lineTo(10, 6);
  ctx.stroke();
  ctx.fillStyle = "#ff6b8a";
  ctx.shadowColor = "#ff6b8a";
  ctx.shadowBlur = 8;
  ctx.fillRect(-8, -22, 5, 4);
  ctx.fillRect(4, -22, 5, 4);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawWraith(ctx: CanvasRenderingContext2D, x: number, y: number, bob: number, time: number) {
  const glow = 0.55 + Math.sin(time / 160) * 0.25;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = `rgba(192, 132, 255, ${glow})`;
  ctx.shadowColor = "#c084ff";
  ctx.shadowBlur = 16;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, -4, 12 + i * 4, 18 + i * 3, time / 400 + i, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(0, -8, 2, 0, -4, 16);
  g.addColorStop(0, "#f3e8ff");
  g.addColorStop(1, `rgba(124, 58, 237, ${glow})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#4b1d78";
  ctx.fillRect(-4, -12, 3, 3);
  ctx.fillRect(2, -12, 3, 3);
  ctx.restore();
}

const WEAPON_COLOR: Record<string, string> = {
  jonathan: "#5ce1ff",
  mikos: "#ffb347",
  mary: "#ff9a4a",
  mettie: "#7af0ff",
  sniper: "#ff5a4a",
  brandy: "#e0b0ff",
  noggie: "#5dffc2",
  mike: "#ffe08a",
  finnie: "#ffe7a0",
  rory: "#7ad7ff",
  pinky: "#ff8aa0",
};

export function drawBotFx(
  ctx: CanvasRenderingContext2D,
  bot: Bot,
  x: number,
  y: number,
  enemy: Enemy | undefined,
  time: number,
  showTask = false,
) {
  const tier = gearTier(bot.level);
  if (tier > 1) {
    ctx.strokeStyle = tier >= 4 ? "rgba(240,193,74,0.9)" : tier === 3 ? "rgba(190,220,255,0.8)" : "rgba(205,140,70,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 16, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.font = uiFont(700, 11);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe08a";
  ctx.fillText(`Lv ${bot.level}`, x, y + 38);

  if (bot.status === "WORKING" && enemy && enemy.status !== "slain") {
    const ex = enemy.x * TILE;
    const ey = enemy.y * TILE;
    const swing = Math.sin(time / 90);
    const color = WEAPON_COLOR[bot.id] ?? "#fff";
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.lineCap = "round";

    if (bot.id === "sniper") {
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(ex, ey - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 10);
      ctx.lineTo(x + (ex - x) * (0.55 + swing * 0.08), y + (ey - y) * 0.55);
      ctx.stroke();
    } else if (bot.id === "mary") {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.quadraticCurveTo((x + ex) / 2, Math.min(y, ey) - 28, ex, ey - 8);
      ctx.stroke();
    } else if (bot.id === "mettie") {
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6 + time / 400;
        const px = x + 18 + Math.cos(a) * 12;
        const py = y - 6 + Math.sin(a) * 14;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 0.25 + Math.sin(time / 120) * 0.1;
      ctx.beginPath();
      ctx.arc(x, y - 4, 22 + swing * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.quadraticCurveTo(x + (ex - x) * 0.3, y - 28 + swing * 8, x + (ex - x) * (0.5 + swing * 0.08), y + (ey - y) * 0.45);
      ctx.stroke();
    }

    if (Math.floor(time / 220) % 2 === 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ex, ey - 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const mark = bot.status === "NEEDS_YOU" || bot.status === "BLOCKED" ? "!" : bot.status === "REVIEW" ? "?" : "";
  if (mark) {
    const bounce = Math.sin(time / 150) * 3;
    ctx.fillStyle = bot.status === "REVIEW" ? "#4aa3e0" : bot.status === "BLOCKED" ? "#e24b4b" : "#f0c14a";
    ctx.beginPath();
    ctx.arc(x + 18, y - 72 + bounce, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a0e16";
    ctx.font = uiFont(700, 11);
    ctx.fillText(mark, x + 18, y - 69 + bounce);
  }

  if (showTask && bot.task && bot.status !== "IDLE") {
    ctx.font = uiFont(600, 11);
    const label = bot.task.length > 28 ? `${bot.task.slice(0, 26)}…` : bot.task;
    const w = Math.min(160, ctx.measureText(label).width + 12);
    ctx.fillStyle = "rgba(10,14,22,0.92)";
    ctx.fillRect(x - w / 2, y - 102, w, 16);
    ctx.fillStyle = "#e8fbff";
    ctx.fillText(label, x, y - 90);
  }
}

export function drawBuildingDamage(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, time: number) {
  ctx.strokeStyle = "rgba(255,90,90,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 20);
  ctx.lineTo(x + 28, y + 48);
  ctx.lineTo(x + 22, y + 70);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const rise = (time / 30 + i * 16) % 40;
    ctx.fillStyle = `rgba(80,80,90,${0.35 - rise / 140})`;
    ctx.beginPath();
    ctx.arc(x + w / 2 + i * 6, y + 10 - rise, 6 + i, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTierBadge(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number) {
  const labels = ["", "Starter", "Branded", "Tower", "Citadel"];
  ctx.fillStyle = "rgba(10,14,22,0.82)";
  ctx.fillRect(x, y, 68, 14);
  ctx.strokeStyle = "rgba(240,193,74,0.4)";
  ctx.strokeRect(x, y, 68, 14);
  ctx.fillStyle = "#ffe08a";
  ctx.font = uiFont(700, 10);
  ctx.textAlign = "left";
  ctx.fillText(`T${tier} ${labels[tier] ?? ""}`, x + 4, y + 11);
}

export function drawFloats(ctx: CanvasRenderingContext2D, floats: FloatText[]) {
  ctx.font = uiFont(700, 18);
  ctx.textAlign = "center";
  for (const item of floats) {
    ctx.globalAlpha = Math.max(0, item.life);
    ctx.fillStyle = item.color;
    ctx.shadowColor = item.color;
    ctx.shadowBlur = 8;
    ctx.fillText(item.text, item.x, item.y);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

export function drawOrbs(ctx: CanvasRenderingContext2D, orbs: Orb[]) {
  for (const orb of orbs) {
    ctx.fillStyle = "#ffe08a";
    ctx.shadowColor = "#ffe08a";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

export function drawShockwaves(ctx: CanvasRenderingContext2D, waves: Shockwave[]) {
  for (const wave of waves) {
    const t = 1 - wave.life / wave.max;
    ctx.strokeStyle = `rgba(240, 193, 74, ${wave.life / wave.max})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, 12 + t * 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(92, 225, 255, ${(wave.life / wave.max) * 0.7})`;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, 6 + t * 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function liveEnemies(world: CombatWorld | null): Enemy[] {
  return world?.enemies.filter((enemy) => enemy.status !== "slain") ?? [];
}
