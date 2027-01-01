import { clip, clipSegment, EPS, outline, showsColor, sideOf, signedArea } from './engine';
import type { Segment, Stack, Vec } from './engine';
import { realEdges, visibleFacets } from './model';
import type { DrawnFacet, Drawing } from './model';

/** x は右、y は手前、z は上。 */
export type Vec3 = readonly [number, number, number];
export type Edge3 = readonly [Vec3, Vec3];
/** azimuth は上から見て時計回りに作品を回す角度、elevation は見下ろす角度、shading は陰の強さ（0 で無し）。 */
export type Camera = {
  azimuth: number; elevation: number; shading?: number;
  /** 面が入り組んでいて、中心の遠近だけでは前後が決まらないときに付ける。 */
  exact?: boolean;
};

/** 平らな1枚の面。points は、表の側から見て時計回りに並べる。 */
export type SolidFace = {
  points: Vec3[];
  /** 表の側に、紙の色の面が出ているか。裏の側は、指定がなければその逆。 */
  front: boolean; back?: boolean;
  sheet?: number;
  /** 描く線。省略すると、面の周りをすべて描く。 */
  edges?: Edge3[]; creases?: Edge3[];
};
/** 同じ平面に重なる面の集まり。faces は、表の側から見て奥から順に並べる。 */
export type Panel = { faces: SolidFace[]; /** 前後の判定を手で決めたいときの順番。大きいほど手前。 */ order?: number };

const radians = (degrees: number) => degrees * Math.PI / 180;
const LIGHT: Vec3 = [-0.42, 0.36, 0.83];

/** 立体の面を、奥から順に並べた平面の図にする。陰の濃さは、光に対する面の向きで決める。 */
export function project(panels: Panel[], { azimuth, elevation, shading = 1, exact = false }: Camera): Drawing {
  const [ca, sa, ce, se] = [Math.cos(radians(azimuth)), Math.sin(radians(azimuth)), Math.cos(radians(elevation)), Math.sin(radians(elevation))];
  const turn = ([x, y, z]: Vec3): Vec3 => [x * ca - y * sa, x * sa + y * ca, z];
  const screen = projector({ azimuth, elevation });
  const depth = (p: Vec3) => { const [, y, z] = turn(p); return y * ce + z * se; };
  const flat = (edges: readonly Edge3[] = []) => edges.map(([a, b]): Segment => [screen(a), screen(b)]);

  const eye: Vec3 = [sa * ce, ca * ce, se];
  const filled = outlined(panels.filter(panel => panel.faces.length), eye);
  return (exact ? arrange(filled, eye).map((panel, order) => ({ ...panel, order })) : filled).map(panel => {
    const normal = normalOf(panel.faces[0].points.map(turn));
    const towards = normal[1] * ce + normal[2] * se;
    const sign = towards >= 0 ? 1 : -1;
    const lit = Math.max(0, sign * (normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]));
    const shade = 0.38 * shading * (1 - lit) ** 1.25;
    const faces = (sign > 0 ? panel.faces : [...panel.faces].reverse()).map((face): DrawnFacet => {
      const points = face.points.map(screen);
      return {
        sheet: face.sheet ?? 0, colored: sign > 0 ? face.front : face.back ?? !face.front, shade, points,
        edges: face.edges ? flat(face.edges) : points.map((p, i): Segment => [p, points[(i + 1) % points.length]]),
        creases: flat(face.creases),
      };
    });
    const corners = panel.faces.flatMap(f => f.points);
    return { faces: visibleFacets(faces), depth: panel.order ?? corners.reduce((sum, p) => sum + depth(p), 0) / corners.length };
  }).sort((p, q) => p.depth - q.depth).flatMap(p => p.faces);
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const between = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * 曲がった面の輪郭に線を足す。隣り合う面の片方だけが手前を向いていれば、その境目が見た目の輪郭になる。
 */
function outlined(panels: Panel[], eye: Vec3): Panel[] {
  const key = (p: Vec3) => p.map(n => Math.round(n * 50)).join();
  const seen = new Map<string, { edge: Edge3; faces: Set<SolidFace>; signs: Set<boolean> }>();
  for (const panel of panels) {
    const sign = dot(normalOf(panel.faces[0].points), eye) >= 0;
    for (const face of panel.faces) face.points.forEach((p, i) => {
      const q = face.points[(i + 1) % face.points.length];
      const name = [key(p), key(q)].sort().join('/');
      const known = seen.get(name) ?? { edge: [p, q] as const, faces: new Set(), signs: new Set() };
      known.faces.add(face); known.signs.add(sign);
      seen.set(name, known);
    });
  }
  const extra = new Map<SolidFace, Edge3[]>();
  for (const { edge, faces, signs } of seen.values()) {
    if (signs.size === 2) faces.forEach(face => extra.set(face, [...extra.get(face) ?? [], edge]));
  }
  return panels.map(panel => ({ ...panel, faces: panel.faces.map(face => ({ ...face, edges: face.edges && [...face.edges, ...extra.get(face) ?? []] })) }));
}

/** 平面からの高さが正の側だけを残す。 */
function above(panel: Panel, height: (p: Vec3) => number): Panel {
  const cut = (edges?: readonly Edge3[]) => edges?.flatMap(([a, b]): Edge3[] => {
    const [ha, hb] = [height(a), height(b)];
    if (ha <= 0 && hb <= 0) return [];
    if (ha >= 0 && hb >= 0) return [[a, b]];
    const middle = between(a, b, ha / (ha - hb));
    return [ha > 0 ? [a, middle] : [middle, b]];
  });
  return { ...panel, faces: panel.faces.flatMap((face): SolidFace[] => {
    const points = face.points.flatMap((p, i): Vec3[] => {
      const q = face.points[(i + 1) % face.points.length];
      const [hp, hq] = [height(p), height(q)];
      return [...(hp >= 0 ? [p] : []), ...(hp * hq < 0 ? [between(p, q, hp / (hp - hq))] : [])];
    });
    return points.length > 2 ? [{ ...face, points, edges: cut(face.edges), creases: cut(face.creases) }] : [];
  }) };
}

/** 1枚の面が作る平面で残りを手前と奥に分け、それを繰り返して奥から順に並べる（BSP という方法）。 */
function arrange(panels: Panel[], eye: Vec3): Panel[] {
  if (panels.length < 2) return panels;
  const [first, ...others] = panels;
  const normal = normalOf(first.faces[0].points);
  const level = dot(normal, first.faces[0].points[0]);
  const height = (p: Vec3) => dot(normal, p) - level;
  const [same, upper, lower]: Panel[][] = [[first], [], []];
  for (const panel of others) {
    const heights = panel.faces.flatMap(face => face.points.map(height));
    const [low, high] = [Math.min(...heights) < -0.02, Math.max(...heights) > 0.02];
    if (!low && !high) same.push(panel);
    if (high) upper.push(low ? above(panel, height) : panel);
    if (low) lower.push(high ? above(panel, p => -height(p)) : panel);
  }
  const [far, near] = dot(normal, eye) >= 0 ? [lower, upper] : [upper, lower];
  return [...arrange(far, eye), ...same, ...arrange(near, eye)];
}

/** 立体の点が、図のどこに写るか。矢印や折り線を立体の図に重ねるときに使う。 */
export function projector({ azimuth, elevation }: Camera): (p: Vec3) => Vec {
  const [ca, sa, ce, se] = [Math.cos(radians(azimuth)), Math.sin(radians(azimuth)), Math.cos(radians(elevation)), Math.sin(radians(elevation))];
  return ([x, y, z]) => [x * ca - y * sa, (x * sa + y * ca) * se - z * ce];
}

function normalOf(points: readonly Vec3[]): Vec3 {
  let [nx, ny, nz] = [0, 0, 0];
  points.forEach(([x1, y1, z1], i) => {
    const [x2, y2, z2] = points[(i + 1) % points.length];
    nx += (y1 - y2) * (z1 + z2); ny += (z1 - z2) * (x1 + x2); nz += (x1 - x2) * (y1 + y2);
  });
  const length = Math.hypot(nx, ny, nz) || 1;
  return [nx / length, ny / length, nz / length];
}

/** 直線 a→b で区切った、keep のある側。hinge なら、区切りを折り目として線で描く。 */
export type Limit = { a: Vec; b: Vec; keep: Vec; hinge?: boolean };
export const limit = (a: Vec, b: Vec, keep: Vec, hinge = false): Limit => ({ a, b, keep, hinge });

const known = new WeakMap<Stack, Segment[][]>();
/** 折った状態の輪郭。動きの1コマごとに同じ状態を使うため、結果を覚えておく。 */
function edgesOf(stack: Stack): Segment[][] {
  const edges = known.get(stack) ?? realEdges(stack);
  known.set(stack, edges);
  return edges;
}

/** 平らに折った状態の一部を切り出し、立体の中の位置へ移す。place は平面の動きに限る。 */
export function lift(stack: Stack, limits: Limit[], place: (p: Vec) => Vec3, order?: number): Panel {
  const outlines = edgesOf(stack);
  const inside = (value: number) => Math.abs(value) < 1e-4;
  const faces = stack.flatMap((facet, index): SolidFace[] => {
    let points = outline(facet);
    let edges: Segment[] = outlines[index];
    for (const { a, b, keep } of limits) {
      if (!points.length) return [];
      const sign = Math.sign(sideOf(keep, a, b));
      points = clip(points, a, b, sign);
      edges = edges.flatMap(edge => { const part = clipSegment(edge, a, b, sign); return part ? [part] : []; });
    }
    if (!points.length) return [];
    const hinges = limits.filter(l => l.hinge).flatMap(({ a, b }) => points.flatMap((p, i): Segment[] => {
      const q = points[(i + 1) % points.length];
      return inside(sideOf(p, a, b)) && inside(sideOf(q, a, b)) && Math.hypot(p[0] - q[0], p[1] - q[1]) > EPS ? [[p, q]] : [];
    }));
    return [{
      points: (signedArea(points) > 0 ? points : [...points].reverse()).map(place), front: showsColor(facet), sheet: facet.sheet,
      edges: [...edges, ...hinges].map(([p, q]): Edge3 => [place(p), place(q)]),
    }];
  });
  return { faces, order };
}
