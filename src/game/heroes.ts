import type { Dir } from "./types";

export type HeroId =
  | "jonathan"
  | "mikos"
  | "mary"
  | "mettie"
  | "sniper"
  | "brandy"
  | "noggie"
  | "mike"
  | "finnie"
  | "rory"
  | "pinky";

type HeroLook = {
  armor: string;
  trim: string;
  cape: string;
  glow: string;
  skin: string;
  bulk: number;
  hood: boolean;
};

const LOOKS: Record<HeroId, HeroLook> = {
  jonathan: { armor: "#1b2c4a", trim: "#7ad7ff", cape: "#16325c", glow: "#5ce1ff", skin: "#e7b892", bulk: 1.08, hood: false },
  mikos: { armor: "#3a2a14", trim: "#f0c14a", cape: "#5a3d12", glow: "#ffb347", skin: "#e0b08a", bulk: 1, hood: false },
  mary: { armor: "#3a1830", trim: "#ff6fb5", cape: "#5a2048", glow: "#ff9a4a", skin: "#f0c2a8", bulk: 0.9, hood: true },
  mettie: { armor: "#1c2834", trim: "#5ce1ff", cape: "#243848", glow: "#7af0ff", skin: "#d7a888", bulk: 1.28, hood: false },
  sniper: { armor: "#1a2420", trim: "#ff4d4d", cape: "#243028", glow: "#ff5a4a", skin: "#d2a07c", bulk: 0.96, hood: true },
  brandy: { armor: "#2a1840", trim: "#c084ff", cape: "#3d2460", glow: "#e0b0ff", skin: "#efc0aa", bulk: 0.94, hood: false },
  noggie: { armor: "#10241c", trim: "#3dffb0", cape: "#163028", glow: "#5dffc2", skin: "#e2b894", bulk: 0.88, hood: true },
  mike: { armor: "#1c2438", trim: "#f0c14a", cape: "#24304a", glow: "#ffe08a", skin: "#dcb08c", bulk: 1.04, hood: false },
  finnie: { armor: "#2a2414", trim: "#f0c14a", cape: "#3a3018", glow: "#ffe7a0", skin: "#ebc2a4", bulk: 1.12, hood: false },
  rory: { armor: "#142433", trim: "#5ce1ff", cape: "#1c3348", glow: "#7ad7ff", skin: "#e0b898", bulk: 0.94, hood: false },
  pinky: { armor: "#3a1824", trim: "#ff5d7a", cape: "#5a2030", glow: "#ff8aa0", skin: "#efb8a4", bulk: 1.1, hood: false },
};

function glowStroke(ctx: CanvasRenderingContext2D, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
}

export function drawHero(
  ctx: CanvasRenderingContext2D,
  id: HeroId,
  x: number,
  y: number,
  dir: Dir,
  frame: number,
  walking: boolean,
  attacking: boolean,
  time: number,
) {
  const look = LOOKS[id];
  const bob = walking ? Math.sin(frame * 0.35) * 1.8 : Math.sin(time / 420) * 0.7;
  const stride = walking ? Math.sin(frame * 0.35) * 4.2 : 0;
  const face = dir === "left" ? -1 : 1;
  const swing = attacking ? Math.sin(time / 90) : 0;
  const b = look.bulk;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(face * 2.05, 2.05);

  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(0, 17, 15 * b, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = look.cape;
  ctx.beginPath();
  ctx.moveTo(-7 * b, -10);
  ctx.quadraticCurveTo(-20 * b - swing * 4, 6, -11 * b, 20);
  ctx.lineTo(7 * b, 18);
  ctx.quadraticCurveTo(5, 2, 8 * b, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = look.trim;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(-2, -8, 3, 22);
  ctx.globalAlpha = 1;

  ctx.fillStyle = look.armor;
  ctx.beginPath();
  ctx.moveTo(-7 * b, 15);
  ctx.lineTo(-5 * b, 2 + stride);
  ctx.lineTo(-1, 2 + stride);
  ctx.lineTo(-2, 15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 15);
  ctx.lineTo(2, 2 - stride);
  ctx.lineTo(6 * b, 2 - stride);
  ctx.lineTo(7 * b, 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = look.trim;
  ctx.fillRect(-6 * b, 13, 5, 2);
  ctx.fillRect(2, 13, 5, 2);

  const body = ctx.createLinearGradient(-12, -18, 12, 10);
  body.addColorStop(0, look.trim);
  body.addColorStop(0.16, look.armor);
  body.addColorStop(1, "#070b12");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-10 * b, -13);
  ctx.lineTo(10 * b, -13);
  ctx.lineTo(8.5 * b, 7);
  ctx.lineTo(-8.5 * b, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = look.trim;
  ctx.beginPath();
  ctx.moveTo(-11 * b, -12);
  ctx.lineTo(-6 * b, -16);
  ctx.lineTo(-4 * b, -10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11 * b, -12);
  ctx.lineTo(6 * b, -16);
  ctx.lineTo(4 * b, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = look.skin;
  ctx.beginPath();
  ctx.ellipse(1, -19, 6.4, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (look.hood) {
    ctx.fillStyle = look.cape;
    ctx.beginPath();
    ctx.ellipse(0.4, -21, 8.2, 8.4, 0, Math.PI * 0.95, Math.PI * 2.15);
    ctx.fill();
    ctx.fillStyle = look.armor;
    ctx.beginPath();
    ctx.ellipse(1, -20.5, 6.8, 5.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = look.armor;
    ctx.beginPath();
    ctx.ellipse(1, -22, 7, 4.6, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.trim;
    ctx.fillRect(-1, -26, 4, 3);
  }

  if (dir !== "up") {
    ctx.fillStyle = look.glow;
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = 6;
    ctx.fillRect(2.4, -19.2, 2.4, 1.5);
    ctx.shadowBlur = 0;
  }

  drawWeapon(ctx, id, look, swing, attacking, time);
  ctx.restore();
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  id: HeroId,
  look: HeroLook,
  swing: number,
  attacking: boolean,
  time: number,
) {
  ctx.save();
  if (id === "jonathan") {
    ctx.rotate(-0.72 + swing * 0.6);
    glowStroke(ctx, look.glow, 4.4);
    ctx.beginPath();
    ctx.moveTo(8, 4);
    ctx.lineTo(36, -22);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e8fbff";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = look.trim;
    ctx.fillRect(6, 2, 6, 3);
    if (attacking) {
      ctx.strokeStyle = "rgba(92,225,255,0.6)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(12, -4, 24, -1.3, 0.45);
      ctx.stroke();
    }
  } else if (id === "mikos") {
    glowStroke(ctx, look.glow, 2.6);
    ctx.beginPath();
    ctx.moveTo(7, 1);
    ctx.lineTo(20, -13 + swing * 5);
    ctx.moveTo(-7, 2);
    ctx.lineTo(-18, -11 - swing * 4);
    ctx.stroke();
    ctx.fillStyle = look.trim;
    ctx.fillRect(5, 0, 4, 3);
    ctx.fillRect(-9, 1, 4, 3);
  } else if (id === "mary") {
    glowStroke(ctx, look.glow, 2.2);
    ctx.beginPath();
    ctx.arc(13, -6, 13, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = "#ffe0b0";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(13, -18);
    ctx.lineTo(13, 6);
    ctx.stroke();
    if (attacking) {
      ctx.strokeStyle = look.trim;
      ctx.shadowColor = look.trim;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, -6);
      ctx.lineTo(40, -11);
      ctx.stroke();
    }
  } else if (id === "mettie") {
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = look.glow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = 18 + Math.cos(a) * 12;
      const py = -3 + Math.sin(a) * 14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "rgba(92,225,255,0.18)";
    ctx.fill();
    ctx.shadowBlur = 0;
    glowStroke(ctx, look.glow, 2.4);
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-14, -8 + swing * 3);
    ctx.stroke();
  } else if (id === "sniper") {
    ctx.fillStyle = "#151b20";
    ctx.fillRect(6, -8, 26, 3.4);
    ctx.fillRect(10, -11, 6, 3);
    glowStroke(ctx, look.glow, 1.5);
    ctx.beginPath();
    ctx.moveTo(32, -6.4);
    ctx.lineTo(54, -6.4);
    ctx.stroke();
  } else if (id === "brandy") {
    glowStroke(ctx, look.glow, 2.4);
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(13, -24);
    ctx.stroke();
    ctx.fillStyle = look.trim;
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(13, -30);
    ctx.lineTo(19, -22);
    ctx.lineTo(13, -14);
    ctx.lineTo(7, -22);
    ctx.closePath();
    ctx.fill();
  } else if (id === "noggie") {
    glowStroke(ctx, look.glow, 2.2);
    ctx.beginPath();
    ctx.moveTo(7, 2);
    ctx.lineTo(18, -9 + swing * 6);
    ctx.moveTo(-5, 3);
    ctx.lineTo(-14, -8 - swing * 5);
    ctx.stroke();
  } else if (id === "mike") {
    glowStroke(ctx, look.glow, 2.6);
    ctx.beginPath();
    ctx.moveTo(6, 12);
    ctx.lineTo(15, -26);
    ctx.stroke();
    ctx.fillStyle = "rgba(240,193,74,0.4)";
    ctx.fillRect(10, -32, 12, 7);
    ctx.strokeStyle = look.trim;
    ctx.strokeRect(10, -32, 12, 7);
  } else if (id === "finnie") {
    glowStroke(ctx, look.glow, 2.8);
    ctx.beginPath();
    ctx.moveTo(7, 14);
    ctx.lineTo(13, -24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.lineTo(20, -26);
    ctx.lineTo(13, -14);
    ctx.stroke();
  } else if (id === "rory") {
    ctx.fillStyle = "#1a2430";
    ctx.fillRect(6, -7, 18, 3.8);
    glowStroke(ctx, look.glow, 1.6);
    ctx.beginPath();
    ctx.moveTo(24, -5);
    ctx.lineTo(34, -5);
    ctx.stroke();
    const droneY = -30 + Math.sin(time / 180) * 2.4;
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#243444";
    ctx.beginPath();
    ctx.ellipse(20, droneY, 7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.glow;
    ctx.fillRect(18, droneY - 1, 3.4, 2);
    ctx.strokeStyle = "rgba(122,215,255,0.45)";
    ctx.beginPath();
    ctx.arc(20, droneY, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.rotate(-0.52 + swing * 0.45);
    glowStroke(ctx, look.glow, 3.2);
    ctx.beginPath();
    ctx.moveTo(7, 5);
    ctx.lineTo(28, -16);
    ctx.stroke();
    ctx.fillStyle = look.trim;
    ctx.fillRect(5, 3, 6, 3);
  }
  ctx.restore();
}

export function isHeroId(value: string): value is HeroId {
  return value in LOOKS;
}
