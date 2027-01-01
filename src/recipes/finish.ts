import type { Segment, Stack, Vec } from '../folding/engine';
import { H } from '../folding/model';
import type { DrawnFacet, Drawing, Morph } from '../folding/model';
import { lift, limit, project } from '../folding/solid';
import type { Camera, Edge3, Panel, SolidFace, Vec3 } from '../folding/solid';

/*
 * 立体になる作品の完成図。平らに折った計算結果だけでは最後の形にならないため、
 * 折り上がりの寸法から3次元の形を組み立てて、斜め上から見た図に投影する。
 */

const polar = (radius: number, degrees: number, [x, y]: Vec = [0, 0]): Vec =>
  [x + radius * Math.cos(degrees * Math.PI / 180), y + radius * Math.sin(degrees * Math.PI / 180)];
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** 1枚だけの板。表裏とも同じ色にするときは both を付ける。 */
const plate = (points: Vec3[], options: Partial<SolidFace> & { both?: boolean } = {}): Panel => {
  const { both, ...rest } = options;
  return { faces: [{ points, front: true, ...(both ? { back: true } : {}), ...rest }] };
};
/** 面の上に重ねて描く線。 */
const lines = (edges: Edge3[], creases: Edge3[] = []): Panel => ({ order: 1e3, faces: [{ points: [], front: true, edges, creases }] });

/** 曲線の輪郭。通過点と、曲がり具合を決める点を交互に並べる。 */
export function curve(...points: Vec[]): Vec[] {
  const result: Vec[] = [points[0]];
  for (let i = 0; i + 2 < points.length; i += 2) {
    const [p, c, q] = [points[i], points[i + 1], points[i + 2]];
    for (let k = 1; k <= 8; k += 1) {
      const t = k / 8;
      const at = (n: 0 | 1) => (1 - t) ** 2 * p[n] + 2 * t * (1 - t) * c[n] + t ** 2 * q[n];
      result.push([at(0), at(1)]);
    }
  }
  return result;
}

/**
 * 羽を広げて立たせた鶴。stack は、羽を広げる直前の平らな状態。
 * 返す関数の t が 0 なら正面から見た平らな形、1 なら羽を広げた形になる。
 */
export function standingCrane(stack: Stack): Morph {
  const of = (...tags: string[]) => stack.filter(f => tags.includes(f.tag));
  const starting = (name: string) => stack.filter(f => f.tag.startsWith(name));
  const parts = {
    front: of('F', 'Lf', 'Rf', 'Wf'), back: of('B', 'Lb', 'Rb', 'Wb'), peak: of('B', 'Lb', 'Rb', 'F', 'Lf', 'Rf'),
    nearWing: of('Wf'), farWing: of('Wb'), tail: starting('tail'), neck: starting('neck'),
  };
  return t => craneAt(parts, t);
}

function craneAt(parts: Record<'front' | 'back' | 'peak' | 'nearWing' | 'farWing' | 'tail' | 'neck', Stack>, t: number): Drawing {
  const [hinge, bottom, tip, thickness] = [11, 27.4, -29.3, 5 * t];
  const above = (y: number, line = false) => limit([-50, y], [50, y], [0, y - 1], line);
  const below = (y: number) => limit([-50, y], [50, y], [0, y + 1]);
  const upright = ([x, y]: Vec): Vec3 => [x, 0, -y];
  const body = (side: number) => ([x, y]: Vec): Vec3 => [x, side * thickness * (bottom - y) / (bottom - hinge), -y];
  // 羽は、付け根から先へ向かって少しずつ寝かせ、ゆるく反らせる。
  const strips = 9;
  const step = (hinge - tip) / strips;
  const wing = (side: number, part: Stack) => {
    let [out, up] = [thickness, -hinge];
    return Array.from({ length: strips }, (_, i): Panel => {
      const lean = t * (50 + 56 * i / (strips - 1)) * Math.PI / 180;
      const [fromOut, fromUp, top] = [out, up, hinge - i * step];
      out += step * Math.sin(lean); up += step * Math.cos(lean);
      return lift(part, [above(top), below(top - step)],
        ([x, y]) => [x, side * (fromOut + (top - y) * Math.sin(lean)), fromUp + (top - y) * Math.cos(lean)], side * 10 + i * 0.01);
    });
  };
  // 奥の胴は内側しか見えないため、中央の合わせ目を描かない。
  const inner = lift(parts.back, [below(hinge)], body(-1), -5);
  inner.faces.forEach(face => { face.edges = face.edges?.filter(([p, q]) => Math.abs(p[0]) > 0.5 || Math.abs(q[0]) > 0.5); });
  return project([
    ...wing(-1, parts.farWing), inner, lift(parts.peak, [above(hinge, t > 0)], upright, -4),
    lift(parts.tail, [], upright, -3), lift(parts.neck, [], upright, -2),
    lift(parts.front, [below(hinge)], body(1), 5), ...wing(1, parts.nearWing),
  ], { azimuth: -32 * t, elevation: 26 * t, shading: t });
}

/**
 * 翼を広げた紙飛行機。stack は、中心線で半分に折る前の平らな状態（先端が上）。
 * t が 0 なら翼を下げて横から見た形、1 なら翼を広げた形になる。
 */
export function flyingPlane(stack: Stack, keel: number, t = 1): Drawing {
  const [gap, rise] = [2.4 * t, (-90 + 99 * t) * Math.PI / 180];
  const center: [Vec, Vec] = [[0, -60], [0, 60]];
  const panels = [-1, 1].flatMap((side): Panel[] => {
    const root: [Vec, Vec] = [[side * keel, -60], [side * keel, 60]];
    // 翼を下げているあいだは、手前から翼・胴・胴・翼の順に重なる。見る側は x の負の側にある。
    const order = (value: number) => t < 0.35 ? -side * value : undefined;
    return [
      lift(stack, [limit(...center, [side, 0], true), limit(...root, [0, 0], true)], ([x, y]) => [side * gap * Math.abs(x) / keel, y, Math.abs(x)], order(1)),
      lift(stack, [limit(...root, [side * 50, 0], true)], ([x, y]) => [side * (gap + (Math.abs(x) - keel) * Math.cos(rise)), y, keel + (Math.abs(x) - keel) * Math.sin(rise)], order(2)),
    ];
  });
  return project(panels, { azimuth: -90 - 28 * t, elevation: 34 * t, shading: t });
}

const [sin, cos] = [Math.sin, Math.cos].map(f => (degrees: number) => f(degrees * Math.PI / 180));
/** 縦（axis 0）か横（axis 1）の線 at を境に、side の向きにある側。 */
const beyond = (axis: 0 | 1, at: number, side: number, hinge = false) => {
  const point = (along: number, across: number): Vec => axis === 0 ? [across, along] : [along, across];
  return limit(point(-100, at), point(100, at), point(0, at + side), hinge);
};

/** ますを斜め上から見る向き。view が 0 なら真上から見た平らな図になる。 */
export const boxCamera = (view = 1): Camera => ({ azimuth: 33 * view, elevation: 90 - 50 * view, shading: view, exact: true });

/**
 * ますの側面を立てる途中の形。stack は、上下の角を中心へ折り、左右の角を開いた平らな状態。
 * walls は上下の壁の角度。right と left は左右の三角の角度で、90 で壁が立ち、270 で先が箱の底に届く。
 */
export function foldedBox(stack: Stack, walls: number, right: number, left: number, view = 1): Drawing {
  const q = H / 4;
  const raise = (sy: number) => ([x, y]: Vec): Vec3 => { const d = sy * y - q; return [x, sy * (q + d * cos(walls)), d * sin(walls)]; };
  const between = [beyond(0, -q, 1, left > 0), beyond(0, q, -1, right > 0)];
  const middle = (hinge: boolean) => [beyond(1, -q, 1, hinge), beyond(1, q, -1, hinge)];

  const end = (sx: number, angle: number): Panel[] => {
    if (angle <= 0) return [
      lift(stack, [beyond(0, sx * q, sx), ...middle(walls > 0)], ([x, y]) => [x, y, 0]),
      ...[-1, 1].map(sy => lift(stack, [beyond(0, sx * q, sx), beyond(1, sy * q, sy, walls > 0)], raise(sy))),
    ];
    // 壁が立つまで（upright）は板のまま起こし、その後は上のふちで箱の内側へ折り返す。
    const upright = Math.min(angle, 90);
    const [c, s, over] = [cos(upright), sin(upright), Math.max(0, angle - 90)];
    // 角の三角は2枚に折れて内側へ入る。起こす角度が決まると、向きも1つに決まる。
    const lean = c / (1 + s);
    const inward = Math.sqrt(Math.max(0, 1 - lean * lean));
    // 重なった紙が同じ平面に並ばないよう、紙の厚みの分だけ内側へずらす。
    const [inset, rise] = [0.375 * (1 - cos(over)), 0.3 * Math.min(1, over / 45)];
    const flapEnd = Math.min(angle, 180);
    const wall = [beyond(0, sx * q, sx, true), beyond(0, sx * 2 * q, -sx, over > 0), ...middle(true)];
    const e = (x: number) => sx * x - q;
    const flap: Panel[] = [
      lift(stack, wall, ([x, y]) => [sx * (q + e(x) * c), y, e(x) * s]),
      lift(stack, [beyond(0, sx * 2 * q, sx, over > 0), beyond(0, sx * 3 * q, -sx, over > 90), ...middle(true)], ([x, y]) => {
        const f = e(x) - q;
        return [sx * (q + q * c + f * cos(angle) - inset), y, q * s + f * sin(angle) + rise];
      }),
      lift(stack, [beyond(0, sx * 3 * q, sx, over > 90), ...middle(true)], ([x, y]) => {
        const g = e(x) - 2 * q;
        return [sx * (q + q * c + q * cos(angle) + g * cos(flapEnd) - inset), y, q * s + q * sin(angle) + g * sin(flapEnd) + rise];
      }),
    ];
    const gussets = [-1, 1].flatMap((sy): Panel[] => {
      const d = (y: number) => sy * y - q;
      const diagonal = (keep: Vec) => limit([0, 0], [sx * 100, sy * 100], keep, true);
      return [
        lift(stack, [beyond(0, sx * q, sx, true), diagonal([0, sy])], ([x, y]) => [sx * (q + e(x) * lean - 0.25 * s), sy * (q - e(x) * inward), d(y)]),
        lift(stack, [beyond(0, sx * 2 * q, -sx, over > 0), beyond(1, sy * q, sy, true), diagonal([sx, 0])],
          ([x, y]) => [sx * (q + e(x) * c + d(y) * (lean - c) - 0.25 * s), sy * (q - d(y) * inward), e(x) * s + d(y) * (1 - s)]),
        lift(stack, [beyond(0, sx * 2 * q, sx, over > 0), beyond(1, sy * q, sy, true)], ([x, y]) => {
          const f = e(x) - q;
          return [sx * (q + q * c + d(y) * (lean - c) + f * cos(angle) - inset - 0.25 * s * sin(angle)), sy * (q - d(y) * inward),
            q * s + d(y) * (1 - s) + f * sin(angle) + (over ? rise + 0.25 * cos(angle) : 0)];
        }),
      ];
    });
    return [...flap, ...gussets];
  };

  return project([
    lift(stack, [...between, ...middle(walls > 0)], ([x, y]) => [x, y, 0]),
    ...[-1, 1].map(sy => lift(stack, [...between, beyond(1, sy * q, sy, walls > 0)], raise(sy))),
    ...end(1, right), ...end(-1, left),
  ], boxCamera(view));
}

/** 胴を平らに残し、左右の羽を起こしたちょうちょ。t が 0 なら平らな形。 */
export function raisedWings(stack: Stack, root: Vec, edge: Vec, t = 1): Drawing {
  const angle = 30 * t;
  const length = Math.hypot(edge[0] - root[0], edge[1] - root[1]);
  const wing = (side: number): Panel => {
    const [a, b]: Vec[] = [[side * root[0], root[1]], [side * edge[0], edge[1]]];
    // 胴のわきの線を軸にして回す。reach は、軸からの距離。
    const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const [nx, ny] = side * -uy > 0 ? [-uy, ux] : [uy, -ux];
    return lift(stack, [limit(a, b, [side * 50, -20], true)], ([x, y]) => {
      const reach = (x - a[0]) * nx + (y - a[1]) * ny;
      return [x - reach * nx * (1 - cos(angle)), y - reach * ny * (1 - cos(angle)), reach * sin(angle)];
    });
  };
  const body = [-1, 1].map(side => limit([side * root[0], root[1]], [side * edge[0], edge[1]], [0, -40], true));
  const spine: Edge3 = [[0, edge[1] + 2, 0.1], [0, root[1] - 8, 0.1]];
  return project([lift(stack, body, ([x, y]) => [x, y, 0]), wing(-1), wing(1), ...(t > 0 ? [lines([], [spine])] : [])],
    { azimuth: 0, elevation: 90 - 32 * t, shading: t });
}

/** ユニット6個の立方体。向かい合う面が同じ色になり、各面に隣の色のつめが見える。 */
export function unitCube(): Drawing {
  const r = 20;
  const faces: { own: number; tab: number; corners: [Vec3, Vec3, Vec3, Vec3] }[] = [
    { own: 0, tab: 2, corners: [[-r, -r, r], [r, -r, r], [r, r, r], [-r, r, r]] },
    { own: 1, tab: 0, corners: [[-r, r, -r], [-r, r, r], [r, r, r], [r, r, -r]] },
    { own: 2, tab: 1, corners: [[r, -r, r], [r, -r, -r], [r, r, -r], [r, r, r]] },
  ];
  return project(faces.map(({ own, tab, corners }) => ({
    faces: corners.map((p, i): SolidFace => {
      const q = corners[(i + 1) % 4];
      return { points: [mix(corners[0], corners[2], 0.5), p, q], front: true, back: true, sheet: i % 2 ? tab : own };
    }),
  })), { azimuth: 41, elevation: 32 });
}

/** 息を入れてふくらませた風船。立方体の面を、球に近づけて丸める。 */
export function balloon(): Drawing {
  const [r, cells] = [22, 8];
  const round = (p: Vec3): Vec3 => {
    const length = Math.hypot(...p) || 1;
    return mix(p, [p[0] / length * r * 1.34, p[1] / length * r * 1.34, p[2] / length * r * 1.34], 0.46);
  };
  const top = (u: number, v: number): Vec3 => round([u * r, v * r, r]);
  const front = (u: number, v: number): Vec3 => round([u * r, r, -v * r]);
  const side = (u: number, v: number): Vec3 => round([r, -u * r, -v * r]);
  const grid = Array.from({ length: cells }, (_, i) => -1 + 2 * i / cells);
  const size = 2 / cells;
  const shell = [top, front, side].flatMap(at => grid.flatMap(u => grid.map(v =>
    plate([at(u, v), at(u + size, v), at(u + size, v + size), at(u, v + size)], { both: true, edges: [] }))));
  const trace = (at: (u: number, v: number) => Vec3, [u1, v1]: Vec, [u2, v2]: Vec): Edge3[] => Array.from({ length: cells }, (_, i): Edge3 => {
    const point = (t: number) => at(u1 + (u2 - u1) * t, v1 + (v2 - v1) * t);
    return [point(i / cells), point((i + 1) / cells)];
  });
  return project([...shell, lines([
    ...trace(top, [-1, -1], [1, -1]), ...trace(top, [1, -1], [1, 1]), ...trace(top, [1, 1], [-1, 1]), ...trace(top, [-1, 1], [-1, -1]),
    ...trace(front, [-1, -1], [-1, 1]), ...trace(front, [-1, 1], [1, 1]), ...trace(front, [1, 1], [1, -1]),
    ...trace(side, [1, -1], [1, 1]), ...trace(side, [1, 1], [-1, 1]),
    // 正面には、左右から折った角と、差し込んだ先の合わせ目が出る。
    ...trace(front, [-1, -1], [0, 0]), ...trace(front, [1, -1], [0, 0]), ...trace(front, [-1, 1], [0, 0]), ...trace(front, [1, 1], [0, 0]), ...trace(front, [0, -1], [0, 1]),
  ], [...trace(top, [-1, -1], [1, 1]), ...trace(top, [1, -1], [-1, 1]), ...trace(side, [0, -1], [0, 1])])], { azimuth: 34, elevation: 30 });
}

/** 指を入れてつまんだパクパク。4つの先が中央に集まる。 */
export function fortuneTeller(): Drawing {
  const center: Vec3 = [0, 0, -16];
  return project([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([sx, sy]) => {
    const [tip, mx, my, pocket]: Vec3[] = [[sx * 10, sy * 10, 17], [sx * 17, 0, -1], [0, sy * 17, -1], [sx * 22, sy * 22, -8]];
    return [plate([center, mx, tip], { both: true }), plate([center, my, tip], { both: true }), plate([pocket, mx, tip], { both: true }), plate([pocket, my, tip], { both: true })];
  }), { azimuth: 0, elevation: 45 });
}

/** 底を広げて立たせた船。船体の外側に色の面、帆に白い面が出る。 */
export function paperBoat(): Drawing {
  const side = (s: number): Panel[] => {
    const [left, right, rim, footL, footR]: Vec3[] = [[-50, 0, 13], [50, 0, 13], [0, s * 15, 0], [-25, s * 7, -17], [25, s * 7, -17]];
    // 船体は、帽子のふちを折り返した部分が内側に来るため、内も外も色の面になる。
    const at = (order: number, points: Vec3[]): Panel => ({ ...plate(points, { both: true }), order });
    return [at(s * 10, [left, rim, footL]), at(s * 10 + 0.1, [rim, right, footR]), at(s * 10 + 0.2, [rim, footR, footL])];
  };
  const [apex, l, r]: Vec3[] = [[0, 0, 40], [-25, 0, -3], [25, 0, -3]];
  // 帆は帽子の頂点。白い面の両すそに、折り返したふちの色が残る。
  const sail = (s: number): Panel[] => [l, r].map((foot, i) => {
    const front: Vec3 = [0, s * 11, -6];
    const [upper, inner] = [mix(apex, foot, 0.586), mix(foot, front, 0.828)];
    return { order: s + i / 10, faces: [{ points: [apex, front, inner, upper], front: false, back: false }, { points: [upper, inner, foot], front: true, back: true }] };
  });
  return project([...side(-1), ...sail(-1), ...sail(1), ...side(1)], { azimuth: 17, elevation: 21 });
}

/** 花びらの中心線（付け根からの割合 s に対する半径・高さ）と、その位置の幅の半分。 */
type Petal = (s: number) => { radius: number; height: number; width: number };
/** 花びらを1周分並べる。cup は、花びらの両端をどれだけ内側へ丸めるか。 */
function bloom(count: number, start: number, cup: number, petal: Petal): Panel[] {
  const steps = 14;
  return Array.from({ length: count }, (_, k) => {
    const [cos, sin] = [Math.cos((start + k * 360 / count) * Math.PI / 180), Math.sin((start + k * 360 / count) * Math.PI / 180)];
    const at = (s: number, u: number): Vec3 => {
      const { radius, height, width } = petal(s);
      const [out, across] = [radius - cup * width * u * u, u * width];
      return [out * cos - across * sin, out * sin + across * cos, height];
    };
    const columns = [-1, -0.5, 0, 0.5];
    return Array.from({ length: steps }, (_, i) => columns.map((u): Panel => {
      const [s, t] = [i / steps, (i + 1) / steps];
      const edges: Edge3[] = [...(u === -1 ? [[at(s, -1), at(t, -1)] as const] : []), ...(u === 0.5 ? [[at(s, 1), at(t, 1)] as const] : [])];
      return plate([at(s, u), at(t, u), at(t, u + 0.5), at(s, u + 0.5)], { both: true, edges, creases: u === 0 ? [[at(s, 0), at(t, 0)]] : [] });
    })).flat();
  }).flat();
}
const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** 隣の花びらとすき間なく並ぶ幅。筒になっている部分に使う。 */
const closed = (radius: number, cup: number) => radius / (1 + cup);

/** 筒の先から4枚の花びらが反り返る百合。 */
export const openLily = (): Drawing => project(bloom(4, 45, 0.28, s => {
  const flare = Math.max(0, s - 0.5) / 0.5;
  const radius = 1.5 + 12 * Math.min(1, s / 0.5) + 27 * flare ** 1.5;
  return {
    radius, height: -46 + 78 * Math.min(1, s / 0.62) - 5 * smooth((s - 0.62) / 0.38) - 66 * Math.max(0, s - 0.72) ** 1.4,
    width: Math.min(closed(radius, 0.28), 1 + 11.5 * (1 - flare ** 1.9)),
  };
}), { azimuth: 18, elevation: 30 });

/** 花びらが大きく垂れるあやめ。 */
export const openIris = (): Drawing => project(bloom(4, 45, 0.24, s => {
  const flare = Math.max(0, s - 0.42) / 0.58;
  const radius = 1.5 + 10 * Math.min(1, s / 0.42) + 34 * Math.sin(flare * Math.PI / 2 * 0.92);
  return {
    radius, height: -44 + 70 * Math.min(1, s / 0.5) - 32 * flare ** 2.4,
    width: Math.min(closed(radius, 0.24), 10.5 + 3.5 * Math.sin(flare * Math.PI) - 10 * flare ** 3),
  };
}), { azimuth: 18, elevation: 30 });

/** ふくらんだ胴から、4枚の花びらの先が外へめくれるチューリップ。 */
export const openTulip = (): Drawing => project(bloom(4, 45, 0.42, s => {
  const radius = 25 * Math.sin(Math.min(1, s / 0.5) * Math.PI / 2) ** 0.7 - 6 * smooth((s - 0.4) / 0.35) + 9 * Math.max(0, (s - 0.74) / 0.26) ** 1.6;
  return { radius, height: -34 + 74 * s ** 1.35, width: closed(radius, 0.42) * (1 - Math.max(0, (s - 0.52) / 0.48) ** 1.7) };
}), { azimuth: 45, elevation: 17 });

/** 平面のまま、陰だけを付けた面。 */
function face(points: Vec[], shade = 0, colored = true, sheet = 0): DrawnFacet {
  return { sheet, colored, shade, points, creases: [], edges: points.map((p, i): Segment => [p, points[(i + 1) % points.length]]) };
}

export const luckyStar: Drawing = Array.from({ length: 5 }, (_, i) => {
  const [tip, left, right] = [polar(46, -90 + i * 72), polar(24, -126 + i * 72), polar(24, -54 + i * 72)];
  return [face([[0, 0], left, tip], 0.02 + i * 0.03), face([[0, 0], tip, right], 0.14 + i * 0.03)];
}).flat();

/** じゃばらに折った紙を中央で留めたリボン。 */
export const ribbon: Drawing = [
  ...[-1, 1].flatMap(side => Array.from({ length: 8 }, (_, i) => {
    const spread = (k: number): Vec => [side * (46 - Math.abs(k - 4) * 1.5), -34 + k * 8.5];
    const root = (k: number): Vec => [side * 4, -7 + k * 1.75];
    return face([root(i), spread(i), spread(i + 1), root(i + 1)], i % 2 ? 0.2 : 0);
  })),
  face([[-6, -10], [6, -10], [6, 10], [-6, 10]], 0, true, 1),
];

/**
 * 前後に開いて立たせた二そう舟。stack は、舟が上下に並んだ平らな状態。
 * t が 0 なら半分に折って重ねた形、1 なら舟の口を開いて立たせた形になる。
 * 紙は伸びないため、舟の先の位置は、口を開いた角度から決まる。
 */
export function twinHulls(stack: Stack): Morph {
  const named = (side: number, part: string) => stack.filter(f => f.tag.startsWith(`${part}${side > 0 ? 'Low' : 'High'}`));
  const inner = stack.filter(f => f.tag === '' || f.tag.startsWith('door'));
  const hulls = [-1, 1].map(side => ({ side, sole: named(side, 'sole'), foot: named(side, 'foot'), bow: named(side, 'bow') }));
  const mix = (...parts: [number, Vec3][]): Vec3 => [0, 1, 2].map(i => parts.reduce((sum, [weight, p]) => sum + weight * p[i], 0)) as unknown as Vec3;
  return t => {
    const [lean, open] = [25 * t, 50 * t];
    const [a, b] = [cos(open), Math.SQRT2 * sin(open)];
    const swing = Math.atan2(b, a) - Math.acos(Math.min(1, 1 / Math.hypot(a, b)));
    const panels = hulls.flatMap(({ side, sole, foot, bow }) => {
      // up は底から上へ、out は内側の壁から外へ測った長さ。
      const at = (x: number, up: number, out = 0): Vec3 =>
        [x, side * ((25 - up) * sin(lean) + out * cos(lean)), (up - 25) * cos(lean) + out * sin(lean)];
      const ends = [-1, 1].map(end => {
        const [keel, rim, middle] = [at(end * 25, 0), at(end * 25, 25 * cos(open), 25 * sin(open)), at(0, 25)];
        const tip = at(end * 25 * (1 + Math.cos(swing)), 25 * Math.cos(swing), 25 * Math.SQRT2 * Math.sin(swing));
        const part = (facets: Stack) => facets.filter(f => f.tag.endsWith(end < 0 ? 'L' : 'R'));
        return [
          lift(part(foot), [limit([0, 0], [end * 25, side * 25], [end * 50, 0], t > 0)], ([x, y]) => {
            const [low, far] = [Math.abs(y) / 25, (Math.abs(x) - Math.abs(y)) / 50];
            return mix([low, keel], [far, tip], [1 - low - far, middle]);
          }),
          lift(part(bow), [beyond(0, end * 25, end, t > 0)], ([x, y]) => {
            const [low, far] = [Math.abs(y) / 25, Math.abs(x) / 25 - 1];
            return mix([low, keel], [far, tip], [1 - low - far, rim]);
          }),
        ];
      });
      const layers = [
        lift(inner, [beyond(1, 0, side, true)], ([x, y]) => at(x, 25 - Math.abs(y))),
        ...ends.map(([web]) => web), ...ends.map(([, bowSide]) => bowSide),
        lift(sole, [], ([x, y]) => at(x, (25 - Math.abs(y)) * cos(open), (25 - Math.abs(y)) * sin(open))),
      ];
      return side < 0 ? layers.reverse() : layers;
    });
    return project(panels, { azimuth: -28 * t, elevation: 32 * t, shading: t, exact: true });
  };
}

/** 三方。底は1辺25の正方形で、壁の高さは12.5。向かい合うふちから、先のとがった耳が水平に出る。 */
export function offeringBox(): Drawing {
  const [w, h, ear] = [12.5, 12.5, 25];
  const wall = (a: Vec, b: Vec) => plate([[...a, 0], [...b, 0], [...b, h], [...a, h]], { both: true });
  return project([
    plate([[-w, -w, 0], [w, -w, 0], [w, w, 0], [-w, w, 0]], { both: true }),
    wall([-w, -w], [w, -w]), wall([w, -w], [w, w]), wall([w, w], [-w, w]), wall([-w, w], [-w, -w]),
    ...[-1, 1].map(side => plate([[side * w, -w, h], [side * (w + ear / 2), -w, h], [side * (w + ear), 0, h], [side * (w + ear / 2), w, h], [side * w, w, h]], { both: true })),
  ], { azimuth: 30, elevation: 34, exact: true });
}
