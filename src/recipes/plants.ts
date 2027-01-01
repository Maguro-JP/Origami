import { compose, reflection, rotation, transformStack, translation, trim } from '../folding/engine';
import type { PaperFacet, Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, square } from '../folding/model';
import { AXIS, balloonBaseSteps, FLAP, O, squareBaseSteps } from './bases';
import { openIris, openLily, openTulip } from './finish';

const polar = (degrees: number, radius = 50): Vec => [radius * Math.cos(degrees * Math.PI / 180), radius * Math.sin(degrees * Math.PI / 180)];

export function tulip() {
  // 花は、葉（15cm）よりひと回り小さい 11.8cm の紙で折る。
  const s = 11.8 / 15;
  const m = new Model(newSheet(diamond.map(([x, y]): Vec => [x * s, y * s])));
  m.step('花を三角に折る', '花の色の紙を、白い面を上にして、角が上下左右を向くように置きます。下の角を上の角に重ねて折ります。', () => m.bring([0, H * s], [0, -H * s]));
  m.step('花びらを折る', '左右の角を、中央の角の両わきに来るように斜め上へ折ります。先が3つ並べば花は完成です。', () => {
    for (const side of [-1, 1]) m.fold([side * 10 * s, 0], [side * 40 * s, -22.6 * s], [side * H * s, 0]);
  });
  const flower = m.stack;
  m.stack = newSheet(diamond, 1);
  m.step('葉の紙に折り筋をつける', '緑の紙を、白い面を上にして、角が上下左右を向くように置きます。縦の対角線で半分に折って開きます。',
    () => m.crease(() => m.fold([0, -H], [0, H], [-H, 0])));
  m.step('葉の紙を細く折る', '下の左右の辺を、中心の折り筋に合わせて折ります。', () => {
    for (const side of [-1, 1]) m.fold([0, H], [side * 100 * Math.tan(Math.PI / 8), H - 100], [side * 50, 0]);
  });
  m.step('さらに細く折る', '左右の辺を、もう一度中心線に合わせて折ります。細い方が茎になります。', () => {
    for (const side of [-1, 1]) m.fold([0, H], [side * 140 * Math.tan(Math.PI / 16), H - 140], [side * 29, -29]);
  });
  m.step('茎を折り上げる', '下の細い角を、上の角より高く出るように折り上げます。', () => m.fold([-40, -14], [40, -14], [0, H]));
  m.step('葉を半分に折る', '縦の中心線で、後ろへ半分に折ります。', () => m.fold([0, -100], [0, 0], [30, -40], { place: 'back' }));
  m.step('花と茎を組み合わせる', '茎の先を花の後ろに当て、のりかテープで留めれば完成です。', () => {
    m.stack = [...transformStack(m.stack, translation(2, 72)), ...flower];
  });
  return m;
}

/**
 * 百合とあやめに共通の基本形。紙を中心から16等分した面を、0〜15 の番号で扱う。
 * 番号の境目（0 なら 15 番と 0 番の間）が、折った形の縦の中心線に来る。
 */
const wrap = (k: number) => (k + 32) % 16;
const wedge = (k: number) => `w${wrap(k)}`;
/** 持ち上げて折り返した部分（p）も、元の面（w）と一緒に動かす。 */
const wedges = (...ks: number[]) => ks.flatMap(k => [wedge(k), `p${wrap(k)}`]);

/** 4つのひだをすべて開いてつぶす。正面の中心線は境目 0、奥の中心線は境目 8 になる。 */
function squashFlaps(m: Model, paper: Vec[]) {
  const edge = (k: number): Vec => {
    const direction = polar(-135 + k * 22.5, 1);
    const reach = Math.min(...paper.map((p, i) => {
      const q = paper[(i + 1) % paper.length];
      const t = (p[0] * (q[1] - p[1]) - p[1] * (q[0] - p[0])) / (direction[0] * (q[1] - p[1]) - direction[1] * (q[0] - p[0]));
      return Number.isFinite(t) && t > 1e-6 ? t : Infinity;
    }));
    return [direction[0] * reach, direction[1] * reach];
  };
  const facets: PaperFacet[] = [7, 8, 6, 9, 5, 10, 4, 11, 3, 12, 2, 13, 1, 14, 0, 15]
    .map(k => ({ tag: wedge(k), paper: [O, edge(k), edge(k + 1)] }));
  m.collapse(facets, wedge(7), rotation(45), [[wedge(15), wedge(0)], [wedge(7), wedge(8)]]);
}

/** 本のページをめくるように、手前の右のひだを左へ、奥の左のひだを右へ送る。front は正面の中心線の境目。 */
function turnPages(m: Model, front: number, count: number) {
  const pages = Array.from({ length: count }, (_, i) => front + i);
  m.fold(...AXIS, [20, 30], { tags: wedges(...pages), quiet: true });
  m.fold(...AXIS, [-20, 30], { tags: wedges(...pages.map(k => k + 8)), place: 'back', quiet: true });
}

/** 切り口のある面のふちを持ち上げ、左右を閉じて細長くする（花弁折り）。 */
function raiseEdge(m: Model, center: number, place: 'front' | 'back') {
  const y = H / 2;
  const x = y * Math.tan(Math.PI / 8);
  const top: Vec = [0, 2 * y - 50];
  const step = place === 'front' ? 1 : -1;
  const [left, right] = place === 'front' ? [center - 1, center] : [center, center - 1];
  const raised = [`p${wrap(left)}`, `p${wrap(right)}`];
  m.fold([-x, y], [x, y], [0, 50], { tags: [wedge(left), wedge(right)], place, quiet: true, retag: tag => tag.replace('w', 'p') });
  m.fold([0, H], [-x, y], [-20, 50], { tags: [wedge(left - step)], place, quiet: true });
  m.fold([0, H], [x, y], [20, 50], { tags: [wedge(right + step)], place, quiet: true });
  m.fold(top, [-x, y], [-20, 20], { tags: raised, place, quiet: true });
  m.fold(top, [x, y], [20, 20], { tags: raised, place, quiet: true });
}

/** 正面と奥の面で、閉じた角から出る辺を中心線に合わせて細くする。 */
function narrowStem(m: Model, front: number, quiet: boolean) {
  for (const side of [-1, 1]) {
    const target: Vec = [side * 60 * Math.tan(Math.PI / 16), 60];
    const outside: Vec = [side * 20, 40];
    m.fold(O, target, outside, { tags: side > 0 ? wedges(front, front + 1) : wedges(front - 1, front - 2), quiet });
    m.fold(O, target, outside, { tags: side > 0 ? wedges(front + 7, front + 6) : wedges(front + 8, front + 9), place: 'back', quiet: true });
  }
}

/**
 * 4枚の先を外へ折り返す。正面と奥は手前と後ろへ、残りの2枚は左右へ折る。
 * droop は左右の花びらの向き。0 で真上、90 で真横、それより大きいと垂れる。
 */
function curlPetals(m: Model, front: number, droop: number) {
  const tip: Vec = [0, H];
  m.fold([-20, 45], [20, 45], tip, { tags: wedges(front, front - 1) });
  m.fold([-20, 45], [20, 45], tip, { tags: wedges(front + 7, front + 8), place: 'back', quiet: true });
  const half = droop / 2 * Math.PI / 180;
  const target = (side: number): Vec => [side * 40 * Math.sin(half), 42 + 40 * Math.cos(half)];
  m.fold([0, 42], target(1), tip, { tags: wedges(front + 3, front + 4), place: { after: wedges(front + 4, front + 5), inside: true }, arrow: 'fold' });
  m.fold([0, 42], target(-1), tip, { tags: wedges(front - 4, front - 5), place: { after: wedges(front - 5, front - 6), inside: true }, arrow: 'fold' });
}

/** ひだをつぶした後の、百合とあやめに共通の工程。rawEdge は、切り口が見えている面の境目。 */
function finishFlower(m: Model, rawEdge: number, droop: number) {
  const y = H / 2;
  const x = y * Math.tan(Math.PI / 8);
  m.step('下の辺に折り筋をつける', '手前の1枚の左右の下の辺を、中心線に合わせて折って開きます。ひだをめくりながら、4面とも同じように折り筋をつけます。', () => {
    m.crease(() => {
      m.fold([0, H], [-x, y], [-20, 50], { tags: [wedge(rawEdge - 1), wedge(rawEdge - 2)] });
      m.fold([0, H], [x, y], [20, 50], { tags: [wedge(rawEdge), wedge(rawEdge + 1)] });
    });
    m.note('repeat', '4面とも同じ');
  });
  m.step('ふちを持ち上げる', '手前のふちを持ち上げ、折り筋どおりに左右を閉じて細長くします。4面とも同じように折ります。', () => {
    m.arrow([0, 50], [0, 2 * y - 50]); m.note('repeat', '4面とも同じ');
    raiseEdge(m, rawEdge, 'front'); raiseEdge(m, rawEdge + 8, 'back');
    m.repeat(() => { turnPages(m, rawEdge, 4); m.pause(); raiseEdge(m, rawEdge + 4, 'front'); raiseEdge(m, rawEdge + 12, 'back'); });
  });
  const smooth = rawEdge + 6;
  m.step('なめらかな面を出す', '本のページをめくるように、手前の1枚を左へ、裏側の1枚を右へ送ります。小さな三角が隠れ、なめらかな面が出ます。', () => {
    m.arrow([13, 36], [-13, 36]); m.arrow([-13, 40], [13, 40], 'behind');
    turnPages(m, rawEdge + 4, 2);
  });
  m.step('茎を細くする', '上の閉じた角から出る左右の辺を、中心線に合わせて折ります。ひだをめくりながら、4面とも同じように折ります。', () => {
    narrowStem(m, smooth, false);
    m.repeat(() => { turnPages(m, smooth, 4); m.pause(); narrowStem(m, smooth + 4, true); });
    m.note('repeat', '4面とも同じ');
  });
  m.step('花びらを反らせる', '開く側の先を、4枚とも外側へ折り返します。手前は手前へ、奥は向こう側へ、左右は左右へ反らせます。鉛筆などに巻きつけると、丸く仕上がります。', () => curlPetals(m, smooth + 4, droop));
  m.step('上下を逆にして完成', '花びらが上になるように向きを変え、形を整えます。', () => m.rotate(180));
}

function squashStep(m: Model, paper: Vec[], corner: Vec) {
  m.step('ひだを開いてつぶす', '左右に出ているひだを1枚ずつ立て、中に指を入れて開き、上から押しつぶします。4枚とも同じように折ります。', () => {
    m.arrow(corner, [0, Math.hypot(...corner)]); m.note('repeat', '4か所とも同じ');
    squashFlaps(m, paper);
  });
}

export function lily() {
  const m = new Model(newSheet(diamond));
  squareBaseSteps(m);
  squashStep(m, diamond, [-H / 2, H / 2]);
  finishFlower(m, 0, 58);
  return m.sketch(openLily());
}

export function iris() {
  const m = new Model(newSheet(square));
  balloonBaseSteps(m);
  squashStep(m, square, [-50, 50]);
  m.step('ひだをめくる', '本のページをめくるように、手前の1枚を左へ、裏側の1枚を右へ送り、ふちがまっすぐな面を出します。', () => {
    m.arrow([18, 44], [-18, 44]); m.arrow([-18, 48], [18, 48], 'behind');
    turnPages(m, 0, 2);
  });
  finishFlower(m, 2, 112);
  return m.sketch(openIris());
}

export function tulipBloom() {
  const m = new Model(newSheet(square));
  balloonBaseSteps(m);
  m.step('左右の角を頂点へ', '手前の1枚の左右の角を、上の頂点に合わせて折ります。裏側も同じように折ります。', () => {
    m.bring([-50, 50], O, { tags: FLAP.frontLeft }); m.bring([50, 50], O, { tags: FLAP.frontRight });
    m.bring([-50, 50], O, { tags: FLAP.backLeft, place: 'back', quiet: true }); m.bring([50, 50], O, { tags: FLAP.backRight, place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('ひだをめくる', '本のページをめくるように、手前の右のひだを左へ、裏側の左のひだを右へ送ります。なめらかな面が出ます。', () => {
    m.fold(...AXIS, [20, 25], { tags: FLAP.frontRight });
    m.fold(...AXIS, [-20, 25], { tags: FLAP.backLeft, place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('左右を差し込む', '左右の角を中心より少し先まで折り、片方をもう片方のすき間に差し込みます。裏側も同じです。', () => {
    m.bring([-25, 25], [5, 25], { tags: FLAP.frontRight });
    m.bring([25, 25], [-5, 25], { tags: FLAP.backRight });
    m.bring([25, 25], [-5, 25], { tags: FLAP.backLeft, place: 'back', quiet: true });
    m.bring([-25, 25], [5, 25], { tags: FLAP.frontLeft, place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('ふくらませて花びらを開く', '下の角の小さな穴から息を吹き込んでふくらませます。上の先を1枚ずつ、バナナの皮をむくように外へめくれば完成です。', () => {
    m.note('inflate', '下から息を吹き込む');
    m.arrow([0, 72], [0, 53], 'push');
  });
  return m.sketch(openTulip());
}

/** 桜の花びらの輪郭。中央の切れ込みから、隣の花びらとの境目までの半分。 */
function petalOutline(): Vec[] {
  const [center, length, width] = [26, 19.5, 14.2];
  // 丸みの強い両端では、点の間隔を細かくする。
  return [0, 2, 4, 5.5, 7, 9, 11.5, 15, 19, 23, 26.5, 29.5, 32, 34, 35.2, 36].map(angle => {
    const [cos, sin] = [Math.cos(angle * Math.PI / 180), Math.sin(angle * Math.PI / 180)];
    // 中心から angle の向きに伸ばした線と、花びらに見立てた楕円との、遠い側の交点。
    const a = (cos / length) ** 2 + (sin / width) ** 2;
    const b = -2 * center * cos / length ** 2;
    const c = (center / length) ** 2 - 1;
    const radius = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
    const notch = 7.5 * Math.max(0, 1 - angle / 11.5) ** 2;
    return polar(72 - angle, radius - notch);
  });
}

export function sakura() {
  const m = new Model(newSheet(square));
  m.step('半分に折る', '白い面を上にして置き、上の辺を下の辺に重ねて折ります。上の辺の中央が、花の中心になります。', () => m.bring([0, -50], [0, 50]));
  m.step('左側を折る', '上の辺の中央を起点に、左側を右下へ折ります。右に残る角度が、重なった部分のちょうど半分（36度）になる位置が目安です。', () => m.fold(O, polar(108), polar(170)));
  m.step('右側を重ねる', '右側を、先ほど折った辺に沿って重ねます。', () => m.fold(O, polar(36), polar(10)));
  m.step('さらに半分に折る', '左右の辺を合わせて半分に折り、細いくさび形にします。', () => m.fold(O, polar(72), polar(100)));
  const outline = petalOutline();
  m.step('花びらの形に切る', '図の太い線のように、丸く切ります。左の辺のところを少しへこませると、桜らしい切れ込みになります。', () => {
    m.mark({ type: 'line', kind: 'cut', points: outline });
    m.stack = trim(m.stack, O, outline);
  });
  m.step('開いて整える', '破れないようにゆっくり開きます。裏返して色の面を出せば、五枚の花びらの完成です。', () => {
    const open = compose(reflection(O, [0, 1]), rotation(-18));
    m.stack = m.stack.map(f => ({ ...f, matrix: open }));
  });
  return m;
}
