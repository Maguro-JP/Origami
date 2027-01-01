import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, modelOf } from '../src/catalog';
import { contains, distance, lerp, samePlace } from '../src/folding/engine';
import type { Segment, Stack, Vec } from '../src/folding/engine';
import { draw } from '../src/folding/model';
import type { Drawing, Mark, RecordedStep } from '../src/folding/model';
import { boxOf, groupsOf } from '../src/folding/view';
import { continues, foldBetween, foldsSeen, pairsOver, passes, viewer } from './sample';
import type { Pair } from './sample';

const point = ([x, y]: Vec) => `(${x.toFixed(1)}, ${y.toFixed(1)})`;
const JAPANESE = { valley: '谷折り', mountain: '山折り' };

/** 平らになるまで折らず、くせだけをつける工程。折り線は目安なので、折った後の形とは比べない。 */
const HINTED: Record<string, number> = { butterfly: 6, 'masu-box': 6, piano: 7 };

const linesOf = (marks: Mark[]) => marks.flatMap(mark => mark.type === 'line' && mark.kind !== 'cut'
  ? mark.points.slice(1).map((q, i) => ({ kind: mark.kind as 'valley' | 'mountain', points: [mark.points[i], q] as const })) : []);

/** 図の線と比べる、折った後の形。折って戻す工程では、平らな紙から折り始めたときの形をすべて挙げる。 */
function foldedStates({ start, stack, phases }: RecordedStep): Stack[] {
  if (!phases.some(phase => phase.kind === 'crease')) return [stack];
  const unfolded = (state: Stack) => state.every(facet => start.some(other => other.sheet === facet.sheet && samePlace(other.matrix, facet.matrix)
    && contains(other.paper, facet.paper.reduce<Vec>((sum, p) => [sum[0] + p[0] / facet.paper.length, sum[1] + p[1] / facet.paper.length], [0, 0]), -1e-6)));
  return phases.filter((_, i) => unfolded(phases[i - 1]?.stack ?? start)).map(phase => phase.stack);
}

/** 図の折り線と、点の行き先から求めた折れ目の食い違い。 */
function wrongLines(step: RecordedStep, states: Stack[], pairs: readonly Pair[]): string[] {
  const { start, startCuts } = step;
  const lines = linesOf(step.marks);
  const missing = states.flatMap(state => foldsSeen(pairs, start, state, startCuts)).filter(({ pair, kind }) => !lines.some(line => line.kind === kind && passes(line.points, pair)))
    .map(({ pair, kind }) => `${point(pair[0])} の近くが${JAPANESE[kind]}になるのに、その線が無い`);
  const top = viewer(start);
  const extra = lines.flatMap(({ kind, points: [a, b] }) => [0.23, 0.51, 0.79].flatMap(t => {
    const at = lerp(a, b, t);
    const [nx, ny] = [-(b[1] - a[1]) / distance(a, b) * 0.05, (b[0] - a[0]) / distance(a, b) * 0.05];
    const sides: Pair = [[at[0] - nx, at[1] - ny], [at[0] + nx, at[1] + ny]];
    const real = sides.some(p => { const facet = top(p); return facet && states.some(state => foldBetween(facet, sides, state) === kind); });
    return real ? [] : [`${point(at)} に${JAPANESE[kind]}の線があるのに、見えている紙がそう折れない`];
  }));
  return [...missing, ...extra];
}

/** 点を囲む8つの点。 */
const around = ([x, y]: Vec, radius: number) => [0, 1, 2, 3, 4, 5, 6, 7].map((i): Vec => [x + Math.cos(i * Math.PI / 4) * radius, y + Math.sin(i * Math.PI / 4) * radius]);

/** 画面と同じ順番で塗ったとき、その点に黒い線が残るか。後から塗る面は、ふちの分だけ外側まで線を隠す。 */
function inked(groups: readonly Drawing[], unit: number, p: Vec): boolean {
  const near = ([a, b]: Segment, reach: number) => {
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (distance(a, b) ** 2 || 1)));
    return distance(p, lerp(a, b, t)) < reach;
  };
  return groups.reduce((ink, group) => {
    const painted = group.some(({ points }) => points.length > 2 && (contains(points, p) || points.some((a, i) => near([a, points[(i + 1) % points.length]], unit * 0.2))));
    return group.some(facet => facet.edges.some(edge => near(edge, unit * 0.25))) || (ink && !painted);
  }, false);
}

/** 見えている紙の境目に黒い線があり、平らに続く所には無いことを調べる。 */
function wrongEdges(stack: Stack, cuts: readonly Segment[]): string[] {
  const drawing = draw(stack, [...cuts]);
  const groups = groupsOf(drawing);
  const unit = boxOf([{ drawing }]).size / 100;
  const top = viewer(stack);
  const edges = drawing.flatMap(facet => facet.edges);
  const joined = ([p, q]: Pair) => {
    const [first, second] = [top(p), top(q)];
    return first === second && !first || !!first && !!second && continues(first, second, [p, q], cuts);
  };
  return [...pairsOver(stack)].flatMap(pair => {
    if (joined(pair)) {
      return edges.filter(edge => passes(edge, pair, 0)).flatMap(edge => {
        const at = crossingPoint(edge, pair);
        // すぐ近くに本物の境目があれば、その線の太さが届いているだけで、余分な線ではない。
        return inked(groups, unit, at) && around(at, unit * 0.5).every(near => joined([at, near])) ? [`${point(at)} に余分な線がある`] : [];
      });
    }
    let [from, to] = pair;
    while (distance(from, to) > 1e-3) {
      const middle = lerp(from, to, 0.5);
      if (joined([from, middle])) from = middle; else to = middle;
    }
    return inked(groups, unit, from) ? [] : [`${point(from)} の境目に線が無い`];
  });
}
const crossingPoint = ([a, b]: Segment, [p, q]: Pair): Vec => {
  const side = (v: Vec) => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]);
  return lerp(p, q, side(p) / (side(p) - side(q) || 1));
};

const covered = (drawing: Drawing, p: Vec) => drawing.some(({ points }) => points.length > 2 && contains(points, p, -1e-3));

for (const work of catalog) {
  const { steps, finish } = modelOf(work);

  test(`${work.title}: 折り線の位置と向きが、実際に折れる所と合う`, () => {
    steps.forEach((step, i) => {
      const bends = !linesOf(step.marks).length && step.instruction.includes('折り目はつけず') || step.title === '帯の端を結ぶ';
      if (step.startPose || bends || HINTED[work.id] === i + 1) return;
      const pairs = [...pairsOver(step.start)];
      const problems = wrongLines(step, foldedStates(step), pairs);
      if (!problems.length) return;
      // 同じ折りを裏側や別の面でもくり返す工程では、最初の折りだけを図に描いてもよい。
      const repeats = step.marks.some(mark => mark.type === 'note' && mark.kind === 'repeat');
      const first = repeats && step.phases.length > 1 && !wrongLines(step, [step.phases[0].stack], pairs).length;
      assert.ok(first, `工程${i + 1}: ${problems[0]}（ほか${problems.length - 1}か所）`);
    });
  });

  test(`${work.title}: 紙のふちと折り目が、切れ目なく黒い線で描かれる`, () => {
    const states = [{ stack: steps[0].start, cuts: steps[0].startCuts }, ...steps];
    states.forEach(({ stack, cuts }, i) => {
      const problems = wrongEdges(stack, cuts);
      assert.equal(problems.length, 0, `工程${i}の後: ${problems[0]}（ほか${problems.length - 1}か所）`);
    });
  });

  test(`${work.title}: 目などの描き込みと矢印が、紙に合った位置にある`, () => {
    for (const mark of finish.marks) {
      const points = mark.type === 'dot' ? [mark.at] : mark.type === 'shape' ? mark.points : [];
      for (const p of points) assert.ok(around(p, mark.type === 'dot' ? mark.radius : mark.type === 'shape' && mark.closed ? 0 : 0.6).every(near => covered(finish.drawing, near)), `完成図の描き込み ${point(p)} が、紙からはみ出している`);
    }
    steps.forEach(({ marks, start, startCuts, startPose }, i) => {
      const drawing = startPose ?? draw(start, startCuts);
      for (const mark of marks) {
        if (mark.type !== 'arrow') continue;
        // 矢印は動く紙から出る。押し込む矢印だけは、紙に向かって終わる。
        const p = mark.kind === 'push' ? mark.to : mark.from;
        assert.ok([0, 2, 4].some(radius => around(p, radius).some(near => covered(drawing, near))), `工程${i + 1}の矢印 ${point(p)} が、紙から離れている`);
      }
    });
  });
}
