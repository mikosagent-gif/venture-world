import type { Building, Npc, Tree, World } from "./types";
import {
  COLS,
  ROWS,
  T_FLOWER,
  T_GRASS,
  T_GRASS2,
  T_LOT,
  T_PATH,
  T_PLAZA,
  T_SAND,
  T_WATER,
  TILE,
} from "./types";

function idx(x: number, y: number): number {
  return y * COLS + x;
}

function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

function hash(x: number, y: number): number {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  return (n ^ (n >> 16)) >>> 0;
}

export const BUILDINGS: Building[] = [
  {
    id: "moon",
    name: "Moonshots Launchpad",
    sign: "MOONSHOTS",
    short: "Moonshots",
    x: 33,
    y: 2,
    w: 13,
    h: 8,
    doorX: 39,
    doorY: 10,
    color: "#161d2a",
    roof: "#2a3344",
    accent: "#5ef0ff",
    style: "pad",
  },
  {
    id: "brand",
    name: "Brandy's Brand Studio",
    sign: "BRAND STUDIO",
    short: "Brand Studio",
    x: 4,
    y: 7,
    w: 13,
    h: 8,
    doorX: 10,
    doorY: 15,
    color: "#1a1420",
    roof: "#2a2030",
    accent: "#ff6fb5",
    style: "atelier",
  },
  {
    id: "trading",
    name: "Trading Floor",
    sign: "EQUITIES TOWER",
    short: "Trading",
    x: 61,
    y: 6,
    w: 13,
    h: 10,
    doorX: 67,
    doorY: 16,
    color: "#121c28",
    roof: "#243444",
    accent: "#9be7ff",
    style: "glass",
  },
  {
    id: "hq",
    name: "Fund HQ",
    sign: "FUND HQ",
    short: "Fund HQ",
    x: 33,
    y: 14,
    w: 13,
    h: 12,
    doorX: 39,
    doorY: 26,
    color: "#161c26",
    roof: "#2a3340",
    accent: "#ffe08a",
    style: "tower",
  },
  {
    id: "pink",
    name: "Pink St. House",
    sign: "PINK ST.",
    short: "Pink St.",
    x: 4,
    y: 21,
    w: 12,
    h: 8,
    doorX: 10,
    doorY: 29,
    color: "#1c1418",
    roof: "#2c2028",
    accent: "#ff8aa0",
    style: "bungalow",
  },
  {
    id: "offer",
    name: "Offer Quick HQ",
    sign: "OFFER QUICK",
    short: "Offer Quick",
    x: 60,
    y: 21,
    w: 14,
    h: 9,
    doorX: 67,
    doorY: 30,
    color: "#1c1814",
    roof: "#2c2620",
    accent: "#ffe0b0",
    style: "warehouse",
  },
  {
    id: "cashflow",
    name: "Cashflow Venture Lab",
    sign: "VENTURE LAB",
    short: "Cashflow Lab",
    x: 5,
    y: 36,
    w: 15,
    h: 9,
    doorX: 12,
    doorY: 36,
    color: "#121c1c",
    roof: "#203030",
    accent: "#7dffd8",
    style: "lab",
  },
  {
    id: "lot",
    name: "Things I Want to Do",
    sign: "INVALIDATION LOT",
    short: "Idea Lot",
    x: 52,
    y: 36,
    w: 22,
    h: 11,
    doorX: 63,
    doorY: 36,
    color: "#161a22",
    roof: "#2a3038",
    accent: "#ffe9a0",
    style: "lot",
  },
  {
    id: "garage",
    name: "Glass Trophy Garage",
    sign: "TROPHY GARAGE",
    short: "Trophy Garage",
    x: 48,
    y: 16,
    w: 11,
    h: 8,
    doorX: 53,
    doorY: 24,
    color: "#101820",
    roof: "#1c3040",
    accent: "#e8fbff",
    style: "garage",
  },
];

export const NPCS: Npc[] = [
  {
    id: "mikos",
    name: "Mikos",
    role: "Chief Strategist",
    buildingId: "cashflow",
    x: 9.6,
    y: 35.2,
    quote: "AOV floor is waiting on your strike. $75 keeps tests alive. $100 kills thin offers.",
    palette: { skin: "#f0c2a0", hair: "#2b2118", shirt: "#2f4d8a", pants: "#1c2438", accent: "#f0c14a" },
  },
  {
    id: "mary",
    name: "Mary",
    role: "Creative Archer",
    buildingId: "offer",
    x: 70.1,
    y: 31.3,
    quote: "Wave 1 is ready for your sign-off. 12 texts, 16 headlines, 8 creatives.",
    palette: { skin: "#f3c7ad", hair: "#3d2418", shirt: "#c94b6a", pants: "#2c2430", accent: "#ffd0dc" },
  },
  {
    id: "mettie",
    name: "Mettie",
    role: "Systems Engineer",
    buildingId: "offer",
    x: 64.2,
    y: 31.3,
    quote: "go.offerquick.com and the Meta Pixel need your strike.",
    palette: { skin: "#e8b894", hair: "#6b2d12", shirt: "#e06a2c", pants: "#3a2a22", accent: "#ffd27a" },
  },
  {
    id: "sniper",
    name: "Data Sniper",
    role: "Recon Sniper",
    buildingId: "offer",
    x: 67.1,
    y: 32.4,
    quote: "Oklahoma is free. Palm Beach costs cash. Pick the next county.",
    palette: { skin: "#d7a07a", hair: "#1a1a1a", shirt: "#2f6b4f", pants: "#1d2a24", accent: "#b6f0c8" },
  },
  {
    id: "brandy",
    name: "Brandy",
    role: "Brand Alchemist",
    buildingId: "brand",
    x: 10.2,
    y: 16.3,
    quote: "Brand playbooks are on the anvil. Only-We or it does not ship.",
    palette: { skin: "#f2c4b0", hair: "#7a2048", shirt: "#d44890", pants: "#3a2030", accent: "#ffe08a" },
  },
  {
    id: "noggie",
    name: "Noggie",
    role: "Quant Rogue",
    buildingId: "trading",
    x: 64.3,
    y: 17.3,
    quote: "NOGP desk is live. Size small until the level holds.",
    palette: { skin: "#efc3a4", hair: "#1c2838", shirt: "#1f6f9a", pants: "#15202c", accent: "#7ad7ff" },
  },
  {
    id: "mike",
    name: "Mike",
    role: "Macro Sage",
    buildingId: "trading",
    x: 67.2,
    y: 17.6,
    quote: "SPY and QQQ first. Macro bias before any new ticket.",
    palette: { skin: "#e2b08c", hair: "#4a3424", shirt: "#243e6a", pants: "#1a2230", accent: "#d0d7e2" },
  },
  {
    id: "finnie",
    name: "Finnie",
    role: "Treasury Warden",
    buildingId: "trading",
    x: 70.0,
    y: 17.3,
    quote: "Topstep rules are the desk. Robinhood is the swing book.",
    palette: { skin: "#f0c8ae", hair: "#8a4a22", shirt: "#3d6b3a", pants: "#243024", accent: "#d6f0a8" },
  },
  {
    id: "rory",
    name: "Rory",
    role: "Deep Scout",
    buildingId: "moon",
    x: 39.2,
    y: 11.4,
    quote: "Moonshot lane is quiet. Point me at a thesis and I will scout it.",
    palette: { skin: "#e7c2a8", hair: "#243044", shirt: "#3b2a78", pants: "#1c1830", accent: "#5ef0ff" },
  },
  {
    id: "pinky",
    name: "Pinky",
    role: "Venture Knight",
    buildingId: "pink",
    x: 10.1,
    y: 30.3,
    quote: "Address, five taps, four options. Fair Cash Offer, no sales calls.",
    palette: { skin: "#f0c0aa", hair: "#5a3040", shirt: "#ef7eaa", pants: "#4a3040", accent: "#fff0f6" },
  },
];

export const PLAYER_PALETTE = {
  skin: "#f1c4a4",
  hair: "#2a2118",
  shirt: "#1f3d6e",
  pants: "#1a2233",
  accent: "#f0c14a",
};

function paintRect(tiles: Uint8Array, x: number, y: number, w: number, h: number, tile: number) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (inBounds(xx, yy)) tiles[idx(xx, yy)] = tile;
    }
  }
}

function paintPath(tiles: Uint8Array, x0: number, y0: number, x1: number, y1: number, width: number) {
  const dx = Math.sign(x1 - x0);
  const dy = Math.sign(y1 - y0);
  let x = x0;
  let y = y0;
  const stamp = () => {
    for (let oy = -Math.floor(width / 2); oy <= Math.floor(width / 2); oy++) {
      for (let ox = -Math.floor(width / 2); ox <= Math.floor(width / 2); ox++) {
        if (inBounds(x + ox, y + oy)) tiles[idx(x + ox, y + oy)] = T_PATH;
      }
    }
  };
  stamp();
  while (x !== x1) {
    x += dx;
    stamp();
  }
  while (y !== y1) {
    y += dy;
    stamp();
  }
}

export function createWorld(): World {
  const tiles = new Uint8Array(COLS * ROWS);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const n = hash(x, y);
      tiles[idx(x, y)] = n % 7 === 0 ? T_GRASS2 : T_GRASS;
      if (n % 23 === 0) tiles[idx(x, y)] = T_FLOWER;
    }
  }

  paintRect(tiles, 28, 28, 23, 8, T_PLAZA);
  paintRect(tiles, 22, 18, 6, 5, T_WATER);
  paintRect(tiles, 21, 18, 1, 5, T_SAND);
  paintRect(tiles, 28, 18, 1, 5, T_SAND);
  paintRect(tiles, 22, 17, 6, 1, T_SAND);
  paintRect(tiles, 22, 23, 6, 1, T_SAND);
  paintRect(tiles, 52, 36, 22, 11, T_LOT);

  paintPath(tiles, 39, 10, 39, 36, 3);
  paintPath(tiles, 10, 30, 67, 30, 3);
  paintPath(tiles, 10, 15, 10, 30, 3);
  paintPath(tiles, 67, 16, 67, 30, 3);
  paintPath(tiles, 12, 36, 12, 31, 3);
  paintPath(tiles, 63, 36, 63, 31, 3);
  paintPath(tiles, 39, 30, 39, 31, 3);
  paintPath(tiles, 39, 25, 53, 25, 3);

  const trees: Tree[] = [];
  const blocked = new Set<string>();
  for (const b of BUILDINGS) {
    for (let y = b.y - 1; y <= b.y + b.h; y++) {
      for (let x = b.x - 1; x <= b.x + b.w; x++) blocked.add(`${x},${y}`);
    }
    blocked.add(`${b.doorX},${b.doorY}`);
    blocked.add(`${b.doorX},${b.doorY + 1}`);
    for (let y = b.doorY - 1; y <= b.doorY + 4; y++) {
      for (let x = b.doorX - 4; x <= b.doorX + 4; x++) blocked.add(`${x},${y}`);
    }
  }
  for (let y = 30; y <= 35; y++) for (let x = 61; x <= 74; x++) blocked.add(`${x},${y}`);
  for (let y = 27; y <= 36; y++) for (let x = 27; x <= 51; x++) blocked.add(`${x},${y}`);
  for (let y = 17; y <= 23; y++) for (let x = 21; x <= 28; x++) blocked.add(`${x},${y}`);

  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (blocked.has(`${x},${y}`)) continue;
      const tile = tiles[idx(x, y)];
      if (tile === T_PATH || tile === T_PLAZA || tile === T_WATER || tile === T_LOT || tile === T_SAND) continue;
      const edge = x < 3 || y < 2 || x > COLS - 4 || y > ROWS - 3;
      const n = hash(x + 9, y + 3);
      if (edge && n % 2 === 0) {
        trees.push({ x, y, kind: (n % 3) as 0 | 1 | 2 });
        blocked.add(`${x},${y}`);
      } else if (!edge && n % 29 === 0) {
        trees.push({ x, y, kind: (n % 3) as 0 | 1 | 2 });
        blocked.add(`${x},${y}`);
      }
    }
  }

  const walk = new Uint8Array(COLS * ROWS);
  walk.fill(1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = tiles[idx(x, y)];
      if (tile === T_WATER || x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) walk[idx(x, y)] = 0;
    }
  }
  for (const tree of trees) walk[idx(tree.x, tree.y)] = 0;
  for (const b of BUILDINGS) {
    for (let y = b.y; y < b.y + b.h; y++) {
      for (let x = b.x; x < b.x + b.w; x++) {
        if (inBounds(x, y)) walk[idx(x, y)] = 0;
      }
    }
    if (inBounds(b.doorX, b.doorY)) walk[idx(b.doorX, b.doorY)] = 1;
  }

  return { cols: COLS, rows: ROWS, tiles, walk, buildings: BUILDINGS, npcs: NPCS, trees };
}

export function tileAt(world: World, x: number, y: number): number {
  if (!inBounds(x, y)) return T_WATER;
  return world.tiles[idx(x, y)] ?? T_GRASS;
}

export function isWalkable(world: World, x: number, y: number): boolean {
  if (!inBounds(x, y)) return false;
  return world.walk[idx(x, y)] === 1;
}

export function buildingAt(world: World, px: number, py: number): Building | null {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  for (const b of world.buildings) {
    if (tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) return b;
    if (tx === b.doorX && ty === b.doorY) return b;
  }
  return null;
}

export function nearestWalkable(world: World, tx: number, ty: number): { x: number; y: number } | null {
  if (isWalkable(world, tx, ty)) return { x: tx, y: ty };
  for (let r = 1; r <= 8; r++) {
    for (let y = ty - r; y <= ty + r; y++) {
      for (let x = tx - r; x <= tx + r; x++) {
        if (isWalkable(world, x, y)) return { x, y };
      }
    }
  }
  return null;
}

export function doorPixel(building: Building): { x: number; y: number } {
  return { x: building.doorX * TILE + TILE / 2, y: building.doorY * TILE + TILE / 2 };
}
