import type { Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, rectangle, square } from '../folding/model';
import type { Mark } from '../folding/model';
import { balloonBaseSteps, FLAP, O, squareBaseSteps } from './bases';
import { raisedWings } from './finish';

const INK = '#26231f';
const dot = (x: number, y: number, radius = 2.4, fill = INK): Mark => ({ type: 'dot', at: [x, y], radius, fill });
const stroke = (...points: Vec[]): Mark => ({ type: 'shape', points, fill: INK });
const eyes = (x: number, y: number, radius?: number) => [dot(-x, y, radius), dot(x, y, radius)];

const triangleDown = (m: Model) => m.step('三角に折る', '白い面を上にして、角が上下左右を向くように置きます。上の角を下の角に重ねて折り、長い辺が上の三角形にします。',
  () => m.bring([0, -H], [0, H]));
const triangleUp = (m: Model) => m.step('三角に折る', '白い面を上にして、角が上下左右を向くように置きます。下の角を上の角に重ねて折り、長い辺が下の三角形にします。',
  () => m.bring([0, H], [0, -H]));

/** 起点 x から外へ向かう、水平から degrees 度の折り線で、左右の角を折り上げる。 */
function raiseCorners(m: Model, x: number, y: number, degrees: number, retag?: string) {
  const [cos, sin] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  for (const side of [-1, 1]) m.fold([side * x, y], [side * (x + 30 * cos), y - 30 * sin], [side * H, y - 1], { retag });
}

export function fox() {
  const m = new Model(newSheet(diamond));
  triangleUp(m);
  m.step('上の角を折り下げる', '上の角を2枚とも手前に折り下げ、頭の上を平らにします。高さの3分の1くらいが目安です。', () => m.fold([-30, -45], [30, -45], [0, -H]));
  m.step('左右を折り上げて耳を作る', '下の辺の中央を起点に、左右の角を斜め上へ折ります。先が頭の上から出て、とがった耳になります。', () => raiseCorners(m, 0, 0, 36));
  m.step('裏返して顔を描く', '裏返すと、あごのとがった顔になります。目と鼻を描けば完成です。', () => { m.flip(); m.note('draw', '顔を描く'); });
  return m.decorate(stroke([-19, -27], [-11, -23]), stroke([19, -27], [11, -23]), dot(0, -4.5, 3.2));
}

export function dogFace() {
  const m = new Model(newSheet(diamond));
  triangleDown(m);
  m.step('垂れ耳を折る', '左右の角を、上の辺の途中から斜め下へ折ります。左右の角度をそろえます。', () => {
    m.fold([-27, 0], [-44, 26.7], [-H, 0]);
    m.fold([27, 0], [44, 26.7], [H, 0]);
  });
  m.step('あごを折る', '下の角を2枚とも後ろへ折り、あごを平らにします。', () => m.fold([-15, 54], [15, 54], [0, H], { place: 'back' }), 'mountain');
  m.step('顔を描く', '目と鼻、口を描いて完成です。', () => m.note('draw', '顔を描く'));
  return m.decorate(...eyes(12, 22), dot(0, 37, 4), stroke([0, 37], [0, 44], [-6, 47]), stroke([0, 44], [6, 47]));
}

export function catFace() {
  const m = new Model(newSheet(diamond));
  triangleUp(m);
  m.step('頭の上を折る', '上の角を2枚とも手前に折り下げ、頭の上を平らにします。', () => m.fold([-30, -40], [30, -40], [0, -H]));
  m.step('左右を折り上げて耳を作る', '下の辺の中央を少し残して、左右の角を上へ折ります。先が頭の上から出て、耳になります。', () => raiseCorners(m, 16, 0, 42));
  m.step('裏返して顔を描く', '裏返して、目・鼻・ひげを描けば完成です。', () => { m.flip(); m.note('draw', '顔を描く'); });
  return m.decorate(...eyes(13, -22), dot(0, -14, 2), stroke([-5, -9], [0, -12], [5, -9]),
    stroke([-33, -18], [-20, -15]), stroke([-32, -9], [-20, -11]), stroke([33, -18], [20, -15]), stroke([32, -9], [20, -11]));
}

export function rabbit() {
  const m = new Model(newSheet(diamond));
  triangleUp(m);
  m.step('下の辺を折り上げる', '長い辺を、三角形の高さの7分の1くらいの幅で折り上げます。両端が三角形の外へはみ出します。', () => m.fold([-H, -10], [H, -10], [0, 0]));
  m.step('左右を折り上げて耳を作る', '下の辺の中央を起点に、左右を斜め上へ折り上げます。はみ出した部分が長い耳になります。', () => raiseCorners(m, 0, -10, 42.5, 'ear'));
  m.step('裏返して額を折る', '裏返して、耳の手前にある三角の先を折り下げます。耳だけが上に残ります。', () => {
    m.flip();
    m.fold([-30, -52], [30, -52], [0, -H], { tags: [''], arrow: false });
    m.arrow([0, -H], [0, 2 * -52 + H]);
  });
  m.step('あごを折って仕上げる', '下の角を後ろへ少し折ります。顔を描けば完成です。', () => {
    m.fold([-20, -18], [20, -18], [0, -10], { place: 'back' });
    m.note('draw', '顔を描く');
  }, 'mountain');
  return m.decorate(...eyes(10, -36), dot(0, -29, 2, '#c8281e'), stroke([-4, -23.5], [0, -26], [4, -23.5]));
}

export function fish() {
  const m = new Model(newSheet(square));
  balloonBaseSteps(m);
  m.step('頭を左に向ける', '三角形の頂点が左を向くように回します。', () => m.rotate(-90));
  m.step('尾びれを作る', '手前の1枚だけ、下の角を右上へ、上の角を右下へ折ります。先が交差して、右側に飛び出すようにします。', () => {
    m.fold(O, [50, 15], [50, 50], { tags: FLAP.frontLeft });
    m.fold(O, [50, -15], [50, -50], { tags: FLAP.frontRight });
  });
  m.step('体の角を折る', '残った上下の角を手前へ折り、体に丸みをつけます。', () => {
    m.fold([31, 31], [50, 22], [50, 50], { tags: FLAP.backLeft });
    m.fold([31, -31], [50, -22], [50, -50], { tags: FLAP.backRight });
  });
  m.step('裏返して目を描く', '裏返して、目とえらを描けば完成です。', () => { m.flip(); m.note('draw', '目を描く'); });
  return m.decorate(dot(-15, -4, 2.4), stroke([-27, -13], [-23, 0], [-27, 13]));
}

export function goldfish() {
  const m = new Model(newSheet(diamond));
  squareBaseSteps(m);
  m.step('頭を左に向ける', '閉じた角が左を向くように回します。', () => m.rotate(-90));
  m.step('体を短くする', '右の角の、いちばん手前と、いちばん奥の1枚だけを、それぞれ内側へ折り込みます。', () => {
    m.fold([41, -30], [41, 30], [H, 0], { tags: ['F'], place: { after: ['B', 'Lb', 'Rb', 'Lf', 'Rf'] } });
    m.fold([41, -30], [41, 30], [H, 0], { tags: ['B'], place: { after: ['B'] }, quiet: true });
    m.note('repeat', '裏側も同じ');
  }, 'mountain');
  const back = ['B', 'Lb', 'Rb'];
  m.step('尾びれを広げる', '残った2組の先を、手前と奥の面の間で、上下の斜め外へ折り出します（中割り折り）。', () => {
    m.fold([14, 0], [60, 14], [H, 0], { tags: ['Lf', 'Lb'], place: { after: back, inside: true }, retag: 'tail' });
    m.fold([14, 0], [60, -14], [H, 0], { tags: ['Rf', 'Rb'], place: { after: back, inside: true }, retag: 'tail' });
  }, 'reverse');
  m.step('背中とおなかを丸くする', '上下の角を、手前の1組は後ろへ、奥の1組は手前へ折り、すき間にしまいます。', () => {
    for (const side of [-1, 1]) {
      const [front, rear] = side > 0 ? [['F', 'Lf'], ['B', 'Lb']] : [['F', 'Rf'], ['B', 'Rb']];
      const [from, to]: Vec[] = [[23, side * 23], [56, side * 14.7]];
      m.fold(from, to, [35, side * 35], { tags: front, place: { after: [...back, 'tail'] } });
      m.fold(from, to, [35, side * 35], { tags: rear, place: { after: back }, quiet: true });
    }
  }, 'mountain');
  m.step('目を描く', '目とえらを描けば完成です。', () => m.note('draw', '目を描く'));
  return m.decorate(dot(13, -3, 2.2), stroke([22, -12], [26, 0], [22, 12]));
}

export function butterfly() {
  const m = new Model(newSheet(square));
  balloonBaseSteps(m);
  m.step('上下を逆にする', '頂点が下、長い辺が上になるように回します。', () => m.rotate(180));
  m.step('下の羽を作る', '手前の1枚だけ、左右の角を斜め下へ折ります。奥の1枚が、大きな上の羽になります。', () => {
    m.fold([9, -50], [44, -29], [50, -50], { tags: FLAP.frontLeft });
    m.fold([-9, -50], [-44, -29], [-50, -50], { tags: FLAP.frontRight });
  });
  m.step('胴を作る', '中心の左右を、上が広く下が細くなるようにつまんで後ろへ段折りします。羽が斜め上を向き、中央に細い胴が残ります。', () => {
    const pivot: Vec = [0, 8];
    const at = (x: number): Vec => [x, -52];
    const isBody = (tag: string) => !tag.endsWith('*');
    for (const side of [1, -1]) {
      m.fold(pivot, at(side * 5), [side * 50, -30], { tags: isBody, place: 'back', retag: tag => `${tag}${side}*`, arrow: false });
      m.fold(pivot, at(side * -4), [side * -50, -30], { tags: tag => tag.endsWith(`${side}*`), place: 'back', quiet: true });
    }
    m.arrow([34, -44], [30, -58], 'behind'); m.arrow([-34, -44], [-30, -58], 'behind');
  }, 'mountain');
  m.step('羽を開いて整える', '胴を軽くつまんで中央に山折りのくせをつけ、羽を少し起こせば完成です。', () => {
    m.mark({ type: 'line', kind: 'mountain', points: [[0, -50], [0, 0]] });
  }, 'mountain');
  const flat = m.stack;
  return m.sketch(t => raisedWings(flat, [0, 8], [5, -52], t));
}

export function jumpingFrog() {
  const m = new Model(newSheet(rectangle(50, 100)));
  const top: Vec = [0, -25];
  m.step('上半分に折り筋をつける', '正方形を半分に切った長方形を、白い面を上にして縦に置きます。上半分の正方形に、2本の対角線と横の中心線の折り筋をつけます。', () => {
    m.crease([-25, -50], [25, 0], undefined, false); m.crease([25, -50], [-25, 0], undefined, false); m.crease([-25, -25], [25, -25], undefined, false);
    for (const side of [-1, 1]) m.rehearse(() => m.fold([side * -25, -50], [side * 25, 0], [side * 25, -50]));
    m.rehearse(() => m.fold([-25, -25], [25, -25], [0, -50]));
    m.arrow([24, -49], [-23, -2], 'crease');
  });
  m.step('三角屋根にたたむ', '折り筋の左右の中央を内側へ押し込みながら、上の辺を紙の中央まで下ろします。', () => {
    m.arrow([-25, -25], [-3, -4], 'push'); m.arrow([25, -25], [3, -4], 'push'); m.arrow([0, -50], [0, -8]);
    m.collapse([
      { tag: 'B', paper: [top, [25, 0], [25, 50], [-25, 50], [-25, 0]] },
      { tag: 'Lb', paper: [top, [-25, 0], [-25, -25]] }, { tag: 'Rb', paper: [top, [25, -25], [25, 0]] },
      { tag: 'Lf', paper: [top, [-25, -25], [-25, -50]] }, { tag: 'Rf', paper: [top, [25, -50], [25, -25]] },
      { tag: 'F', paper: [top, [-25, -50], [25, -50]] },
    ], 'B');
  });
  m.step('前足を作る', '手前の三角形の左右の角を、斜め上へ折り上げます。先が屋根の外へ出るようにします。', () => {
    m.fold([-2, 0], [-22, -10.4], [-25, 0], { tags: ['F', 'Lf'] });
    m.fold([2, 0], [22, -10.4], [25, 0], { tags: ['F', 'Rf'] });
  });
  m.step('胴体を細くする', '前足の下に差し込むように、左右の辺を中心線に合わせて折ります。', () => {
    const under = { after: (tag: string) => ['B', 'Lb', 'Rb', 'doorL'].includes(tag) };
    m.fold([-12.5, 50], [-12.5, -20], [-25, 20], { tags: ['B', 'Lb'], place: under, arrow: false, retag: 'doorL' });
    m.fold([12.5, 50], [12.5, -20], [25, 20], { tags: ['B', 'Rb'], place: under, arrow: false, retag: 'doorR' });
    m.arrow([-25, 30], [-1, 30], 'insert'); m.arrow([25, 30], [1, 30], 'insert');
  });
  const middle: Vec = [0, 25];
  const sides = [{ sign: -1, name: 'L' }, { sign: 1, name: 'R' }];
  const corner = (sign: number): Vec => [sign * 12.5, 37.5];
  m.step('下を船の形にする', '下の辺を折り上げながら、中に隠れている左右の角を外へ引き出します。上が広い船の形になります。', () => {
    m.mark({ type: 'line', kind: 'valley', points: [corner(-1), corner(1)] }, { type: 'line', kind: 'valley', points: [corner(-1), middle, corner(1)] });
    m.arrow([-3, 49], [-25, 27]); m.arrow([3, 49], [25, 27]);
    for (const { sign, name } of sides) {
      m.fold(corner(sign), middle, [sign * 6, 48], { tags: [`door${name}`], quiet: true, retag: `foot${name}` });
      m.fold(corner(sign), [sign * 25, 25], [sign * 25, 37.5], { tags: [`foot${name}`], quiet: true });
    }
    m.fold(corner(-1), corner(1), [0, 50], { tags: ['B'], quiet: true, retag: 'sole' });
  }, 'reverse');
  m.step('とがった角を下へ折る', '左右に飛び出した角を、下の中央に集まるように折り下げます。', () => {
    for (const { sign, name } of sides) m.fold(corner(sign), middle, [sign * 25, 25], { tags: [`foot${name}`, 'sole'], retag: `foot${name}` });
  });
  m.step('後ろ足を作る', '下に向いた2つの角を、左右の斜め外へ折ります。', () => {
    for (const { sign, name } of sides) m.fold([0, 27], [sign * 12, 43], [0, 50], { tags: [`foot${name}`] });
  });
  m.step('バネを作る', '体の下半分を折り上げてから、その半分を手前に折り返します。段になったところがバネです。', () => {
    m.fold([-30, 19], [30, 19], [0, 40], { retag: tag => `${tag}*` });
    m.fold([-30, 10], [30, 10], [0, 2], { tags: tag => tag.endsWith('*'), arrow: false });
    m.mark({ type: 'line', kind: 'mountain', points: [[-12.5, 28], [12.5, 28]] });
  });
  m.step('裏返して遊ぶ', '裏返して目を描きます。おしりの端を指で押し、すべらせるように離すと跳ねます。', () => { m.flip(); m.note('draw', '目を描く'); });
  return m.decorate(...eyes(4.6, -14, 1.5));
}

