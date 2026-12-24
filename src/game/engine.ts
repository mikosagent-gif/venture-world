import type { Bot, CombatWorld, Enemy } from "@/lib/combat";
import { enemyPixel, liveEnemies, type FloatText, type Orb, type Shockwave } from "./combat-draw";
import { findPath } from "./path";
import { drawMinimap, npcPixel, type Particle } from "./render";
import { ThreeWorld } from "./three-world";
import type { Building, Dir, Npc, World } from "./types";
import { TILE } from "./types";
import { buildingAt, createWorld, doorPixel, isWalkable, nearestWalkable } from "./world";

export type HudHint = {
  prompt: string;
  nearBuilding: Building | null;
  nearNpc: Npc | null;
  nearEnemy: Enemy | null;
  dialogue: { name: string; quote: string } | null;
};

type EngineEvents = {
  onHint: (hint: HudHint) => void;
  onEnter: (building: Building) => void;
  onTalk: (npc: Npc) => void;
  onEnemy: (enemy: Enemy) => void;
  onBot: (botId: string) => void;
};

const SPEED = 150;
const SPRINT = 232;

export class GameEngine {
  world: World;
  canvas: HTMLCanvasElement;
  mini: HTMLCanvasElement | null = null;
  view3d: ThreeWorld;
  keys = new Set<string>();
  player = { x: 39 * TILE + 16, y: 33 * TILE + 16, dir: "down" as Dir, frame: 0 };
  cam = { x: 0, y: 0 };
  path: { x: number; y: number }[] = [];
  enterOnArrive: Building | null = null;
  particles: Particle[] = [];
  dialogue: { name: string; quote: string; until: number } | null = null;
  paused = false;
  running = false;
  last = 0;
  raf = 0;
  events: EngineEvents;
  viewW = 800;
  viewH = 600;
  zoom = 1.28;
  cssW = 800;
  cssH = 600;
  combat: CombatWorld | null = null;
  floats: FloatText[] = [];
  orbs: Orb[] = [];
  shockwaves: Shockwave[] = [];
  visualHp = new Map<string, number>();
  shakeUntil = 0;
  lastHitAt = 0;
  openedEnemy: string | null = null;
  playerMoving = false;
  playerRunning = false;
  attackUntil = 0;

  constructor(canvas: HTMLCanvasElement, events: EngineEvents) {
    this.canvas = canvas;
    this.world = createWorld();
    this.view3d = new ThreeWorld(canvas, this.world);
    this.events = events;
  }

  start() {
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.update(dt, now);
      this.draw(now, dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.view3d.dispose();
  }

  resize(width: number, height: number) {
    this.cssW = width;
    this.cssH = height;
    this.viewW = width;
    this.viewH = height;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.view3d.resize(width, height);
  }

  zoomBy(delta: number) {
    this.view3d.zoomBy(delta);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.keys.clear();
  }

  setCombat(world: CombatWorld) {
    this.combat = world;
    for (const enemy of world.enemies) {
      if (!this.visualHp.has(enemy.id)) this.visualHp.set(enemy.id, enemy.hp);
      if (enemy.status === "slain") this.visualHp.set(enemy.id, 0);
    }
    this.syncNpcHomes();
  }

  keyDown(key: string) {
    this.keys.add(key.toLowerCase());
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key.toLowerCase())) {
      this.path = [];
      this.enterOnArrive = null;
    }
  }

  keyUp(key: string) {
    this.keys.delete(key.toLowerCase());
  }

  interact() {
    const enemy = this.nearEnemy();
    if (enemy && (enemy.status === "needs_you" || enemy.status === "review" || enemy.kind === "mirage" || enemy.kind === "open_loop")) {
      this.events.onEnemy(enemy);
      return;
    }
    const building = this.nearDoor();
    if (building) {
      this.events.onEnter(building);
      return;
    }
    const npc = this.nearNpc();
    if (npc) this.events.onBot(npc.id);
  }

  talk(npc: Npc) {
    this.dialogue = { name: npc.name, quote: npc.quote, until: performance.now() + 4200 };
    this.events.onTalk(npc);
    this.emitHint();
  }

  clickWorld(clientX: number, clientY: number) {
    const hit = this.view3d.pick(clientX, clientY);
    if (hit?.kind === "enemy") {
      const enemy = liveEnemies(this.combat).find((item) => item.id === hit.id);
      if (enemy) this.events.onEnemy(enemy);
      return;
    }
    if (hit?.kind === "bot") {
      this.events.onBot(hit.id);
      return;
    }
    if (hit?.kind === "building") {
      const building = this.world.buildings.find((item) => item.id === hit.id);
      if (building) this.goToBuilding(building, true);
      return;
    }
    if (hit?.kind === "ground") {
      const tile = nearestWalkable(this.world, Math.floor(hit.x), Math.floor(hit.z));
      if (!tile) return;
      this.walkTo(tile.x, tile.y);
      this.enterOnArrive = null;
    }
  }

  goToBuilding(building: Building, enter: boolean) {
    this.walkTo(building.doorX, building.doorY);
    this.enterOnArrive = enter ? building : null;
    if (enter && this.path.length === 0 && this.nearDoor()?.id === building.id) {
      this.enterOnArrive = null;
      this.events.onEnter(building);
    }
  }

  teleport(building: Building) {
    const door = doorPixel(building);
    this.player.x = door.x;
    this.player.y = door.y + 10;
    this.path = [];
    this.enterOnArrive = null;
    this.snapCamera();
  }

  snapToBot(botId: string) {
    const npc = this.world.npcs.find((item) => item.id === botId);
    if (!npc) return;
    const p = this.botPixel(npc);
    this.player.x = p.x;
    this.player.y = p.y + 18;
    this.path = [];
    this.snapCamera();
  }

  burst(x: number, y: number) {
    const colors = ["#ffe08a", "#ff6f91", "#7ad7ff", "#b6f0c8", "#fff"];
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * (40 + (i % 5) * 12),
        vy: Math.sin(a) * (40 + (i % 4) * 10) - 30,
        life: 1,
        color: colors[i % colors.length] ?? "#fff",
      });
    }
  }

  finishingBlow(enemy: Enemy, botId: string | null) {
    const p = enemyPixel(enemy);
    this.burst(p.x, p.y);
    this.shockwaves.push({ x: p.x, y: p.y, life: 1, max: 1 });
    this.shakeUntil = performance.now() + (enemy.kind === "boss" ? 520 : 280);
    this.attackUntil = performance.now() + 720;
    const bot = this.world.npcs.find((npc) => npc.id === botId);
    const botPos = bot ? this.botPixel(bot) : { x: this.player.x, y: this.player.y };
    for (let i = 0; i < 10; i++) {
      this.orbs.push({ x: p.x, y: p.y, tx: this.player.x, ty: this.player.y - 20, life: 1 });
      this.orbs.push({ x: p.x, y: p.y, tx: botPos.x, ty: botPos.y - 20, life: 1 });
    }
    this.floats.push({ x: p.x, y: p.y - 36, text: "FINISH!", life: 1.6, color: "#ffe08a" });
  }

  private syncNpcHomes() {
    if (!this.combat) return;
    for (const bot of this.combat.bots) {
      const npc = this.world.npcs.find((item) => item.id === bot.id);
      const building = this.world.buildings.find((item) => item.id === bot.buildingId);
      if (!npc || !building) continue;
      npc.buildingId = bot.buildingId;
      const slot = BOT_SLOT[bot.id] ?? { x: 0.2, y: 1.4 };
      npc.x = building.doorX + slot.x;
      npc.y = building.doorY + slot.y;
      npc.quote = bot.task || npc.quote;
    }
  }

  private botPixel(npc: Npc): { x: number; y: number } {
    const bot = this.combat?.bots.find((item) => item.id === npc.id);
    const base = npcPixel(npc);
    if (!bot || bot.status === "WORKING") return base;
    const phase = performance.now() / 1400 + npc.x;
    return { x: base.x + Math.cos(phase) * 18, y: base.y + Math.sin(phase) * 12 };
  }

  private walkTo(tx: number, ty: number) {
    const start = nearestWalkable(this.world, Math.floor(this.player.x / TILE), Math.floor(this.player.y / TILE));
    const goal = nearestWalkable(this.world, tx, ty);
    if (!start || !goal) return;
    this.path = findPath(this.world, start.x, start.y, goal.x, goal.y);
  }

  private update(dt: number, now: number) {
    if (this.dialogue && now > this.dialogue.until) this.dialogue = null;
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
      p.life -= dt * 0.9;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const item of this.floats) {
      item.y -= 18 * dt;
      item.life -= dt * 0.8;
    }
    this.floats = this.floats.filter((item) => item.life > 0);
    for (const orb of this.orbs) {
      orb.x += (orb.tx - orb.x) * Math.min(1, dt * 4);
      orb.y += (orb.ty - orb.y) * Math.min(1, dt * 4);
      orb.life -= dt * 0.7;
    }
    this.orbs = this.orbs.filter((orb) => orb.life > 0);
    for (const wave of this.shockwaves) wave.life -= dt * 1.6;
    this.shockwaves = this.shockwaves.filter((wave) => wave.life > 0);

    if (this.combat && now - this.lastHitAt > 700) {
      this.lastHitAt = now;
      for (const bot of this.combat.bots) {
        if (bot.status !== "WORKING" || !bot.enemyId) continue;
        const enemy = this.combat.enemies.find((item) => item.id === bot.enemyId && item.status !== "slain");
        if (!enemy) continue;
        const current = this.visualHp.get(enemy.id) ?? enemy.hp;
        const nextHp = Math.max(Math.max(4, enemy.hp * 0.35), current - (enemy.kind === "boss" ? 1.4 : 2.2));
        this.visualHp.set(enemy.id, nextHp);
        const p = enemyPixel(enemy);
        this.floats.push({
          x: p.x + (Math.random() * 10 - 5),
          y: p.y - 18,
          text: `-${Math.round(2 + Math.random() * 4)}`,
          life: 1,
          color: "#fff6c8",
        });
      }
    }

    this.playerMoving = false;
    this.playerRunning = false;
    if (!this.paused) {
      let mx = 0;
      let my = 0;
      if (this.keys.has("a") || this.keys.has("arrowleft")) mx -= 1;
      if (this.keys.has("d") || this.keys.has("arrowright")) mx += 1;
      if (this.keys.has("w") || this.keys.has("arrowup")) my -= 1;
      if (this.keys.has("s") || this.keys.has("arrowdown")) my += 1;
      const sprint = this.keys.has("shift");
      const speed = sprint ? SPRINT : SPEED;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        this.tryMove((mx / len) * speed * dt, (my / len) * speed * dt);
        this.player.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? "left" : "right") : my < 0 ? "up" : "down";
        this.player.frame += dt * 60;
        this.playerMoving = true;
        this.playerRunning = sprint;
      } else if (this.path.length > 0) {
        const next = this.path[0];
        if (next) {
          const tx = next.x * TILE + TILE / 2;
          const ty = next.y * TILE + TILE / 2;
          const dx = tx - this.player.x;
          const dy = ty - this.player.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 4) {
            this.path.shift();
            if (this.path.length === 0 && this.enterOnArrive) {
              const b = this.enterOnArrive;
              this.enterOnArrive = null;
              this.events.onEnter(b);
            }
          } else {
            this.tryMove((dx / dist) * speed * dt, (dy / dist) * speed * dt);
            this.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
            this.player.frame += dt * 60;
            this.playerMoving = true;
            this.playerRunning = sprint;
          }
        }
      } else {
        this.player.frame += dt * 20;
      }

      const close = this.nearEnemy();
      if (close && (close.status === "needs_you" || close.status === "review" || close.kind === "open_loop") && this.openedEnemy !== close.id) {
        this.openedEnemy = close.id;
        this.events.onEnemy(close);
      }
      if (!close) this.openedEnemy = null;
    }

    this.followCamera(dt);
    this.emitHint();
  }

  private tryMove(dx: number, dy: number) {
    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (this.canStand(nx, this.player.y)) this.player.x = nx;
    if (this.canStand(this.player.x, ny)) this.player.y = ny;
  }

  private canStand(x: number, y: number): boolean {
    const points = [
      [x - 6, y + 6],
      [x + 6, y + 6],
      [x - 6, y - 2],
      [x + 6, y - 2],
    ];
    return points.every(([px, py]) => isWalkable(this.world, Math.floor(px / TILE), Math.floor(py / TILE)));
  }

  private followCamera(dt: number) {
    const worldW = this.world.cols * TILE;
    const worldH = this.world.rows * TILE;
    const shake = performance.now() < this.shakeUntil ? (Math.random() - 0.5) * 8 : 0;
    const targetX = clamp(this.player.x - this.viewW / 2 + shake, 0, Math.max(0, worldW - this.viewW));
    const targetY = clamp(this.player.y - this.viewH / 2 - 72 + shake, 0, Math.max(0, worldH - this.viewH));
    const k = 1 - Math.pow(0.001, dt);
    this.cam.x += (targetX - this.cam.x) * k;
    this.cam.y += (targetY - this.cam.y) * k;
  }

  private snapCamera() {
    const worldW = this.world.cols * TILE;
    const worldH = this.world.rows * TILE;
    this.cam.x = clamp(this.player.x - this.viewW / 2, 0, Math.max(0, worldW - this.viewW));
    this.cam.y = clamp(this.player.y - this.viewH / 2 - 72, 0, Math.max(0, worldH - this.viewH));
  }

  nearDoor(): Building | null {
    let best: Building | null = null;
    let bestD = 46;
    for (const b of this.world.buildings) {
      const d = doorPixel(b);
      const dist = Math.hypot(this.player.x - d.x, this.player.y - d.y);
      if (dist < bestD) {
        bestD = dist;
        best = b;
      }
    }
    return best;
  }

  nearNpc(): Npc | null {
    let best: Npc | null = null;
    let bestD = 42;
    for (const n of this.world.npcs) {
      const p = this.botPixel(n);
      const dist = Math.hypot(this.player.x - p.x, this.player.y - p.y);
      if (dist < bestD) {
        bestD = dist;
        best = n;
      }
    }
    return best;
  }

  nearEnemy(): Enemy | null {
    let best: Enemy | null = null;
    let bestD = 46;
    for (const enemy of liveEnemies(this.combat)) {
      const p = enemyPixel(enemy);
      const dist = Math.hypot(this.player.x - p.x, this.player.y - p.y);
      if (dist < bestD) {
        bestD = dist;
        best = enemy;
      }
    }
    return best;
  }

  private emitHint() {
    const enemy = this.nearEnemy();
    const npc = this.nearNpc();
    const building = this.nearDoor();
    let prompt = "WASD or arrows to walk · Shift to run · Click enemies or bots · E to strike, dispatch, or enter";
    if (enemy && (enemy.status === "needs_you" || enemy.status === "review" || enemy.kind === "mirage" || enemy.kind === "open_loop")) {
      prompt = enemy.kind === "open_loop" ? `E · Close open loop · ${enemy.name}` : `E · Commander strike · ${enemy.name}`;
    } else if (building) prompt = `E · Enter ${building.name}`;
    else if (npc) prompt = `E · Dispatch ${npc.name}`;
    this.events.onHint({
      prompt,
      nearBuilding: building,
      nearNpc: npc,
      nearEnemy: enemy,
      dialogue: this.dialogue ? { name: this.dialogue.name, quote: this.dialogue.quote } : null,
    });
  }

  private dirYaw() {
    if (this.player.dir === "left") return -Math.PI / 2;
    if (this.player.dir === "right") return Math.PI / 2;
    if (this.player.dir === "up") return Math.PI;
    return 0;
  }

  private draw(time: number, dt: number) {
    const bots =
      this.world.npcs.map((npc) => {
        const bot = this.combat?.bots.find((item) => item.id === npc.id);
        const p = this.botPixel(npc);
        const enemy = bot?.enemyId ? this.combat?.enemies.find((item) => item.id === bot.enemyId) ?? null : null;
        return {
          id: npc.id,
          name: npc.name,
          x: p.x,
          y: p.y,
          status: bot?.status ?? "IDLE",
          enemy: enemy && enemy.status !== "slain" ? enemy : null,
        };
      }) ?? [];

    this.view3d.sync(
      {
        player: {
          x: this.player.x,
          y: this.player.y,
          dirYaw: this.dirYaw(),
          walking: this.playerMoving,
          running: this.playerRunning,
          attacking: performance.now() < this.attackUntil,
        },
        bots,
        enemies: (this.combat?.enemies ?? []).map((enemy) => ({
          ...enemy,
          hp: this.visualHp.get(enemy.id) ?? enemy.hp,
        })),
        buildings: this.world.buildings,
        tiers: this.combat?.buildingTiers ?? {},
        trees: this.world.trees,
        floats: this.floats,
        shockwaves: this.shockwaves,
        combat: this.combat,
      },
      dt,
      time,
    );
    this.view3d.render();

    if (this.mini) {
      const mctx = this.mini.getContext("2d");
      if (mctx) drawMinimap(mctx, this.world, this.player.x, this.player.y, this.mini.width, this.mini.height);
    }
  }
}

const BOT_SLOT: Record<string, { x: number; y: number }> = {
  mikos: { x: -2.2, y: -0.8 },
  mary: { x: 3.1, y: 1.5 },
  mettie: { x: -3.4, y: 1.5 },
  sniper: { x: -0.4, y: 2.3 },
  brandy: { x: 0.2, y: 1.4 },
  noggie: { x: -2.4, y: 1.4 },
  mike: { x: 0.2, y: 1.6 },
  finnie: { x: 2.6, y: 1.4 },
  rory: { x: 0.2, y: 1.4 },
  pinky: { x: 0.2, y: 1.4 },
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export type { Bot };

export function buildingAtWorld(world: World, px: number, py: number) {
  return buildingAt(world, px, py);
}
