import {
  apply, centroid, clip, collapse, contains, distance, EPS, flush, foldStack, IDENTITY, lerp, mirror, outline, reflection, rotation, samePlace, showsColor,
  sideOf, signedArea, spanAlong, transformStack, withoutHoles,
} from './engine';
import type { Facet, FoldOptions, Matrix, PaperFacet, Segment, Stack, Vec } from './engine';
import { foldLines, withCreases } from './lines';
import { joinsOf, paperArea } from './validate';

/** behind と creaseBehind は、紙の後ろへ回る動き。crease と creaseBehind は、折って戻す動き。 */
export type ArrowKind = 'fold' | 'behind' | 'crease' | 'creaseBehind' | 'push' | 'insert';
export type NoteKind = 'flip' | 'rotate' | 'inflate' | 'repeat' | 'draw';
export type Mark =
  | { type: 'line'; kind: 'valley' | 'mountain' | 'cut'; points: Vec[] }
  | { type: 'arrow'; kind: ArrowKind; from: Vec; to: Vec; /** 決まった道筋を通すときの、途中の点。 */ via?: Vec[] }
  | { type: 'shape'; points: Vec[]; fill: string; closed?: boolean }
  | { type: 'dot'; at: Vec; radius: number; fill: string }
  | { type: 'note'; kind: NoteKind; text: string };

/** 画面に描く1枚の面。shade は、0 なら平ら、1 に近いほど暗い陰。 */
export type DrawnFacet = { sheet: number; colored: boolean; shade?: number; opacity?: number; points: Vec[]; edges: Segment[]; creases: Segment[] };
export type Drawing = DrawnFacet[];
/** 図に写す範囲。紙が細長く、全体を写すと小さくなりすぎるときに使う。 */
export type Focus = { center: Vec; size: number };

/** 時間 0〜1 に対する立体の絵。0 は、その工程を始めるときの形に合わせる。 */
export type Morph = (t: number) => Drawing;
/** 折る動きの1段階。crease は「折って戻す」動きの片道、turn は紙の向きを変える動き、solid は立体の動き。 */
export type Phase = {
  kind: 'fold' | 'crease' | 'collapse' | 'flip' | 'turn' | 'solid';
  stack: Stack;
  /** 裏側へ回り込む面。 */
  behind: Facet[];
  degrees?: number;
  morph?: Morph;
};
export type RecordedStep = {
  title: string; instruction: string;
  marks: Mark[]; focus?: Focus;
  /** 折る前と折った後の状態。 */
  start: Stack; stack: Stack;
  startCuts: Segment[]; cuts: Segment[];
  /** 平らにならない途中の形。無ければ stack をそのまま図にする。 */
  startPose?: Drawing; pose?: Drawing;
  phases: Phase[];
};
/**
 * 完成した姿。sketch は、立体になるため3次元の形から描いたもの。
 * morph があれば、最後の工程の平らな状態（0）から完成形（1）まで、形を連続して変えられる。
 */
export type Finish = { drawing: Drawing; marks: Mark[]; sketch: boolean; morph?: Morph };

const CORNERS = (w: number, h: number): Vec[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
/** 正方形の対角線の半分。ひし形に置いたときの頂点までの距離。 */
export const H = 50 * Math.SQRT2;
export const square = CORNERS(100, 100);
export const diamond: Vec[] = [[0, -H], [H, 0], [0, H], [-H, 0]];
export const rectangle = CORNERS;
/** 左右に裏返す。 */
export const FLIP = reflection([0, 0], [0, 1]);

export function newSheet(paper: Vec[], sheet = 0, matrix: Matrix = IDENTITY): Stack {
  return [{ sheet, tag: '', paper, matrix, creases: [] }];
}

/** 折り線からいちばん遠い点。辺全体が同じ距離にあるときは、その辺の中央。 */
function farthest(points: Vec[], reach: (p: Vec) => number, a: Vec, b: Vec): Vec {
  const most = Math.max(...points.map(reach));
  const candidates = points.filter(p => reach(p) > most - 1e-3);
  const [first, last] = spanAlong(candidates, a, b) ?? [candidates[0], candidates[0]];
  return lerp(first, last, 0.5);
}

/** 面ごとの、線を引くべき輪郭。平らなまま隣へ続く継ぎ目は除く。 */
export function realEdges(stack: Stack, cuts?: Segment[]): Segment[][] {
  const outlines = stack.map(outline);
  const seams = joinsOf(stack, cuts).joins.filter(join => !join.folded)
    .map(({ i, j, edge }) => ({ i, j, parts: flush(edge, outlines[i], outlines.slice(i + 1, j)) }));
  return outlines.map((points, index) => {
    const own = seams.filter(({ i, j }) => i === index || j === index).flatMap(seam => seam.parts);
    return points.flatMap((p, i) => withoutHoles(p, points[(i + 1) % points.length], own));
  });
}

const isConvex = (points: readonly Vec[]) => {
  const orientation = Math.sign(signedArea(points));
  return points.every((p, i) => {
    const [q, r] = [points[(i + 1) % points.length], points[(i + 2) % points.length]];
    return distance(p, q) < EPS || sideOf(r, p, q) * orientation > -EPS;
  });
};

/** piece から、凸多角形 cover に隠れる部分を切り落とした残り。 */
function uncovered(piece: Vec[], cover: Vec[]): Vec[][] {
  const orientation = Math.sign(signedArea(cover));
  const rest: Vec[][] = [];
  let inside = piece;
  for (const [i, a] of cover.entries()) {
    const b = cover[(i + 1) % cover.length];
    if (distance(a, b) < EPS) continue;
    const outside = clip(inside, a, b, -orientation);
    inside = clip(inside, a, b, orientation);
    if (!inside.length) return [piece];
    if (outside.length) rest.push(outside);
  }
  return rest;
}

/** 手前の面にすっかり隠れる面を省く。描く量が減り、継ぎ目から下の紙が透けることもない。 */
export function visibleFacets(drawing: Drawing): Drawing {
  const covers = drawing.map(facet => facet.points.length > 2 && isConvex(facet.points) ? facet.points : null);
  return drawing.filter((facet, index) => {
    if (facet.points.length < 3) return true;
    let pieces = [facet.points];
    for (let above = drawing.length - 1; above > index && pieces.length; above -= 1) {
      const cover = covers[above];
      if (cover) pieces = pieces.flatMap(piece => uncovered(piece, cover));
    }
    return pieces.some(piece => Math.abs(signedArea(piece)) > 0.02);
  });
}

const drawings = new WeakMap<Stack, { drawing: Drawing; cuts: Segment[] }>();
/** 折った状態を図にする。同じ状態は前の工程と次の工程の両方で使うため、結果を覚えておく。 */
export function draw(stack: Stack, cuts: Segment[] = []): Drawing {
  const known = drawings.get(stack);
  if (known && known.cuts.length === cuts.length) return known.drawing;
  const edges = realEdges(stack, cuts);
  const drawing = visibleFacets(stack.map((facet, index) => ({
    sheet: facet.sheet, colored: showsColor(facet), points: outline(facet), edges: edges[index],
    creases: facet.creases.map(([a, b]): Segment => [apply(facet.matrix, a), apply(facet.matrix, b)]),
  })));
  drawings.set(stack, { drawing, cuts });
  return drawing;
}

/** 工程の前と後の図。 */
export const drawBefore = (step: RecordedStep): Drawing => step.startPose ?? draw(step.start, step.startCuts);
export const drawAfter = (step: RecordedStep): Drawing => step.pose ?? draw(step.stack, step.cuts);

/** 紙の上で同じ場所にある面を探す。 */
export const facetAt = (stack: Stack, facet: Facet) => {
  const middle = centroid(facet.paper);
  return stack.find(f => f.sheet === facet.sheet && contains(f.paper, middle));
};
/** facets の面が、stack の中でも同じ場所に置かれているか。 */
const restsIn = (facets: Facet[], stack: Stack) => facets.every(f => {
  const before = facetAt(stack, f);
  return !!before && samePlace(before.matrix, f.matrix);
});

type MarkOptions = { /** 矢印を描かず、直前の動きと同時に折る。 */ quiet?: boolean; /** 矢印の種類。省略すると折り方から決め、false なら矢印だけを省く。 */ arrow?: ArrowKind | false };

/**
 * 折り操作を順に記録し、工程ごとの図と動きの元になるデータを作る。
 * 折り線は、工程の前と後の形を比べて自動で引く。折り方の側で線の位置や向きを書く必要はない。
 */
export class Model {
  stack: Stack;
  cuts: Segment[] = [];
  steps: RecordedStep[] = [];
  focus?: Focus;
  private finished: Omit<Finish, 'drawing'> & { drawing?: Drawing } | null = null;
  private marks: Mark[] = [];
  private start: Stack;
  private startCuts: Segment[] = [];
  private phases: Phase[] = [];
  private separated = false;
  private posed?: Drawing;
  /** 図に折り線を描くのは、ここまでの折り。無ければ、工程の終わりまで。 */
  private shown?: Stack;
  /** この工程で、紙の向きを変えたか。 */
  private turned = false;
  /** 折り目をつけない工程か。 */
  private bent = false;

  constructor(stack: Stack) { this.stack = stack; this.start = stack; }

  step(title: string, instruction: string, action: () => void) {
    const [focus, startPose] = [this.focus, this.posed];
    [this.marks, this.phases, this.start, this.startCuts] = [[], [], this.stack, [...this.cuts]];
    [this.posed, this.shown, this.turned, this.bent, this.separated] = [undefined, undefined, false, false, false];
    action();
    // 折ってあった所を開くと、折り筋が残る。
    this.stack = withCreases(this.stack, this.start, this.cuts);
    this.settle();
    if (new Set(this.phases.map(phase => phase.kind === 'crease')).size > 1) throw new Error(`「${title}」: 折り筋をつける操作と、折る操作は、別の工程に分けてください`);
    if (!this.bent) this.drawLines(this.start, this.shown ?? this.stack);
    this.steps.push({ title, instruction, marks: this.marks, focus, start: this.start, stack: this.stack, startCuts: this.startCuts, cuts: [...this.cuts],
      startPose, pose: this.posed, phases: this.phases });
    return this;
  }

  /** 完成図に、目や窓などの描き込みを足す。 */
  decorate(...marks: Mark[]) { this.finished = { marks, sketch: false }; return this; }
  /** 平らな図では伝わらない完成形を、立体の絵で示す。関数で渡すと、平らな状態からの変化も描ける。 */
  sketch(drawing: Drawing | Morph, ...marks: Mark[]) {
    const morph = typeof drawing === 'function' ? drawing : undefined;
    this.finished = { drawing: typeof drawing === 'function' ? drawing(1) : drawing, marks, sketch: true, morph };
    return this;
  }
  get finish(): Finish {
    const { drawing, ...rest } = this.finished ?? { marks: [], sketch: false };
    return { ...rest, drawing: drawing ?? draw(this.stack, this.cuts) };
  }

  mark(...marks: Mark[]) {
    // 図は工程を始めるときの向きで描く。向きを変えた後の位置に印を付けると、図と重ならない。
    if (this.turned && marks.some(mark => mark.type !== 'note')) throw new Error('紙の向きを変えた後の印は、次の工程に分けてください');
    this.marks.push(...marks);
  }
  note(kind: NoteKind, text: string) { this.mark({ type: 'note', kind, text }); }
  arrow(from: Vec, to: Vec, kind: ArrowKind = 'fold', via?: Vec[]) { this.mark({ type: 'arrow', kind, from, to, via }); }
  /** before から after へ折るときの折り線を、矢印より下に描く。 */
  private drawLines(before: Stack, after: Stack) {
    this.marks.unshift(...foldLines(before, after, this.cuts).map(({ kind, points }): Mark => ({ type: 'line', kind, points: [...points] })));
  }

  /** ここまでの動きが終わってから、次の折りを動かす。付けなければ、quiet の折りは直前と同時に動く。 */
  pause() { this.separated = true; }

  /** 同じ折りを、ひだをめくりながら別の面でもくり返す。動きは付けるが、図に描くのはくり返す前の折りだけにする。 */
  repeat(action: () => void) {
    this.settle();
    this.shown ??= this.stack;
    this.pause();
    action();
  }

  /** 直前の段階が始まったときの状態。 */
  private get phaseStart(): Stack { return this.phases[this.phases.length - 2]?.stack ?? this.start; }

  /** 操作を通さずに stack を書き換えた結果を、動きの記録へ反映する。 */
  private settle() {
    const last = this.phases[this.phases.length - 1];
    const known = last?.stack ?? this.start;
    if (this.stack === known) return;
    // 重なり順や名前だけの変更なら、新しい段階にはしない。はさみで切ったときは、切る前の形を start に残す。
    const uncut = this.cuts.length === this.startCuts.length && paperArea(this.start) - paperArea(this.stack) < 1;
    if (!restsIn(this.stack, known)) this.phases.push({ kind: 'collapse', stack: this.stack, behind: [] });
    else if (last) last.stack = this.stack;
    else if (uncut) this.start = this.stack;
  }

  /** 直線 a→b で toward 側を折る。 */
  fold(a: Vec, b: Vec, toward: Vec, options: FoldOptions & MarkOptions = {}) {
    if (this.turned) throw new Error('紙の向きを変えた後の折りは、次の工程に分けてください');
    this.settle();
    const { stack, moved } = foldStack(this.stack, a, b, toward, options);
    const behind = options.place === 'back';
    const last = this.phases[this.phases.length - 1];
    // 別々の面なら同時に、同じ面をもう一度折るなら次の段階として動かす。
    const together = last && !this.separated && ['fold', 'collapse'].includes(last.kind) && (options.quiet || restsIn(moved, this.phaseStart));
    this.separated = false;
    if (together) { last.stack = stack; if (behind) last.behind.push(...moved); }
    else this.phases.push({ kind: 'fold', stack, behind: behind ? [...moved] : [] });
    this.stack = stack;
    if (options.quiet || options.arrow === false) return;
    if (!restsIn(moved, this.start)) throw new Error('この工程で既に動いた紙に、矢印は付けられません。arrow: false を付けてください');
    const corners = moved.flatMap(outline);
    const tip = farthest(corners, p => Math.abs(sideOf(p, a, b)), a, b);
    this.arrow(tip, mirror(tip, a, b), options.arrow ?? (behind ? 'behind' : typeof options.place === 'object' ? 'insert' : 'fold'));
  }

  /** 点 from が点 to に重なるように折る。 */
  bring(from: Vec, to: Vec, options: FoldOptions & MarkOptions = {}) {
    const middle = lerp(from, to, 0.5);
    this.fold(middle, [middle[0] - (to[1] - from[1]), middle[1] + (to[0] - from[0])], from, options);
  }

  /** 操作を試した結果を返す。状態と記録は、元のままにする。 */
  private attempt(action: () => void) {
    this.settle();
    const { stack, start, marks, phases } = this;
    [this.start, this.marks, this.phases] = [stack, [], []];
    action();
    this.settle();
    const tried = { stack: this.stack, marks: this.marks, phases: this.phases };
    [this.stack, this.start, this.marks, this.phases] = [stack, start, marks, phases];
    return tried;
  }

  /** 折って、元に戻す。折った所には折り筋が残る。続けて何回か折るときは、最初の折りだけを図に描く。 */
  crease(action: () => void) {
    const tried = this.attempt(action);
    const flat = this.stack;
    this.stack = withCreases(flat, tried.stack, this.cuts);
    // 開くときは、折ったときと逆の順にたどる。
    const forward = tried.phases.map(({ stack, behind }): Phase => ({ kind: 'crease', stack, behind }));
    const back = forward.map(({ behind }, i): Phase => ({ kind: 'crease', stack: forward[i - 1]?.stack ?? this.stack, behind })).reverse();
    this.phases.push(...forward, ...back);
    this.drawLines(flat, forward[0].stack);
    const returning: Partial<Record<ArrowKind, ArrowKind>> = { fold: 'crease', behind: 'creaseBehind' };
    this.mark(...tried.marks.map(mark => mark.type === 'arrow' ? { ...mark, kind: returning[mark.kind] ?? mark.kind } : mark));
  }

  /** 平らになるまでは折らない工程（壁を立てる、くせをつける）の、折り線だけを図に描く。 */
  hint(action: () => void) { this.drawLines(this.stack, this.attempt(action).stack); }

  /** 折り目をつけずに曲げる。動きは付けるが、折り線は描かない。 */
  bend(action: () => void) { this.bent = true; action(); }

  collapse(facets: PaperFacet[], root: string, matrix = this.stack[0].matrix, flat: [string, string][] = []) {
    this.settle();
    this.stack = collapse(facets, root, matrix, this.stack[0].sheet, flat);
    this.phases.push({ kind: 'collapse', stack: this.stack, behind: [] });
  }

  /** 側面を立てるなど、平らにならない途中の形を立体で示す。計算上の折り状態は変えない。 */
  pose(morph: Morph) {
    this.settle();
    this.phases.push({ kind: 'solid', stack: this.stack, behind: [], morph });
    this.posed = morph(1);
  }

  /** 左右に裏返す。 */
  flip(note = true) {
    this.settle();
    this.stack = transformStack(this.stack, FLIP);
    this.phases.push({ kind: 'flip', stack: this.stack, behind: [] });
    this.turned = true;
    if (note) this.note('flip', '裏返す');
  }

  rotate(degrees: number, note = true) {
    this.settle();
    this.stack = transformStack(this.stack, rotation(degrees));
    this.phases.push({ kind: 'turn', stack: this.stack, behind: [], degrees });
    this.turned = true;
    if (note) this.note('rotate', '向きを変える');
  }
}
