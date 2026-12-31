import { apply, centroid, contains, determinant, distance, lerp, outline, overlap, sharedEdge, sideOf, signedArea } from './engine';
import type { Segment, Stack, Vec } from './engine';
import type { RecordedStep } from './model';

type Join = { i: number; j: number; edge: Segment; folded: boolean };

export function joinsOf(stack: Stack, cuts: Segment[] = []): { joins: Join[]; torn: string[] } {
  const joins: Join[] = [];
  const torn: string[] = [];
  for (let i = 0; i < stack.length; i += 1) {
    for (let j = i + 1; j < stack.length; j += 1) {
      const [f, g] = [stack[i], stack[j]];
      if (f.sheet !== g.sheet) continue;
      const shared = sharedEdge(f.paper, g.paper);
      if (!shared || cuts.some(cut => overlap(cut, shared))) continue;
      const gap = Math.max(...shared.map(p => distance(apply(f.matrix, p), apply(g.matrix, p))));
      if (gap > 1e-2) { torn.push(`${f.tag || '面'}#${i} と ${g.tag || '面'}#${j} が ${gap.toFixed(2)} 離れている`); continue; }
      joins.push({ i, j, edge: [apply(f.matrix, shared[0]), apply(f.matrix, shared[1])],
        folded: determinant(f.matrix) * determinant(g.matrix) < 0 });
    }
  }
  return { joins, torn };
}

/** ある折り目の上の1点で、紙がどうつながっているか。z は重なりの順番。 */
type Strand = { folded: true; side: 0 | 1; low: number; high: number } | { folded: false; z: [number, number] };

/** 紙どうしがすり抜けている箇所を探す。 */
function findCrossings(stack: Stack, joins: Join[]): string[] {
  const outlines = stack.map(outline);
  const problems = new Set<string>();
  for (const join of joins) {
    const [a, b] = join.edge;
    const length = distance(a, b);
    const normal: Vec = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    for (const t of [0.07, 0.31, 0.52, 0.73, 0.94]) {
      const p = lerp(a, b, t);
      const near: [Vec, Vec] = [[p[0] - normal[0] * 0.02, p[1] - normal[1] * 0.02], [p[0] + normal[0] * 0.02, p[1] + normal[1] * 0.02]];
      const strands: Strand[] = [];
      outlines.forEach((points, z) => {
        if (near.every(q => contains(points, q))) strands.push({ folded: false, z: [z, z] });
      });
      for (const other of joins) {
        const [c, d] = other.edge;
        if (Math.abs(sideOf(c, a, b)) > 1e-3 || Math.abs(sideOf(d, a, b)) > 1e-3) continue;
        if (distance(c, p) + distance(p, d) > distance(c, d) + 1e-4) continue;
        const sideI = contains(outlines[other.i], near[1]) ? 1 : 0;
        if (other.folded) strands.push({ folded: true, side: sideI, low: other.i, high: other.j });
        else strands.push({ folded: false, z: sideI ? [other.j, other.i] : [other.i, other.j] });
      }
      for (let m = 0; m < strands.length; m += 1) {
        for (let n = m + 1; n < strands.length; n += 1) {
          if (strandsCross(strands[m], strands[n])) problems.add(`(${p[0].toFixed(1)}, ${p[1].toFixed(1)}) 付近で紙がすり抜けている`);
        }
      }
    }
  }
  return [...problems];
}

function strandsCross(s: Strand, t: Strand): boolean {
  const between = (z: number, f: { low: number; high: number }) => z > f.low && z < f.high;
  if (s.folded && t.folded) return s.side === t.side && between(t.low, s) !== between(t.high, s)
    && ![s.low, s.high].some(z => z === t.low || z === t.high);
  if (s.folded && !t.folded) return between(t.z[s.side], s);
  if (!s.folded && t.folded) return between(s.z[t.side], t);
  if (!s.folded && !t.folded) return (s.z[0] - t.z[0]) * (s.z[1] - t.z[1]) < 0;
  return false;
}

/** 平らに折った状態として成り立っているかを調べ、問題点を返す。 */
export function validateStack(stack: Stack, cuts: Segment[] = []): string[] {
  const { joins, torn } = joinsOf(stack, cuts);
  return torn.length ? torn : findCrossings(stack, joins);
}

export const paperArea = (stack: Stack) => stack.reduce((sum, f) => sum + Math.abs(signedArea(f.paper)), 0);

const sheetsOf = (stack: Stack) => [...new Set(stack.map(facet => facet.sheet))].sort().join();
/** 2つの状態で、紙の同じ部分が同じ場所に置かれているか。 */
const samePlaces = (before: Stack, after: Stack) => [[before, after], [after, before]].every(([from, to]) => from.every(facet => {
  const middle = centroid(facet.paper);
  const match = to.find(f => f.sheet === facet.sheet && contains(f.paper, middle));
  // 中心がちょうど折り筋に乗る面は、反対向きの比較で確かめる。
  return !match || distance(apply(match.matrix, middle), apply(facet.matrix, middle)) < 1e-2;
}));

/** 作品の全工程を調べ、折れない箇所を「工程3: …」の形で返す。空なら、すべて折れる。 */
export function auditSteps(steps: readonly RecordedStep[]): string[] {
  return steps.flatMap((step, index) => {
    const { start, stack } = step;
    const problems = [...validateStack(start, step.startCuts), ...validateStack(stack, step.cuts)];
    const cut = step.marks.some(mark => mark.type === 'line' && mark.kind === 'cut');
    const areaOf = (state: Stack, sheet: number) => paperArea(state.filter(facet => facet.sheet === sheet));
    const changed = start.some(({ sheet }) => Math.abs(areaOf(start, sheet) - areaOf(stack, sheet)) > 0.01);
    if (changed && !cut) problems.push('切っていないのに、紙の面積が変わっている');
    // 別の紙に取りかかる工程では、並べ直してよい。
    const before = steps[index - 1]?.stack ?? start;
    if (sheetsOf(before) === sheetsOf(start) && !samePlaces(before, start)) problems.push('前の工程の終わりと、形がつながっていない');
    return [...new Set(problems)].map(problem => `工程${index + 1}: ${problem}`);
  });
}
