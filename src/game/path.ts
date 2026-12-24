import { isWalkable } from "./world";
import type { World } from "./types";

type Node = { x: number; y: number; g: number; f: number; px: number; py: number };

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function findPath(
  world: World,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
): { x: number; y: number }[] {
  if (!isWalkable(world, gx, gy)) return [];
  const key = (x: number, y: number) => y * world.cols + x;
  const open: Node[] = [{ x: sx, y: sy, g: 0, f: Math.abs(gx - sx) + Math.abs(gy - sy), px: -1, py: -1 }];
  const came = new Map<number, { x: number; y: number }>();
  const best = new Map<number, number>();
  best.set(key(sx, sy), 0);
  let guard = 0;

  while (open.length > 0 && guard++ < 4000) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    if (!cur) break;
    if (cur.x === gx && cur.y === gy) {
      const path: { x: number; y: number }[] = [];
      let x = gx;
      let y = gy;
      while (!(x === sx && y === sy)) {
        path.push({ x, y });
        const prev = came.get(key(x, y));
        if (!prev) break;
        x = prev.x;
        y = prev.y;
      }
      path.reverse();
      return path;
    }
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!isWalkable(world, nx, ny)) continue;
      const g = cur.g + 1;
      const k = key(nx, ny);
      if (g >= (best.get(k) ?? Infinity)) continue;
      best.set(k, g);
      came.set(k, { x: cur.x, y: cur.y });
      open.push({ x: nx, y: ny, g, f: g + Math.abs(gx - nx) + Math.abs(gy - ny), px: cur.x, py: cur.y });
    }
  }
  return [];
}
