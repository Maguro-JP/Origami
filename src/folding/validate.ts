import { apply, beside, centroid, contains, determinant, distance, lerp, outline, samePlace, sharedEdge, sideOf, signedArea, split, withoutHoles } from './engine';
import type { Segment, Stack } from './engine';
import type { RecordedStep } from './model';

/** 紙がつながっている2つの面。i は j より下にある。paper は境目の紙の上の位置、edge は折った後の位置。 */
type Join = { i: number; j: number; paper: Segment; edge: Segment; folded: boolean };

export function joinsOf(stack: Stack, cuts: Segment[] = []): { joins: Join[]; torn: string[] } {
  const joins: Join[] = [];
  const torn: string[] = [];
  for (let i = 0; i < stack.length; i += 1) {
    for (let j = i + 1; j < stack.length; j += 1) {
      const [f, g] = [stack[i], stack[j]];
      if (f.sheet !== g.sheet) continue;
      const shared = sharedEdge(f.paper, g.paper);
      // はさみで切った所は、つながっていない。
      for (const paper of shared ? withoutHoles(...shared, cuts) : []) {
        const gap = Math.max(...paper.map(p => distance(apply(f.matrix, p), apply(g.matrix, p))));
        if (gap > 1e-2) { torn.push(`${f.tag || '面'}#${i} と ${g.tag || '面'}#${j} が ${gap.toFixed(2)} 離れている`); continue; }
        joins.push({ i, j, paper, edge: [apply(f.matrix, paper[0]), apply(f.matrix, paper[1])],
          folded: determinant(f.matrix) * determinant(g.matrix) < 0 });
      }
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
    // 折り目の上を等間隔に調べると、細い紙のすり抜けを見落とす。ほかの紙の辺が届く所で区切り、区間ごとに1点を調べる。
    for (const part of split(join.edge, outlines)) {
      const p = lerp(part[0], part[1], 0.5);
      const near = beside(part);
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

/** 2つの状態で、紙の同じ部分が、同じ場所に同じ向きで置かれているか。片方にしか無い紙は比べない。 */
const samePlaces = (before: Stack, after: Stack) => [[before, after], [after, before]].every(([from, to]) => from.every(facet => {
  const middle = centroid(facet.paper);
  const match = to.find(f => f.sheet === facet.sheet && contains(f.paper, middle));
  // 中心がちょうど折り筋に乗る面は、反対向きの比較で確かめる。
  return !match || samePlace(match.matrix, facet.matrix);
}));

/** 作品の全工程を調べ、折れない箇所を「工程3: …」の形で返す。空なら、すべて折れる。 */
export function auditSteps(steps: readonly RecordedStep[]): string[] {
  return steps.flatMap((step, index) => {
    const { start, stack, phases } = step;
    // 折った後だけでなく、途中の形も調べる。
    const states = [...new Set([...phases.map(phase => phase.stack), stack])];
    const problems = [...validateStack(start, step.startCuts), ...states.flatMap(state => validateStack(state, step.cuts))];
    const cut = step.marks.some(mark => mark.type === 'line' && mark.kind === 'cut');
    for (const sheet of new Set(start.map(facet => facet.sheet))) {
      const [area, rest] = [start, stack].map(state => paperArea(state.filter(facet => facet.sheet === sheet)));
      if (rest > area + 0.01) problems.push('紙の面積が増えている');
      if (rest < area - 0.01 && !cut) problems.push('切っていないのに、紙の面積が減っている');
    }
    if (index && !samePlaces(steps[index - 1].stack, start)) problems.push('前の工程の終わりと、形がつながっていない');
    return [...new Set(problems)].map(problem => `工程${index + 1}: ${problem}`);
  });
}
