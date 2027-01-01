import {
  apply, centroid, clip, compose, contains, determinant, flush, IDENTITY, invert, outline, rotation, samePlace, sharedEdge, signedArea, translation, withoutHoles,
} from './engine';
import type { Facet, Matrix, Segment, Stack, Vec } from './engine';
import { drawAfter, drawBefore, facetAt, FLIP } from './model';
import type { Drawing, DrawnFacet, Finish, Mark, Phase, RecordedStep } from './model';
import { paperArea } from './validate';
import { boxOf } from './view';
import type { Box } from './view';

/**
 * 折る動きの再生。
 *
 * 折り線のまわりの回転を真上から見ると、紙の各点は折る前と後の位置を結ぶ直線の上を動く。
 * そのため、置き場所の行列を前後で混ぜるだけで、紙が起き上がって倒れる動きになる。
 * さらに、起き上がった高さの分だけ図をずらして拡大し、紙が手前に持ち上がったように見せる。
 */

/** 動かす1枚の面。from が無い面は途中から現れ、to が無い面は途中で消える。 */
type Mover = {
  facet: Facet; edges: Segment[]; from: Matrix | null; to: Matrix | null;
  /** 動く前と後の、下から数えた順番。 */
  under: number; over: number;
  /** 起き上がる向き。1 なら手前、-1 なら奥。 */
  lift: 1 | -1;
  /** 1枚の板のように一緒に動く面には、同じ番号を付ける。 */
  group: number;
};
/** 1枚の絵。opacity は立体の完成図へ溶け込ませるときに、shift は図全体をずらすときに使う。 */
export type Layer = { drawing: Drawing; marks?: Mark[]; opacity: number; markOpacity?: number; shift?: Vec };
/** 時間 0〜1 に対する絵を返す、動きの1区間。 */
export type Clip = { seconds: number; frame: (time: number) => Layer[] };
/** 1つの工程の動き。 */
export type Motion = {
  /** 動きの無い工程では空になる。 */
  clips: Clip[];
  /** 動きの前と後が、どちらも収まる範囲。 */
  box: Box;
  /** 動き終えたときに、図全体がずれている量。 */
  shift: Vec;
};

const same = (m: Matrix | null, n: Matrix | null) => m === n || (!!m && !!n && samePlace(m, n));
const blend = (m: Matrix, n: Matrix, t: number) => m.map((value, i) => value + (n[i] - value) * t) as unknown as Matrix;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
const plus = ([x, y]: Vec, [dx, dy]: Vec): Vec => [x + dx, y + dy];
const minus = ([x, y]: Vec, [dx, dy]: Vec): Vec => [x - dx, y - dy];
/** 図の中心。紙を囲む長方形の真ん中。 */
const middleOf = (points: readonly Vec[]): Vec => {
  const [xs, ys] = [points.map(p => p[0]), points.map(p => p[1])];
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
/** 手前に持ち上がった紙を、どれだけ上へずらし、どれだけ大きく見せるか。 */
const TILT = 0.3;
const CAMERA = 420;

function moversOf(from: Stack, to: Stack, behind: Facet[]): Mover[] {
  // 折ると面が増え、開くと減る。細かく分かれている方に合わせる。
  const [fine, coarse] = to.length >= from.length ? [to, from] : [from, to];
  const found = fine.map(facet => ({ facet, match: facetAt(coarse, facet) }));
  const swings: { swing: Matrix; lift: number }[] = [];
  /** 同じ折り線で、同じ側へ起き上がる面をまとめる。 */
  const groupOf = (a: Matrix | null, b: Matrix | null, lift: number) => {
    const swing = a && b ? compose(b, invert(a)) : IDENTITY;
    const known = swings.findIndex(other => same(other.swing, swing) && (other.lift === lift || same(swing, IDENTITY)));
    return known < 0 ? swings.push({ swing, lift }) - 1 : known;
  };
  const movers = found.map(({ facet, match }, index): Omit<Mover, 'edges'> => {
    const other = match ? { matrix: match.matrix, index: coarse.indexOf(match) } : null;
    const own = { matrix: facet.matrix, index };
    const [a, b] = fine === to ? [other, own] : [own, other];
    const lift = behind.some(f => f.sheet === facet.sheet && contains(f.paper, centroid(facet.paper))) ? -1 : 1;
    return { facet, from: a?.matrix ?? null, to: b?.matrix ?? null, under: a?.index ?? index, over: b?.index ?? index, lift,
      group: groupOf(a?.matrix ?? null, b?.matrix ?? null, lift) };
  });
  // 前後どちらでも平らに続いていて、段差も見えない継ぎ目には、線を引かない。
  const seams = movers.map((): Segment[] => []);
  /** 継ぎ目のうち、動く前（または後）の形で段差の見えない区間。 */
  const flushIn = (edges: Segment[], m: Omit<Mover, 'edges'>, n: Omit<Mover, 'edges'>, place: 'from' | 'to', level: 'under' | 'over'): Segment[] => {
    const matrix = m[place];
    if (!matrix) return edges;
    const [lower, upper] = m[level] < n[level] ? [m, n] : [n, m];
    const between = movers.flatMap(other => {
      const at = other[place];
      return at && other[level] > lower[level] && other[level] < upper[level] ? [other.facet.paper.map(p => apply(at, p))] : [];
    });
    if (!between.length) return edges;
    const back = invert(matrix);
    const below = lower.facet.paper.map(p => apply(matrix, p));
    return edges.flatMap(([p, q]) => flush([apply(matrix, p), apply(matrix, q)], below, between)).map(([p, q]): Segment => [apply(back, p), apply(back, q)]);
  };
  movers.forEach((m, i) => movers.slice(i + 1).forEach((n, k) => {
    if (m.facet.sheet !== n.facet.sheet || !same(m.from, n.from) || !same(m.to, n.to)) return;
    const edge = sharedEdge(m.facet.paper, n.facet.paper);
    if (!edge) return;
    const parts = flushIn(flushIn([edge], m, n, 'from', 'under'), m, n, 'to', 'over');
    seams[i].push(...parts); seams[i + 1 + k].push(...parts);
  }));
  return movers.map((m, i) => ({ ...m, edges: m.facet.paper.flatMap((p, k) => withoutHoles(p, m.facet.paper[(k + 1) % m.facet.paper.length], seams[i])) }));
}

const covers = (first: Facet, second: Facet, a: Matrix, b: Matrix) => {
  const [p, q] = [first.paper.map(v => apply(a, v)), second.paper.map(v => apply(b, v))];
  const clear = [0, 1].some(k => Math.min(...p.map(v => v[k])) > Math.max(...q.map(v => v[k])) - 0.05 || Math.min(...q.map(v => v[k])) > Math.max(...p.map(v => v[k])) - 0.05);
  if (clear) return false;
  const sign = Math.sign(signedArea(q));
  return Math.abs(signedArea(q.reduce<Vec[]>((rest, v, i) => rest.length ? clip(rest, v, q[(i + 1) % q.length], sign) : rest, p))) > 0.05;
};
/**
 * 別々に動く紙の前後を、どの時点で入れ替えるか。折る前の形で重なり合っていなければ、最初から折った後の順番でよい。
 * 起き上がった紙が、まだ下にあるように見えるのを防ぐ。
 */
function turningPoint(movers: Mover[]): number {
  let [atStart, atEnd] = [false, false];
  movers.forEach((m, i) => movers.slice(i + 1).forEach(n => {
    if (m.group === n.group || (m.under - n.under) * (m.over - n.over) > 0) return;
    if (m.from && n.from) atStart ||= covers(m.facet, n.facet, m.from, n.from);
    if (m.to && n.to) atEnd ||= covers(m.facet, n.facet, m.to, n.to);
  }));
  return !atStart ? 0 : !atEnd ? 1 : 0.5;
}

/** 紙全体の向きを変えるときの軸。紙の真ん中に置き、動いても紙が図の中央に留まるようにする。 */
const pivotOf = (from: Stack) => middleOf(from.flatMap(outline));
/** 紙を図の中央に留めるために、向きを変えた後の図をずらす量。 */
function driftOf(from: Stack, { kind, degrees = 0 }: Phase): Vec {
  if (kind !== 'flip' && kind !== 'turn') return [0, 0];
  const pivot = pivotOf(from);
  return minus(pivot, apply(kind === 'flip' ? FLIP : rotation(degrees), pivot));
}

function phaseClip(from: Stack, phase: Phase, shift: Vec): Clip {
  let movers: Mover[] | null = null;
  let turning = 0.5;
  if (phase.morph) { const { morph } = phase; return { seconds: 2.4, frame: time => [{ drawing: morph(ease(time)), opacity: 1, shift }] }; }
  const seconds = { fold: 1, crease: 0.7, collapse: 1.4, flip: 1, turn: 0.9, solid: 2 }[phase.kind];
  const pivot = pivotOf(from);
  const stay = translation(...driftOf(from, phase));
  const frame = (time: number): Layer[] => {
    // 最初に再生するときまで、面の対応付けを計算しない。
    if (!movers) {
      movers = moversOf(from, phase.stack, phase.behind);
      turning = turningPoint(movers);
    }
    const turned = phase.kind === 'turn' ? rotation((phase.degrees ?? 0) * ease(time), pivot) : null;
    const angle = Math.PI * ease(time);
    const [progress, height] = [(1 - Math.cos(angle)) / 2, Math.sin(angle)];
    const drawing = inOrder(movers.flatMap((mover): Placed[] => {
      const [start, target] = [mover.from ?? mover.to, mover.to ?? mover.from];
      if (!start || !target) return [];
      const opacity = clamp(!mover.from ? progress * 2 - 1 : !mover.to ? 1 - progress * 2 : 1);
      if (!opacity) return [];
      if (turned) return [{ mover, drawn: place(mover, p => apply(turned, apply(start, p)), 0) }];
      const end = compose(stay, target);
      const matrix = blend(start, end, progress);
      const moving = !same(start, end);
      return [{ mover, drawn: place(mover, p => {
        const [x, y] = apply(matrix, p);
        if (!moving) return [x, y];
        const [sx, sy] = apply(start, p);
        const [ex, ey] = apply(end, p);
        // 裏返すときは、片側が手前へ、反対側が奥へ動く。
        const z = height * (phase.kind === 'flip' ? sx - pivot[0] : mover.lift * Math.hypot(ex - sx, ey - sy) / 2);
        return [x * (1 + z / CAMERA), y * (1 + z / CAMERA) - z * TILT];
      }, moving ? 0.2 * height : 0, opacity) }];
    }), progress > turning);
    return [{ drawing, opacity: 1, shift }];
  };
  return { seconds, frame };
}

type Placed = { mover: Mover; drawn: DrawnFacet };
/** 面を下から順に並べる。late なら、動いた後の順番を使う。 */
function inOrder(items: Placed[], late: boolean): DrawnFacet[] {
  const by = (after: boolean) => ({ mover: m }: Placed, { mover: n }: Placed) => after ? m.over - n.over : m.under - n.under;
  const sorted = [...items].sort(by(late));
  const groups = new Map<number, Placed[]>();
  for (const item of sorted) groups.set(item.mover.group, [...groups.get(item.mover.group) ?? [], item]);
  for (const [group, members] of groups) {
    // 一緒に動く紙の中の順番は、見た目の裏表が入れ替わった瞬間に逆になる。ほかの紙との前後は変えない。
    const facing = members.reduce((sum, { mover: { facet, from, to }, drawn }) => from && to && determinant(from) * determinant(to) < 0
      ? sum + signedArea(drawn.points) * signedArea(facet.paper) * determinant(from) : sum, 0);
    const queue = [...members].sort(by(facing ? facing < 0 : late));
    sorted.forEach((item, i) => { if (item.mover.group === group) sorted[i] = queue.shift() ?? item; });
  }
  return sorted.map(item => item.drawn);
}

function place({ facet, edges }: Mover, at: (p: Vec) => Vec, shade: number, opacity = 1): DrawnFacet {
  const points = facet.paper.map(at);
  const turned = signedArea(points) * signedArea(facet.paper) < 0;
  return { sheet: facet.sheet, colored: turned, shade, opacity, points, edges: edges.map(([a, b]): Segment => [at(a), at(b)]), creases: facet.creases.map(([a, b]): Segment => [at(a), at(b)]) };
}

/** 工程の動き。finish は、最後の工程にだけ渡す。 */
export function motionOf(step: RecordedStep, finish?: Finish): Motion {
  const clips: Clip[] = [];
  let shift: Vec = [0, 0];
  step.phases.forEach((phase, i) => {
    const from = step.phases[i - 1]?.stack ?? step.start;
    clips.push(phaseClip(from, phase, shift));
    shift = plus(shift, driftOf(from, phase));
  });
  const [before, after, folded] = [drawBefore(step), drawAfter(step), shift];
  // はさみで切った分が、消えていくように見せる。
  if (paperArea(step.start) - paperArea(step.stack) > 1) clips.push({ seconds: 1, frame: time => [{ drawing: before, opacity: 1 - ease(time) }, { drawing: after, opacity: 1, shift: folded }] });
  if (finish?.morph) {
    const { morph } = finish;
    clips.push({ seconds: 2.4, frame: time => [{ drawing: morph(ease(time)), opacity: 1, shift: folded }] });
  } else if (finish?.sketch) {
    // 平らな形から立体の完成図へ、中心をそろえて溶け込ませる。
    const { drawing, marks } = finish;
    const settled = plus(folded, minus(middleOf(after.flatMap(f => f.points)), middleOf(drawing.flatMap(f => f.points))));
    shift = settled;
    clips.push({ seconds: 1.2, frame: time => [
      { drawing: after, opacity: 1 - ease(time * 1.8 - 0.8), shift: folded },
      { drawing, marks: time > 0.9 ? marks : [], opacity: ease(time * 1.8), shift: settled },
    ] });
  } else if (finish?.marks.length) {
    const { drawing, marks } = finish;
    clips.push({ seconds: 0.8, frame: time => [{ drawing, marks, opacity: 1, markOpacity: ease(time), shift: folded }] });
  }
  const box = boxOf([{ drawing: before, marks: step.marks }, { drawing: finish?.drawing ?? after, marks: finish?.marks, shift }], step.focus);
  return { clips, box, shift };
}

export const secondsOf = (clips: Clip[]) => clips.reduce((sum, clip) => sum + clip.seconds, 0);

/** 全体の中の割合 progress（0〜1）に当たる絵。 */
export function frameAt(clips: Clip[], progress: number): Layer[] {
  let rest = Math.min(1, Math.max(0, progress)) * secondsOf(clips);
  for (const clip of clips) {
    if (rest <= clip.seconds || clip === clips[clips.length - 1]) return clip.frame(Math.min(1, rest / clip.seconds));
    rest -= clip.seconds;
  }
  return [];
}
