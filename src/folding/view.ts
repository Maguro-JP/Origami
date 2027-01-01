import { distance, EPS, sideOf } from './engine';
import type { Vec } from './engine';
import type { Drawing, Focus, Mark } from './model';

/** 図に写す正方形の範囲。 */
export type Box = { x: number; y: number; size: number };

/** 矢印の弧。まっすぐだと折り線や輪郭と重なって読めないため、少しふくらませる。 */
export function arrowControl(from: Vec, to: Vec): Vec {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const bulge = length * 0.22 * (dx < 0 || (dx === 0 && dy < 0) ? 1 : -1);
  return [(from[0] + to[0]) / 2 - dy / length * bulge, (from[1] + to[1]) / 2 + dx / length * bulge];
}

function pointsOf(mark: Mark): Vec[] {
  if (mark.type === 'line' || mark.type === 'shape') return mark.points;
  return mark.type === 'arrow' ? [mark.from, mark.to, ...mark.via ?? [arrowControl(mark.from, mark.to)]] : [];
}

/** 渡した図がすべて収まる範囲。focus があれば、それをそのまま使う。 */
export function boxOf(layers: { drawing: Drawing; marks?: Mark[]; shift?: Vec }[], focus?: Focus): Box {
  if (focus) return { x: focus.center[0] - focus.size / 2, y: focus.center[1] - focus.size / 2, size: focus.size };
  const points = layers.flatMap(({ drawing, marks = [], shift: [dx, dy] = [0, 0] }) =>
    [...drawing.flatMap(facet => facet.points), ...marks.flatMap(pointsOf)].map(([x, y]): Vec => [x + dx, y + dy]));
  const [xs, ys] = [points.map(p => p[0]), points.map(p => p[1])];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // 小さな形を拡大しすぎると紙の大きさの変化が伝わらないため、下限を設ける。
  const size = Math.max(right - left, bottom - top, 62) * 1.08 + 4;
  return { x: (left + right - size) / 2, y: (top + bottom - size) / 2, size };
}

export function mixBox(from: Box, to: Box, t: number): Box {
  const s = t * t * (3 - 2 * t);
  return { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s, size: from.size + (to.size - from.size) * s };
}

/** 2つの面が、どれかの辺を境に両側へ分かれているか。辺で接しているだけなら、分かれているとみなす。 */
function apart(p: readonly Vec[], q: readonly Vec[]): boolean {
  return [[p, q], [q, p]].some(([own, other]) => own.some((a, i) => {
    const b = own[(i + 1) % own.length];
    if (distance(a, b) < EPS) return false;
    const [mine, theirs] = [own.map(c => sideOf(c, a, b)), other.map(c => sideOf(c, a, b))];
    return (Math.min(...mine) > -0.02 && Math.max(...theirs) < 0.02) || (Math.max(...mine) < 0.02 && Math.min(...theirs) > -0.02);
  }));
}

/**
 * 重なり合わない面を、奥から順にまとめる。
 * まとめた中で先に全部の面を塗り、後から線を引けば、隣の面の塗りに線の端を削られない。
 */
export function groupsOf(drawing: Drawing): Drawing[] {
  const groups: Drawing[] = [];
  let spans: { x: readonly [number, number]; y: readonly [number, number] }[] = [];
  for (const facet of drawing) {
    const [xs, ys] = [facet.points.map(p => p[0]), facet.points.map(p => p[1])];
    const span = { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] } as const;
    const group = groups[groups.length - 1];
    const covers = !group || group.some((other, i) => {
      const { x, y } = spans[i];
      return x[0] < span.x[1] && span.x[0] < x[1] && y[0] < span.y[1] && span.y[0] < y[1] && !apart(other.points, facet.points);
    });
    if (covers) { groups.push([facet]); spans = [span]; } else { group.push(facet); spans.push(span); }
  }
  return groups;
}
