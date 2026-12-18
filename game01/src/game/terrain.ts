// 절차적으로 생성되는 지형 (바다 / 모래 / 초원 / 숲 / 도로)
export const TILE = 32;

export enum Tile {
  Deep = 0,
  Shallow = 1,
  Sand = 2,
  Grass = 3,
  Forest = 4,
  Road = 5,
}

function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function tileHash(c: number, r: number) {
  return hash2(c + 1000, r + 7000);
}

export class Terrain {
  private cache = new Map<number, Uint8Array>();
  constructor(private cols: number) {}

  roadCol(r: number) {
    return Math.round(
      this.cols / 2 + 4.5 * Math.sin(r * 0.045) + 1.5 * Math.sin(r * 0.13),
    );
  }

  row(r: number): Uint8Array {
    let row = this.cache.get(r);
    if (row) return row;
    row = new Uint8Array(this.cols);
    for (let c = 0; c < this.cols; c++) {
      const n =
        noise(c / 5, r / 5) * 0.6 +
        noise(c / 2.5 + 50, r / 2.5) * 0.3 +
        noise(c / 1.2, r / 1.2 + 99) * 0.1;
      let t: Tile;
      if (n < 0.3) t = Tile.Deep;
      else if (n < 0.37) t = Tile.Shallow;
      else if (n < 0.42) t = Tile.Sand;
      else if (n < 0.64) t = Tile.Grass;
      else t = Tile.Forest;
      row[c] = t;
    }
    const rc = this.roadCol(r);
    if (rc >= 0 && rc < this.cols && row[rc] >= Tile.Sand) row[rc] = Tile.Road;
    this.cache.set(r, row);
    if (this.cache.size > 400) {
      for (const key of this.cache.keys()) {
        if (key < r - 100) this.cache.delete(key);
      }
    }
    return row;
  }

  isLand(c: number, r: number) {
    if (c < 0 || c >= this.cols) return false;
    return this.row(r)[c] >= Tile.Sand;
  }
}

const PALETTE: Record<number, [string, string]> = {
  [Tile.Deep]: ["#1b4a82", "#1d4f8a"],
  [Tile.Shallow]: ["#2d6eb0", "#3176ba"],
  [Tile.Sand]: ["#d6c07a", "#dcc782"],
  [Tile.Grass]: ["#4b8a39", "#4f913c"],
  [Tile.Forest]: ["#356f2f", "#386f31"],
  [Tile.Road]: ["#6c6a66", "#706e6a"],
};

/** scroll 값에 맞춰 화면 전체에 지형을 그린다 */
export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  terrain: Terrain,
  scroll: number,
  width: number,
  height: number,
  time: number,
) {
  const cols = Math.ceil(width / TILE);
  const r0 = Math.floor((scroll - TILE) / TILE);
  const r1 = Math.ceil((scroll + height) / TILE);
  for (let r = r0; r <= r1; r++) {
    const y = Math.floor(height - TILE - r * TILE + scroll);
    if (y > height || y < -TILE) continue;
    const row = terrain.row(r);
    for (let c = 0; c < cols; c++) {
      const t = row[c];
      const h = tileHash(c, r);
      ctx.fillStyle = PALETTE[t][h > 0.5 ? 1 : 0];
      ctx.fillRect(c * TILE, y, TILE, TILE + 1);
    }
    // 디테일 패스
    for (let c = 0; c < cols; c++) {
      const t = row[c];
      const h = tileHash(c, r);
      const x = c * TILE;
      if (t === Tile.Forest) {
        for (let i = 0; i < 2; i++) {
          const ox = 6 + ((h * (i + 3) * 97) % 1) * 20;
          const oy = 6 + ((h * (i + 5) * 53) % 1) * 20;
          ctx.fillStyle = "#24561f";
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#3f8636";
          ctx.beginPath();
          ctx.arc(x + ox - 2, y + oy - 2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t === Tile.Grass && h > 0.82) {
        ctx.fillStyle = "#5fa047";
        ctx.fillRect(x + h * 20, y + 8, 3, 3);
        ctx.fillRect(x + 10, y + h * 22, 2, 2);
      } else if (t === Tile.Road) {
        ctx.fillStyle = "#57554f";
        ctx.fillRect(x, y, 3, TILE + 1);
        ctx.fillRect(x + TILE - 3, y, 3, TILE + 1);
        if (((r % 2) + 2) % 2 === 0) {
          ctx.fillStyle = "#e6d98a";
          ctx.fillRect(x + TILE / 2 - 1, y + 6, 2, 14);
        }
      } else if ((t === Tile.Deep || t === Tile.Shallow) && h > 0.7) {
        const phase = Math.sin(time * 2 + h * 20);
        ctx.strokeStyle = `rgba(255,255,255,${0.12 + phase * 0.08})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 6 + phase * 3, y + 14);
        ctx.lineTo(x + 20 + phase * 3, y + 14);
        ctx.stroke();
      } else if (t === Tile.Sand && h > 0.6) {
        ctx.fillStyle = "#c4ad66";
        ctx.fillRect(x + h * 24, y + 20, 2, 2);
      }
    }
  }
}
