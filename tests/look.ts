import type { Vec } from '../src/folding/engine';
import type { Layer } from '../src/folding/motion';
import type { Box } from '../src/folding/view';

export type View = { layers: readonly Layer[]; box: Box };
/** 図を grid × grid のマスに分け、それぞれに見えている紙を番号で表したもの。0 は紙の無い所。 */
export type Look = { cells: Uint8Array; grid: number };

/** 図に写る範囲を、下の紙から順にマスへ塗る。半分より薄い紙は、無いものとして扱う。 */
export function lookOf({ layers, box }: View, grid = 72): Look {
  const cells = new Uint8Array(grid * grid);
  const scale = grid / box.size;
  for (const { drawing, opacity, shift: [dx, dy] = [0, 0] } of layers) {
    if (opacity < 0.5) continue;
    for (const facet of drawing) {
      if ((facet.opacity ?? 1) < 0.5) continue;
      const points = facet.points.map(([x, y]): Vec => [(x + dx - box.x) * scale, (y + dy - box.y) * scale]);
      const value = 1 + facet.sheet * 2 + Number(facet.colored);
      const heights = points.map(([, y]) => y);
      const [top, bottom] = [Math.max(0, Math.ceil(Math.min(...heights) - 0.5)), Math.min(grid - 1, Math.floor(Math.max(...heights) - 0.5))];
      for (let row = top; row <= bottom; row += 1) {
        const y = row + 0.5;
        const crossings = points.flatMap(([x1, y1], i) => {
          const [x2, y2] = points[(i + 1) % points.length];
          return y1 <= y === y2 <= y ? [] : [x1 + (x2 - x1) * (y - y1) / (y2 - y1)];
        }).sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
          const [from, to] = [Math.max(0, Math.ceil(crossings[i] - 0.5)), Math.min(grid - 1, Math.floor(crossings[i + 1] - 0.5))];
          if (from <= to) cells.fill(value, row * grid + from, row * grid + to + 1);
        }
      }
    }
  }
  return { cells, grid };
}

/** 2つの絵の違い。0 なら同じ、1 ならすべて違う。輪郭のわずかなずれを数えないよう、まわりのマスも違う所だけを数える。 */
export function difference(first: Look, second: Look): number {
  const { grid } = first;
  const differs = (x: number, y: number) => x < 0 || y < 0 || x >= grid || y >= grid || first.cells[y * grid + x] !== second.cells[y * grid + x];
  let different = 0;
  for (let y = 0; y < grid; y += 1) for (let x = 0; x < grid; x += 1) {
    if (differs(x, y) && differs(x - 1, y) && differs(x + 1, y) && differs(x, y - 1) && differs(x, y + 1)) different += 1;
  }
  return different / (grid * grid);
}
