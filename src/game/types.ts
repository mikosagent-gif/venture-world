import type { BuildingId } from "@/lib/state";

export type Dir = "down" | "up" | "left" | "right";

export type Palette = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  accent: string;
};

export type Building = {
  id: BuildingId;
  name: string;
  sign: string;
  short: string;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  color: string;
  roof: string;
  accent: string;
  style: "tower" | "warehouse" | "glass" | "lab" | "atelier" | "bungalow" | "pad" | "lot" | "garage";
};

export type Npc = {
  id: string;
  name: string;
  role: string;
  buildingId: BuildingId;
  x: number;
  y: number;
  quote: string;
  palette: Palette;
};

export type Tree = {
  x: number;
  y: number;
  kind: 0 | 1 | 2;
};

export type World = {
  cols: number;
  rows: number;
  tiles: Uint8Array;
  walk: Uint8Array;
  buildings: Building[];
  npcs: Npc[];
  trees: Tree[];
};

export const TILE = 32;
export const COLS = 78;
export const ROWS = 50;

export const T_GRASS = 0;
export const T_GRASS2 = 1;
export const T_PATH = 2;
export const T_PLAZA = 3;
export const T_WATER = 4;
export const T_LOT = 5;
export const T_FLOWER = 6;
export const T_SAND = 7;
