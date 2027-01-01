import { apply, contains, determinant, invert, outline, samePlace } from '../src/folding/engine';
import type { Facet, Segment, Stack, Vec } from '../src/folding/engine';

/*
 * 図の上に点を細かく置き、その下にある紙を調べる。
 * 折り線や輪郭を計算する本体（src/folding/）とは別の方法で同じことを確かめ、計算の誤りを見つける。
 */

/** となり合う2点。間は、紙のいちばん細い所より狭くとる。 */
export type Pair = readonly [Vec, Vec];

const boundsOf = (points: readonly Vec[]) => [0, 1].map(axis => {
  const values = points.map(p => p[axis]);
  return [Math.min(...values), Math.max(...values)] as const;
});

/** 図を横切る直線を縦横に引き、その上の点をとなりどうしの組にする。面の境目にちょうど乗らないよう、位置を半端にする。 */
export function* pairsOver(stack: Stack, lines = 15, gap = 0.7): Generator<Pair> {
  const [[left, right], [top, bottom]] = boundsOf(stack.flatMap(outline));
  const turned = ([x, y]: Vec, swap: boolean): Vec => swap ? [y, x] : [x, y];
  for (const swap of [false, true]) {
    const [[from, to], [low, high]] = swap ? [[top, bottom], [left, right]] : [[left, right], [top, bottom]];
    for (let i = 0; i < lines; i += 1) {
      const level = low + (high - low) * (i + 0.4137) / lines;
      for (let at = from - 0.2371; at < to; at += gap) yield [turned([at, level], swap), turned([at + gap, level], swap)];
    }
  }
}

/** ある点に見えている、いちばん手前の面。 */
export function viewer(stack: Stack): (p: Vec) => Facet | undefined {
  const outlines = stack.map(outline);
  return p => {
    for (let i = stack.length - 1; i >= 0; i -= 1) if (contains(outlines[i], p)) return stack[i];
    return undefined;
  };
}

const crosses = ([a, b]: Segment, [c, d]: Pair) => {
  const side = (p: Vec, q: Vec, r: Vec) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0;
};

/** 2点に見えている紙が、折れも切れもせずに続いているか。 */
export function continues(first: Facet, second: Facet, [p, q]: Pair, cuts: readonly Segment[]): boolean {
  if (first.sheet !== second.sheet || !samePlace(first.matrix, second.matrix)) return false;
  const back = invert(first.matrix);
  return !cuts.some(cut => crosses(cut, [apply(back, p), apply(back, q)]));
}

export type SeenFold = { pair: Pair; kind: 'valley' | 'mountain' };
/** 紙の上の2点の間が折れるなら、その向き。折れて表裏が入れ替わった側が、手前に来れば谷折り、奥に来れば山折り。 */
export function foldBetween(facet: Facet, [p, q]: Pair, after: Stack): SeenFold['kind'] | null {
  const back = invert(facet.matrix);
  const [first, second] = [p, q].map(point => {
    const place = apply(back, point);
    const index = after.findIndex(other => other.sheet === facet.sheet && contains(other.paper, place));
    return index < 0 ? null : { index, turned: determinant(after[index].matrix) * determinant(facet.matrix) < 0 };
  });
  if (!first || !second || first.turned === second.turned) return null;
  const [moved, rest] = first.turned ? [first, second] : [second, first];
  return moved.index > rest.index ? 'valley' : 'mountain';
}

/** 折る前の図で見えている紙のうち、after までに折れる所。 */
export function foldsSeen(pairs: readonly Pair[], before: Stack, after: Stack, cuts: readonly Segment[]): SeenFold[] {
  const top = viewer(before);
  return pairs.flatMap((pair): SeenFold[] => {
    const [first, second] = [top(pair[0]), top(pair[1])];
    if (!first || !second || !continues(first, second, pair, cuts)) return [];
    const kind = foldBetween(first, pair, after);
    return kind ? [{ pair, kind }] : [];
  });
}

/** 2点の間を、線が通っているか。端がわずかに届かない線も数える。 */
export function passes([a, b]: Segment, pair: Pair, slack = 0.3): boolean {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [dx, dy] = [(b[0] - a[0]) / length * slack, (b[1] - a[1]) / length * slack];
  return crosses([[a[0] - dx, a[1] - dy], [b[0] + dx, b[1] + dy]], pair);
}
