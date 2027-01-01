import { apply, beside, contains, determinant, distance, outline, samePlace, sideOf, spanAlong, split, withoutHoles } from './engine';
import type { Segment, Stack, Vec } from './engine';
import { joinsOf } from './validate';

/**
 * 折り線を、折る前と後の紙の状態から求める。
 *
 * 線の位置と、手前へ折る（谷折り）か後ろへ折る（山折り）かを人が書くと、実際の折り方と食い違うことがある。
 * 折った結果から逆算すれば、図の線は必ず、その工程で紙が折れる所と一致する。
 */
export type FoldLine = { kind: 'valley' | 'mountain'; points: Segment };

/** 2つの状態を比べて見つけた、新しく折れた所。paper は紙の上の位置、facet と other は折る前の、線の両側の面。 */
type NewFold = { kind: FoldLine['kind']; paper: Segment; facet: number; other: number };

function newFolds(before: Stack, after: Stack, cuts?: Segment[]): NewFold[] {
  const facetOn = (sheet: number, p: Vec) => before.findIndex(facet => facet.sheet === sheet && contains(facet.paper, p));
  return joinsOf(after, cuts).joins.filter(join => join.folded).flatMap(({ i, j, paper }) => {
    const { sheet } = after[i];
    return split(paper, before.filter(facet => facet.sheet === sheet).map(facet => facet.paper)).flatMap((piece): NewFold[] => {
      const [facet, other] = beside(piece).map(p => facetOn(sheet, p));
      // 前から折れていた所は、新しい折り線ではない。
      if (facet < 0 || other < 0 || !samePlace(before[facet].matrix, before[other].matrix)) return [];
      // 折って表裏が入れ替わった側が、残った側より上に来れば谷折り、下に来れば山折り。
      const turned = determinant(after[i].matrix) * determinant(before[facet].matrix) < 0 ? i : j;
      return [{ kind: turned === Math.max(i, j) ? 'valley' : 'mountain', paper: piece, facet, other }];
    });
  });
}

/** 同じ直線の上でつながる線を、1本にまとめる。 */
function joined(pieces: FoldLine[]): FoldLine[] {
  const touches = ([a, b]: Segment, [c, d]: Segment) => {
    if (Math.abs(sideOf(c, a, b)) > 1e-2 || Math.abs(sideOf(d, a, b)) > 1e-2) return false;
    const [from, to] = spanAlong([a, b, c, d], a, b) ?? [a, b];
    return distance(from, to) < distance(a, b) + distance(c, d) + 0.1;
  };
  // 長い線を基準にすると、短い線の向きの誤差に影響されない。
  const lines: FoldLine[] = [];
  for (const piece of [...pieces].sort((p, q) => distance(...q.points) - distance(...p.points))) {
    let { points } = piece;
    for (;;) {
      const known = lines.findIndex(line => line.kind === piece.kind && touches(line.points, points));
      if (known < 0) break;
      const [line] = lines.splice(known, 1);
      points = spanAlong([...line.points, ...points], ...line.points) ?? points;
    }
    lines.push({ kind: piece.kind, points });
  }
  return lines;
}

/** 折る前の図に引く線。新しく折れる所のうち、見えている紙の上にある区間だけを返す。 */
export function foldLines(before: Stack, after: Stack, cuts?: Segment[]): FoldLine[] {
  const outlines = before.map(outline);
  const found = newFolds(before, after, cuts).flatMap(({ kind, paper, facet, other }) => {
    const { matrix } = before[facet];
    const line: Segment = [apply(matrix, paper[0]), apply(matrix, paper[1])];
    const [near, far] = beside(paper).map(p => apply(matrix, p));
    const direction: Vec = [far[0] - near[0], far[1] - near[1]];
    return split(line, outlines.slice(Math.min(facet, other) + 1)).flatMap(points => {
      const [p, q] = beside(points);
      const [first, second] = (q[0] - p[0]) * direction[0] + (q[1] - p[1]) * direction[1] > 0 ? [p, q] : [q, p];
      const seen = (at: Vec, index: number) => !outlines.some((shape, i) => i > index && contains(shape, at));
      return seen(first, facet) || seen(second, other) ? [{ kind, points, level: Math.max(facet, other) }] : [];
    });
  });
  // 同じ所で何枚も折れるときは、いちばん手前の紙の向きを使う。
  const drawn: FoldLine[] = [];
  for (const { kind, points } of found.sort((p, q) => q.level - p.level)) {
    withoutHoles(...points, drawn.map(line => line.points)).forEach(rest => drawn.push({ kind, points: rest }));
  }
  return joined(drawn);
}

/** 折って開いた所に、折り筋を足す。folded は、開く前の折れていた状態。 */
export function withCreases(open: Stack, folded: Stack, cuts?: Segment[]): Stack {
  const folds = newFolds(open, folded, cuts);
  if (!folds.length) return open;
  return open.map((facet, index) => {
    const added = folds.filter(fold => fold.facet === index).flatMap(({ paper }) => withoutHoles(...paper, facet.creases));
    return added.length ? { ...facet, creases: [...facet.creases, ...joined(added.map(points => ({ kind: 'valley', points }))).map(line => line.points)] } : facet;
  });
}
