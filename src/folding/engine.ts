/**
 * 平らに折る折り紙の計算エンジン。
 *
 * 紙を「面（Facet）」の重なりとして持ち、折るたびに面を折り線で分割して鏡映する。
 * 面は紙の上の位置（paper）と、折った後の置き場所（matrix）の両方を覚えているため、
 * 「紙が破れていないか」「紙どうしがすり抜けていないか」を後から検査できる。
 *
 * 座標は x が右、y が下。正方形の紙は1辺を100とし、中心を原点に置く。
 */
export type Vec = readonly [number, number];
/** x' = a*x + c*y + e, y' = b*x + d*y + f */
export type Matrix = readonly [number, number, number, number, number, number];
export type Segment = readonly [Vec, Vec];

export type Facet = {
  sheet: number;
  /** 折り操作の対象を選ぶための名前。 */
  tag: string;
  paper: Vec[];
  matrix: Matrix;
  /** 折って開いた跡（紙の上の座標）。 */
  creases: Segment[];
};

/** 先頭がいちばん下、末尾がいちばん手前。 */
export type Stack = Facet[];

/**
 * 折った面の行き先。after は、指定した名前の面のすぐ上に差し込む。
 * inside を付けると中割り折りになり、after 側の面と残りの面がそれぞれ内側へ折れる。
 */
export type Placement = 'front' | 'back' | { after: TagSelector; inside?: boolean };

export type FoldOptions = {
  /** 対象の面の名前、または名前の条件。省略するとすべての面。 */
  tags?: TagSelector;
  /** 手前から何枚を折るか。省略するとすべて。 */
  layers?: number;
  place?: Placement;
  /** 折った面に付け直す名前。 */
  retag?: string | ((tag: string) => string);
};
export type TagSelector = string[] | ((tag: string) => boolean);
export const selects = (selector: TagSelector | undefined, tag: string) =>
  !selector || (typeof selector === 'function' ? selector(tag) : selector.includes(tag));

export const EPS = 1e-6;
export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

export const apply = (m: Matrix, [x, y]: Vec): Vec => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** 先に inner、次に outer を適用する。 */
export function compose(outer: Matrix, inner: Matrix): Matrix {
  const [e, f] = apply(outer, [inner[4], inner[5]]);
  return [
    outer[0] * inner[0] + outer[2] * inner[1], outer[1] * inner[0] + outer[3] * inner[1],
    outer[0] * inner[2] + outer[2] * inner[3], outer[1] * inner[2] + outer[3] * inner[3], e, f,
  ];
}

export function invert(m: Matrix): Matrix {
  const det = m[0] * m[3] - m[1] * m[2];
  const [a, b, c, d] = [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

export function reflection(a: Vec, b: Vec): Matrix {
  const angle = 2 * Math.atan2(b[1] - a[1], b[0] - a[0]);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [cos, sin, sin, -cos, a[0] - cos * a[0] - sin * a[1], a[1] - sin * a[0] + cos * a[1]];
}

export function rotation(degrees: number, [x, y]: Vec = [0, 0]): Matrix {
  const [cos, sin] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  return [cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y];
}

export const translation = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y];
export const determinant = (m: Matrix) => m[0] * m[3] - m[1] * m[2];
/** 2つの行列が、紙を同じ場所に同じ向きで置くか。 */
export const samePlace = (m: Matrix, n: Matrix) => m.every((value, i) => Math.abs(value - n[i]) < 1e-3);
export const distance = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const mirror = (p: Vec, a: Vec, b: Vec) => apply(reflection(a, b), p);

/** 直線 a→b から点 p までの符号付き距離。 */
export function sideOf(p: Vec, a: Vec, b: Vec): number {
  return ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / distance(a, b);
}

export function signedArea(points: readonly Vec[]): number {
  return points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2;
}

export const centroid = (points: readonly Vec[]): Vec => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
];

export const outline = (facet: Facet): Vec[] => facet.paper.map(p => apply(facet.matrix, p));
/** 色の面が見えているか。白い面を上にした置き方を基準にする。 */
export const showsColor = (facet: Facet) => determinant(facet.matrix) < 0;

/** 凸多角形の、直線 a→b から見て sign 側だけを残す。 */
export function clip(points: readonly Vec[], a: Vec, b: Vec, sign: number): Vec[] {
  const result: Vec[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const [dp, dq] = [sideOf(p, a, b) * sign, sideOf(q, a, b) * sign];
    if (dp >= -EPS) result.push(p);
    if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) result.push(lerp(p, q, dp / (dp - dq)));
  });
  return result.length >= 3 && Math.abs(signedArea(result)) > 1e-4 ? result : [];
}

export function clipSegment([p, q]: Segment, a: Vec, b: Vec, sign: number): Segment | null {
  const [dp, dq] = [sideOf(p, a, b) * sign, sideOf(q, a, b) * sign];
  if (dp < EPS && dq < EPS) return null;
  if (dp >= -EPS && dq >= -EPS) return [p, q];
  const cut = lerp(p, q, dp / (dp - dq));
  return dp > 0 ? [p, cut] : [cut, q];
}

/** 凸多角形の内側に点があるか（境界は含まない）。 */
export function contains(points: readonly Vec[], p: Vec, margin = 1e-4): boolean {
  const orientation = Math.sign(signedArea(points));
  return points.every((a, i) => {
    const b = points[(i + 1) % points.length];
    return distance(a, b) < EPS || sideOf(p, a, b) * orientation > margin;
  });
}

/** 面の、折った後の座標で見た直線の片側。無ければ null。 */
export function facetSide(facet: Facet, a: Vec, b: Vec, sign: number): Facet | null {
  const back = invert(facet.matrix);
  const [pa, pb] = [apply(back, a), apply(back, b)];
  const paperSign = sign * Math.sign(determinant(facet.matrix));
  const paper = clip(facet.paper, pa, pb, paperSign);
  if (!paper.length) return null;
  const creases = facet.creases.flatMap(s => clipSegment(s, pa, pb, paperSign) ?? []) as unknown as Vec[];
  const pairs: Segment[] = [];
  for (let i = 0; i < creases.length; i += 2) pairs.push([creases[i], creases[i + 1]]);
  return { ...facet, paper, creases: pairs };
}

/** 直線 a→b で、toward のある側を反対側へ折る。moved は折られた面の、折る前の形。 */
export function foldStack(stack: Stack, a: Vec, b: Vec, toward: Vec, options: FoldOptions = {}): { stack: Stack; moved: Facet[] } {
  const sign = Math.sign(sideOf(toward, a, b));
  if (!sign) throw new Error('折る側を示す点が折り線の上にあります');
  const outlines = stack.map(outline);
  const kept: Stack = [];
  const moved: Facet[] = [];
  stack.forEach((facet, index) => {
    const part = selects(options.tags, facet.tag) ? facetSide(facet, a, b, sign) : null;
    const covered = part && options.layers !== undefined
      ? outlines.filter((other, i) => i > index && contains(other, centroid(outline(part)))).length : 0;
    if (!part || (options.layers !== undefined && covered >= options.layers)) { kept.push(facet); return; }
    moved.push(part);
    const rest = facetSide(facet, a, b, -sign);
    if (rest) kept.push(rest);
  });
  if (!moved.length) throw new Error('折る対象の面がありません');
  const flip = reflection(a, b);
  const rename = (tag: string) => typeof options.retag === 'function' ? options.retag(tag) : options.retag ?? tag;
  const turned = moved.map(f => ({ ...f, matrix: compose(flip, f.matrix), tag: rename(f.tag) }));
  const place = options.place ?? 'front';
  if (place === 'front') return { stack: [...kept, ...turned.reverse()], moved };
  if (place === 'back') return { stack: [...turned.reverse(), ...kept], moved };
  const index = kept.reduce((last, f, i) => selects(place.after, f.tag) ? i : last, -1) + 1;
  const isLower = (_: Facet, i: number) => selects(place.after, moved[i].tag);
  const inserted = place.inside
    ? [...turned.filter(isLower).reverse(), ...turned.filter((f, i) => !isLower(f, i)).reverse()]
    : turned.reverse();
  return { stack: [...kept.slice(0, index), ...inserted, ...kept.slice(index)], moved };
}

/**
 * 折らずに、選んだ面を直線で2つに分けて別々の名前を付ける。side は a→b に向かって右が 1。
 * 左右のひだが互い違いに重なる形は、面を分けないと重なり順を1列に並べられない。
 */
export function splitStack(stack: Stack, a: Vec, b: Vec, tags: TagSelector, rename: (tag: string, side: -1 | 1) => string): Stack {
  return stack.flatMap(facet => !selects(tags, facet.tag) ? [facet] : ([-1, 1] as const).flatMap(side => {
    const part = facetSide(facet, a, b, side);
    return part ? [{ ...part, tag: rename(facet.tag, side) }] : [];
  }));
}

/** 形は変えずに、選んだ面を after の面のすぐ上へ差し込み直す。 */
export function restack(stack: Stack, tags: TagSelector, after: TagSelector): Stack {
  const [moved, rest] = [stack.filter(f => selects(tags, f.tag)), stack.filter(f => !selects(tags, f.tag))];
  const index = rest.reduce((last, f, i) => selects(after, f.tag) ? i : last, -1) + 1;
  return [...rest.slice(0, index), ...moved, ...rest.slice(index)];
}

export function transformStack(stack: Stack, matrix: Matrix): Stack {
  const moved = stack.map(f => ({ ...f, matrix: compose(matrix, f.matrix) }));
  return determinant(matrix) < 0 ? moved.reverse() : moved;
}

/** 折り筋だけを付ける。 */
export function addCrease(stack: Stack, a: Vec, b: Vec, tags?: TagSelector): Stack {
  return stack.map(facet => {
    if (!selects(tags, facet.tag)) return facet;
    const span = crossing(outline(facet), a, b);
    if (!span) return facet;
    const back = invert(facet.matrix);
    return { ...facet, creases: [...facet.creases, [apply(back, span[0]), apply(back, span[1])]] };
  });
}

/** 直線が凸多角形を横切る区間。 */
export function crossing(points: readonly Vec[], a: Vec, b: Vec): Segment | null {
  const hits: Vec[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const [dp, dq] = [sideOf(p, a, b), sideOf(q, a, b)];
    if (Math.abs(dp) < 1e-5) hits.push(p);
    else if (Math.abs(dq) >= 1e-5 && dp * dq < 0) hits.push(lerp(p, q, dp / (dp - dq)));
  });
  return spanAlong(hits, a, b);
}

/** 直線上の点の集まりのうち、いちばん離れた2点。 */
export function spanAlong(points: readonly Vec[], a: Vec, b: Vec): Segment | null {
  if (points.length < 2) return null;
  const along = (p: Vec) => (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  const sorted = [...points].sort((p, q) => along(p) - along(q));
  const [first, last] = [sorted[0], sorted[sorted.length - 1]];
  return distance(first, last) < 1e-3 ? null : [first, last];
}

/** 2つの線分が同じ直線上で重なる区間。 */
export function overlap([a, b]: Segment, [c, d]: Segment): Segment | null {
  const length = distance(a, b);
  if (length < 1e-4 || distance(c, d) < 1e-4) return null;
  if (Math.abs(sideOf(c, a, b)) > 1e-3 || Math.abs(sideOf(d, a, b)) > 1e-3) return null;
  const along = (p: Vec) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / length;
  const start = Math.max(0, Math.min(along(c), along(d)));
  const end = Math.min(length, Math.max(along(c), along(d)));
  return end - start > 1e-2 ? [lerp(a, b, start / length), lerp(a, b, end / length)] : null;
}

/** 辺のうち、holes と重なる区間を取り除いた残り。 */
export function withoutHoles(p: Vec, q: Vec, holes: readonly Segment[]): Segment[] {
  const length = distance(p, q);
  if (length < 1e-4) return [];
  const at = (v: Vec) => ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / length ** 2;
  const spans = holes.filter(([a, b]) => Math.abs(sideOf(a, p, q)) < 1e-3 && Math.abs(sideOf(b, p, q)) < 1e-3)
    .map(([a, b]) => [at(a), at(b)].sort((m, n) => m - n)).filter(([from, to]) => to > 0 && from < 1).sort((m, n) => m[0] - n[0]);
  const result: Segment[] = [];
  let start = 0;
  for (const [from, to] of [...spans, [1, 1]]) {
    if (from - start > 1e-3) result.push([lerp(p, q, start), lerp(p, q, from)]);
    start = Math.max(start, to);
  }
  return result;
}

/**
 * 線分を、ほかの図形の辺が届く所で区切る。ごく短い区間は省く。
 * 区切りの間では紙の重なり方が変わらないため、真ん中の1点を調べれば、その区間のすべてが分かる。
 */
export function split([p, q]: Segment, shapes: readonly (readonly Vec[])[]): Segment[] {
  const length = distance(p, q);
  const at = (v: Vec) => ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / length ** 2;
  const stops = shapes.flatMap(points => points.flatMap((c, i): number[] => {
    const d = points[(i + 1) % points.length];
    const [sc, sd] = [sideOf(c, p, q), sideOf(d, p, q)];
    if (Math.abs(sc) < 1e-3) return [at(c)];
    return Math.abs(sd) >= 1e-3 && sc * sd < 0 ? [at(lerp(c, d, sc / (sc - sd)))] : [];
  })).filter(t => t > 0 && t < 1).sort((a, b) => a - b);
  return [...stops, 1].flatMap((to, i): Segment[] => {
    const from = i ? stops[i - 1] : 0;
    return (to - from) * length > 0.05 ? [[lerp(p, q, from), lerp(p, q, to)]] : [];
  });
}

/** 線分の真ん中のすぐわきにある、両側の点。 */
export function beside([p, q]: Segment, gap = 0.02): [Vec, Vec] {
  const [x, y] = lerp(p, q, 0.5);
  const length = distance(p, q);
  const [nx, ny] = [-(q[1] - p[1]) / length * gap, (q[0] - p[0]) / length * gap];
  return [[x - nx, y - ny], [x + nx, y + ny]];
}

/**
 * 平らに続く継ぎ目のうち、段差の見えない区間。
 * lower は両側の面のうち下にある方、between は2つの面の間に重なっている紙。
 * 下の面の上に別の紙が載っている所では、継ぎ目がその紙の端に当たるため、線が見える。
 */
export function flush(seam: Segment, lower: readonly Vec[], between: readonly (readonly Vec[])[]): Segment[] {
  if (!between.length) return [seam];
  return split(seam, between).filter(part => {
    const inside = beside(part).find(p => contains(lower, p));
    return !inside || !between.some(shape => contains(shape, inside));
  });
}

/**
 * 展開図から折り上がりを組み立てる。面は下から順に並べ、隣り合う面はすべて折れているものとする。
 * flat に挙げた組だけは、折れずに続いている。root に指定した面は matrix の位置から動かない。
 */
export type PaperFacet = { tag: string; paper: Vec[] };
export function collapse(facets: PaperFacet[], root: string, matrix: Matrix, sheet = 0, flat: [string, string][] = []): Stack {
  const placed = new Map<string, Matrix>([[root, matrix]]);
  const queue = [root];
  while (queue.length) {
    const current = facets.find(f => f.tag === queue[0])!;
    const base = placed.get(queue.shift()!)!;
    for (const other of facets) {
      if (placed.has(other.tag)) continue;
      const shared = sharedEdge(current.paper, other.paper);
      if (!shared) continue;
      const isFlat = flat.some(pair => pair.includes(current.tag) && pair.includes(other.tag));
      placed.set(other.tag, isFlat ? base : compose(base, reflection(shared[0], shared[1])));
      queue.push(other.tag);
    }
  }
  return facets.map(({ tag, paper }) => {
    const m = placed.get(tag);
    if (!m) throw new Error(`面 ${tag} がつながっていません`);
    return { sheet, tag, paper, matrix: m, creases: [] };
  });
}

export function sharedEdge(p: readonly Vec[], q: readonly Vec[]): Segment | null {
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      const shared = overlap([p[i], p[(i + 1) % p.length]], [q[j], q[(j + 1) % q.length]]);
      if (shared) return shared;
    }
  }
  return null;
}

/**
 * 中心から見た輪郭（boundary、角度の順）の外側を切り落とす。
 * 輪郭がへこんでいてもよいように、中心から放射状に分けて切る。
 */
export function trim(stack: Stack, center: Vec, boundary: Vec[]): Stack {
  return stack.flatMap(facet => boundary.slice(1).flatMap((q, i) => {
    const p = boundary[i];
    const middle = lerp(center, lerp(p, q, 0.5), 0.5);
    let part: Facet | null = facet;
    for (const [a, b] of [[center, p], [p, q], [q, center]] as Segment[]) {
      part = part && facetSide(part, a, b, Math.sign(sideOf(middle, a, b)));
    }
    return part ?? [];
  }));
}
