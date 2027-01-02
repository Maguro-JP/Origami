import { compose, facetSide, reflection, rotation } from '../folding/engine';
import type { Facet, TagSelector, Vec } from '../folding/engine';
import { H } from '../folding/model';
import type { Model } from '../folding/model';

export const O: Vec = [0, 0];
/** 作品の縦の中心線。 */
export const AXIS: [Vec, Vec] = [[0, 0], [0, 50]];
/** 1辺の中点までの距離を、ひし形に置いた紙の座標で表したもの。 */
const M = 50 / Math.SQRT2;

/** 正方基本形。ひし形に置いた紙から折る。閉じた角が上、開く側が下。 */
function squareBase(m: Model) {
  m.collapse([
    { tag: 'B', paper: [O, [M, M], [0, H], [-M, M]] },
    { tag: 'Lb', paper: [O, [-M, M], [-H, 0]] },
    { tag: 'Rb', paper: [O, [H, 0], [M, M]] },
    { tag: 'Lf', paper: [O, [-H, 0], [-M, -M]] },
    { tag: 'Rf', paper: [O, [M, -M], [H, 0]] },
    { tag: 'F', paper: [O, [-M, -M], [0, -H], [M, -M]] },
  ], 'B');
}

/** 折り筋から正方基本形までの共通の工程。横の対角線だけは後ろへ折っておくと、たたむときに折り筋の向きが合う。 */
export function squareBaseSteps(m: Model) {
  m.step('対角線に折り筋をつける', '白い面を上にして、角が上下左右を向くように置きます。縦の対角線は手前へ、横の対角線は後ろへ、それぞれ半分に折って開きます。', () => {
    m.crease(() => m.fold([0, -H], [0, H], [-H, 0]));
    m.crease(() => m.fold([-H, 0], [H, 0], [0, -H], { place: 'back' }));
  });
  m.step('辺を合わせて折り筋をつける', '向かい合う辺どうしを重ねて手前へ折り、開きます。もう一方の向きも同じように折ると、中心で交わる斜めの折り筋が2本増えます。', () => {
    m.crease(() => m.fold([-M, -M], [M, M], [M, -M]));
    m.crease(() => m.fold([M, -M], [-M, M], [-M, -M]));
  });
  m.step('四角くたたむ（正方基本形）', '左右の角と上の角を、下の角に集めるようにたたみます。折り筋どおりにたたむと、小さな四角形になります。開く側が下です。', () => {
    m.arrow([-H, 0], [-6, H - 14]); m.arrow([H, 0], [6, H - 14]); m.arrow([0, -H], [0, 20]);
    squareBase(m);
  });
}

/** 風船基本形（二重の三角形）。頂点が上、長い辺が下。 */
function balloonBase(m: Model) {
  m.collapse([
    { tag: 'Bl', paper: [O, [0, 50], [-50, 50]] },
    { tag: 'Br', paper: [O, [50, 50], [0, 50]] },
    { tag: 'Lb', paper: [O, [-50, 50], [-50, 0]] },
    { tag: 'Rb', paper: [O, [50, 0], [50, 50]] },
    { tag: 'Lf', paper: [O, [-50, 0], [-50, -50]] },
    { tag: 'Rf', paper: [O, [50, -50], [50, 0]] },
    { tag: 'Fl', paper: [O, [-50, -50], [0, -50]] },
    { tag: 'Fr', paper: [O, [0, -50], [50, -50]] },
  ], 'Bl', undefined, [['Bl', 'Br'], ['Fl', 'Fr']]);
}

/** 風船基本形の、手前左・手前右・奥左・奥右のひだ。 */
export const FLAP = { frontLeft: ['Fl', 'Lf'], frontRight: ['Fr', 'Rf'], backLeft: ['Bl', 'Lb'], backRight: ['Br', 'Rb'] };

/** 折り筋から風船基本形までの共通の工程。横の中心線だけは後ろへ折っておくと、たたむときに折り筋の向きが合う。 */
export function balloonBaseSteps(m: Model) {
  m.step('折り筋をつける', '白い面を上にして置きます。2本の対角線は手前へ、横の中心線は後ろへ、それぞれ折って開きます。', () => {
    m.crease(() => m.fold([-50, -50], [50, 50], [50, -50]));
    m.crease(() => m.fold([50, -50], [-50, 50], [-50, -50]));
    m.crease(() => m.fold([-50, 0], [50, 0], [0, -50], { place: 'back' }));
  });
  m.step('三角形にたたむ（風船基本形）', '左右の中央を内側へ押し込みながら、上の辺を下の辺に重ねます。二重の三角形になります。', () => {
    m.arrow([-50, 0], [-5, 42], 'push'); m.arrow([50, 0], [5, 42], 'push'); m.arrow([0, -50], [0, 24]);
    balloonBase(m);
  });
}

const t = Math.tan(Math.PI / 8);
const widest = H * t / (1 + t);
/** 花弁折りの基準点。a と b は、折った後にいちばん幅が広くなる左右の点。 */
export const petalPoints: { tip: Vec; a: Vec; b: Vec; raised: Vec } = {
  tip: [0, H], a: [-widest, widest], b: [widest, widest], raised: [0, 2 * widest - H],
};

/** 正方基本形の手前（または奥）の1枚を、細長く持ち上げて開く（花弁折り）。 */
export function petalFold(m: Model, back = false) {
  const [face, left, right, wing] = back ? ['B', 'Lb', 'Rb', 'Wb'] : ['F', 'Lf', 'Rf', 'Wf'];
  const place = back ? 'back' as const : 'front' as const;
  const { tip, a, b, raised } = petalPoints;
  // 1枚を持ち上げてから左右を内側へ閉じる。側面の三角は、持ち上げた面の手前に重なる。
  m.fold(a, b, tip, { tags: [face], place, quiet: true, retag: wing });
  m.fold(tip, a, [-H, H / 2], { tags: [left], place, quiet: true });
  m.fold(tip, b, [H, H / 2], { tags: [right], place, quiet: true });
  m.fold(raised, a, [-H, -H / 2], { tags: [wing], place, quiet: true });
  m.fold(raised, b, [H, -H / 2], { tags: [wing], place, quiet: true });
}

/** 折り筋から鶴の基本形までの共通の工程。 */
export function birdBaseSteps(m: Model) {
  const { tip, a, b, raised } = petalPoints;
  squareBaseSteps(m);
  m.step('左右と上に折り筋をつける', '手前の1枚の左右の下の辺を、中心線に合わせて折って開きます。裏側も同じように折って開きます。続けて、上の三角を折り下げて開きます。', () => {
    m.crease(() => {
      m.fold(tip, a, [-M, M], { tags: ['F', 'Lf'] }); m.fold(tip, b, [M, M], { tags: ['F', 'Rf'] });
      m.fold(tip, a, [-M, M], { tags: ['B', 'Lb'], place: 'back', quiet: true }); m.fold(tip, b, [M, M], { tags: ['B', 'Rb'], place: 'back', quiet: true });
    });
    m.crease(() => m.fold(a, b, [0, 0]));
    m.note('repeat', '左右は裏側も同じ');
  });
  m.step('手前を細長く持ち上げる', '下の角の手前の1枚を持ち上げ、上の折り筋で折り返します。左右の辺が中心に寄ってきて、細長いひし形になります。', () => {
    m.arrow(tip, raised);
    petalFold(m);
  });
  m.step('裏側も持ち上げる', '裏側も同じように、下の角の1枚を持ち上げてたたみます。これが「鶴の基本形」です。', () => {
    m.arrow(tip, raised, 'behind');
    m.note('repeat', '裏側も同じ');
    petalFold(m, true);
  });
}

/**
 * 口を開き、左右の端どうしを合わせるように平らにつぶす。兜や船で使う。
 * 頂点が原点にあり、左右の辺が45度で下がっている形を前提にする。
 * 折った後は、左半分だった面が手前（名前 f）、右半分だった面が奥（名前 b）になる。
 */
export function reopen(m: Model, front: TagSelector, frontBrim: string[] = [], backBrim: string[] = []) {
  const isFront = (f: Facet) => typeof front === 'function' ? front(f.tag) : front.includes(f.tag);
  const flipX = reflection(O, [0, 1]);
  const [leftEdge, rightEdge]: Vec[] = [[-1, 1], [1, 1]];
  const pick = (side: -1 | 1, wantFront: boolean, brim: boolean | null) => m.stack.flatMap(facet => {
    const inBrim = frontBrim.includes(facet.tag) || backBrim.includes(facet.tag);
    if (isFront(facet) !== wantFront || (brim !== null && brim !== inBrim)) return [];
    const half = facetSide(facet, O, [0, 1], -side);
    if (!half) return [];
    const turn = side < 0 ? rotation(-45) : compose(flipX, rotation(45));
    const matrix = wantFront ? turn : compose(turn, reflection(O, side < 0 ? leftEdge : rightEdge));
    return [{ ...half, matrix: compose(matrix, half.matrix), tag: side < 0 ? 'f' : 'b' }];
  });
  m.stack = [
    ...pick(1, true, true).reverse(), ...pick(1, false, true), ...pick(1, true, false).reverse(), ...pick(1, false, false),
    ...pick(-1, true, false), ...pick(-1, false, false).reverse(), ...pick(-1, false, true).reverse(), ...pick(-1, true, true),
  ];
}
