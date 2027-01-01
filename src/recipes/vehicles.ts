import { reflection } from '../folding/engine';
import type { Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, rectangle, square } from '../folding/model';
import type { Mark } from '../folding/model';
import { AXIS, O, reopen, squareBaseSteps } from './bases';
import { flyingPlane, paperBoat } from './finish';

export function boat() {
  const [halfWidth, halfHeight] = [35.36, 50];
  const brim = halfWidth;
  // 折り上がりの外側に出るのは、最初に下へ向けた面（船の胴だけは反対の面）になる。
  const m = new Model(newSheet(rectangle(2 * halfWidth, 2 * halfHeight), 0, reflection(O, [0, 1])));
  m.step('半分に折る', '長方形の紙を、色の面を上にして縦に置きます。上の辺を下の辺に重ねて半分に折ります。折った辺が上に来ます。', () => {
    m.bring([0, -halfHeight], [0, halfHeight], { retag: 'f' });
  });
  m.step('縦の中心線に折り筋をつける', '左右の辺を重ねて半分に折り、開きます。', () => m.crease(() => m.fold(...AXIS, [-brim, 20])));
  m.step('角を中央へ折る', '上の左右の角を、中心線に合わせて三角に折ります。下に帯が残ります。', () => {
    for (const side of [-1, 1]) m.fold(O, [side * brim, brim], [side * brim, 0], { retag: 'f' });
  });
  m.step('帯を折り上げる', '下に残った帯の手前の1枚を折り上げます。裏側の1枚も、裏へ折り上げます。帽子の形になります。', () => {
    m.fold([-brim, brim], [brim, brim], [0, halfHeight], { tags: ['f'], retag: 'fBrim' });
    m.fold([-brim, brim], [brim, brim], [0, halfHeight], { tags: [''], place: 'back', retag: 'bBrim', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('開いて四角につぶす', '下から指を入れて大きく開き、左右の端を合わせるように平らにつぶします。帯の角は、片方をもう片方の下に差し込みます。', () => {
    m.arrow([-32, 32], [-3, 44]); m.arrow([32, 32], [3, 44]);
    reopen(m, ['f', 'fBrim'], ['fBrim'], ['bBrim']);
  });
  m.step('下の角を折り上げる', '手前の1枚の下の角を、上の角に合わせて折り上げます。裏側の1枚も、裏へ折り上げます。', () => {
    m.fold([-25, 25], [25, 25], [0, 50], { tags: ['f'] });
    m.fold([-25, 25], [25, 25], [0, 50], { tags: ['b'], place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('もう一度開いてつぶす', '下からもう一度大きく開き、左右の端を合わせるように平らにつぶします。', () => {
    m.arrow([-22, 23], [-3, 32]); m.arrow([22, 23], [3, 32]);
    reopen(m, ['f']);
  });
  m.step('左右に引いて船にする', '上の角にある左右2枚の先をつまみ、ゆっくり外へ引き下ろします。底を広げると、立つ船になります。', () => {
    m.arrow([-2, 3], [-34, 14]); m.arrow([2, 3], [34, 14]);
  });
  return m.sketch(paperBoat());
}

export function paperAirplane() {
  const [w, h] = [35.36, 50];
  const nose: Vec = [0, -h];
  const m = new Model(newSheet(rectangle(2 * w, 2 * h)));
  m.step('縦半分に折り筋をつける', '長方形の紙を、白い面を上にして縦に置きます（両面とも白い紙なら、どちらが上でもかまいません）。長い辺どうしを合わせて折り、開きます。', () => m.crease(() => m.fold([0, -h], [0, h], [-w, 0])));
  m.step('先端を折る', '上の左右の角を、中心線に合わせて三角に折ります。', () => {
    for (const side of [-1, 1]) m.fold(nose, [side * w, w - h], [side * w, -h]);
  });
  m.step('先端を細くする', 'できた斜めの辺を、もう一度中心線に合わせて折ります。', () => {
    for (const side of [-1, 1]) m.fold(nose, [side * w, w / Math.tan(Math.PI / 8) - h], [side * w, 0]);
  });
  const open = m.stack;
  const keel = 11;
  m.step('半分に折って向きを変える', '中心線で、折った面を内側にして半分に折ります。先端が左、折り目が下に来るように回します。', () => {
    m.fold([0, -h], [0, h], [-w, 0], { retag: 'near' });
    m.rotate(-90);
  });
  m.step('翼を折る', '胴を指の幅2本分ほど残して、手前の翼を折り下げます。裏側の翼も、同じ位置で裏へ折り下げます。', () => {
    m.fold([-h, -keel], [h, -keel], [0, -30], { tags: ['near'] });
    m.fold([-h, -keel], [h, -keel], [0, -30], { tags: [''], place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('翼を広げる', '左右の翼が水平になるように起こせば完成です。胴を持って、軽く前へ押し出すように飛ばします。', () => {
    m.arrow([22, 8], [30, -28]);
  });
  return m.sketch(t => flyingPlane(open, keel, t));
}

export function sailboat() {
  const m = new Model(newSheet(diamond));
  const deck = -H / 2;
  squareBaseSteps(m);
  m.step('上下を逆にする', '開く側が上に来るように、上下を逆にします。', () => m.rotate(180));
  m.step('船体を作る', '上の角の手前の1枚を、左右の角を結ぶ線で内側へ折り込みます。裏側の1枚も同じように折り込むと、2枚の白い帆が現れます。', () => {
    m.fold([-10, deck], [10, deck], [0, -H], { tags: ['F'], place: { after: ['B', 'Lb', 'Rb', 'Lf', 'Rf'] }, retag: 'hullInside' });
    m.fold([-10, deck], [10, deck], [0, -H], { tags: ['B'], place: { after: ['B'] }, quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  // 船体のふちちょうどで折り下げると、段の部分が船体の中にぴったり隠れる。
  const reef = -28;
  m.step('左の帆を低くする', '左の帆だけを、船体のふちにある青い線で手前へ折り下げ、その上の赤い線で上へ折り返します。段になった部分を船体の中に入れると、低い帆になります。', () => {
    m.fold([-40, deck], [0, deck], [-1, -H], { tags: ['Rf', 'Rb'], place: { after: ['Rf', 'Lf'] }, retag: 'reef', arrow: 'fold' });
    m.pause();
    m.fold([-40, reef], [0, reef], [-1, 0], { tags: ['reef'], place: { after: ['reef'] }, arrow: false });
  });
  m.step('底を折って立たせる', '船体の下の角を後ろへ折ります。折った部分を少し起こすと、台になって立ちます。', () => m.fold([-20, -10], [20, -10], O, { place: 'back' }));
  return m;
}

export function simpleHouse() {
  const m = new Model(newSheet(square));
  m.step('半分に折る', '白い面を上にして置き、上の辺を下の辺に重ねて半分に折ります。折った辺が上に来ます。', () => m.bring([0, -50], [0, 50], { retag: 'top' }));
  m.step('縦の中心に折り筋をつける', '左右の辺を重ねて半分に折り、開きます。', () => m.crease(() => m.fold([0, 0], [0, 50], [-50, 25])));
  m.step('左右を中央へ折る', '左右の辺を、中心の折り筋に合わせて折ります。', () => {
    for (const side of [-1, 1]) m.fold([side * 25, 0], [side * 25, 50], [side * 50, 25], { retag: tag => `${tag || 'base'}${side}` });
  });
  m.step('角を開いて屋根を作る', '折った部分のいちばん手前の1枚を外へ開き、上の角を三角につぶします。左右とも同じように折ると、屋根が2つできます。', () => {
    for (const side of [-1, 1]) {
      const ridge: Vec = [side * 25, 0];
      m.fold(ridge, [side * 25, 50], [0, 25], { tags: [`base${side}`], quiet: true });
      m.fold(ridge, [side * 50, 25], [side * 50, 0], { tags: [`base${side}`], quiet: true });
      m.fold(ridge, [0, 25], O, { tags: [`top${side}`], quiet: true });
      m.arrow([side * 1.5, 40], [side * 46, 40]);
    }
  });
  m.step('窓とドアを描く', '白い壁に窓とドアを描けば完成です。', () => m.note('draw', '窓とドアを描く'));
  const box = (x: number, y: number, w: number, h: number, fill: string): Mark => ({ type: 'shape', closed: true, fill, points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
  const line = (...points: Vec[]): Mark => ({ type: 'shape', points, fill: '#30352b' });
  return m.decorate(...[-26, 26].flatMap(x => [box(x - 7, 30, 14, 11, '#cfe3ee'), line([x, 30], [x, 41]), line([x - 7, 35.5], [x + 7, 35.5])]),
    box(-6, 33, 12, 17, '#8a5a36'), { type: 'dot', at: [3.4, 42], radius: 0.9, fill: '#fffefa' });
}
