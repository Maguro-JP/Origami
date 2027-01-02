import { reflection } from '../folding/engine';
import type { Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, square } from '../folding/model';
import { birdBaseSteps, O, petalPoints } from './bases';
import { standingCrane } from './finish';
import { doubleBoatBase, houseBase } from './traditional';

const INK = '#26231f';
const WHITE = '#fffdf8';
/** 点 p から、degrees 度の向きへ length だけ進んだ点。角度は右が0度で、時計回りに増える。 */
const toward = ([x, y]: Vec, degrees: number, length: number): Vec =>
  [x + length * Math.cos(degrees * Math.PI / 180), y + length * Math.sin(degrees * Math.PI / 180)];
/** 点 at を通り、from の向きの先を to の向きへ曲げる折り線。 */
const bendLine = (at: Vec, from: number, to: number): [Vec, Vec] => [at, toward(at, (from + to) / 2, 30)];

export function swan() {
  const tip: Vec = [-H, 0];
  const m = new Model(newSheet(diamond, 0, reflection(O, [0, 1])));
  m.step('対角線に折り筋をつける', '色の面を上にして、角が上下左右を向くように置きます。上の角を下の角に重ねて折り、開きます。', () => m.crease(() => m.fold([-H, 0], [H, 0], [0, -H])));
  m.step('2つの辺を中央へ折る', '右の角をはさむ2つの辺を、横の折り筋に合わせて折ります。右がとがった、たこの形になります。', () => {
    for (const side of [-1, 1]) m.fold([H, 0], toward([H, 0], 180 + side * 22.5, 50), [0, -side * H]);
  });
  m.step('裏返す', '全体を左右に裏返します。とがった先が左に来ます。', () => m.flip());
  m.step('もう一度中央へ折る', '左のとがった先をはさむ2つの辺を、もう一度中心の折り筋に合わせて折り、細くします。', () => {
    for (const side of [-1, 1]) m.fold(tip, toward(tip, side * 11.25, 50), toward(tip, side * 20, 60));
  });
  m.step('後ろへ半分に折る', '中心線で、下の半分を後ろへ折ります。折り目が下に来ます。', () => m.fold([-H, 0], [H, 0], [0, 30], { place: 'back', retag: 'far' }));
  m.step('首を折り上げる', 'とがった先を、2枚の間に入れながら上へ折り上げます（中割り折り）。先に折り筋をつけておくと、きれいに入ります。', () => {
    const [a, b] = bendLine([-12, 0], 180, 262);
    m.fold(a, b, tip, { place: { after: ['far'], inside: true }, retag: tag => `neck${tag}` });
  });
  m.step('頭を折る', '首の先を、同じように中へ入れながら左へ折ります。くちばしが前を向いたら完成です。', () => {
    const at = toward([-12, 0], 262, 45);
    const [a, b] = bendLine(at, 262, 165);
    m.fold(a, b, toward(at, 262, 12), { tags: tag => tag.startsWith('neck'), place: { after: ['neckfar'], inside: true } });
  });
  return m;
}

export function whale() {
  const tail: Vec = [H, 0];
  const m = new Model(newSheet(diamond));
  m.step('対角線に折り筋をつける', '白い面を上にして、角が上下左右を向くように置きます。上の角を下の角に重ねて折り、開きます。', () => m.crease(() => m.fold([-H, 0], [H, 0], [0, -H])));
  m.step('2つの辺を中央へ折る', '右の角をはさむ2つの辺を、横の折り筋に合わせて折ります。右がとがった、たこの形になります。', () => {
    for (const side of [-1, 1]) m.fold(tail, toward(tail, 180 + side * 22.5, 50), [0, -side * H]);
  });
  const brow = H - 100;
  m.step('左の角を折る', '左の白い三角を、上下の角を結ぶ線で右へ折ります。ここが頭になります。', () => m.fold([brow, -30], [brow, 30], [-H, 0]));
  m.step('半分に折り上げる', '中心線で、下の半分を手前へ折り上げます。まっすぐな折り目が下に来ます。', () => m.fold([-H, 0], [H, 0], [0, 20], { retag: 'near' }));
  m.step('尾を折り上げる', '右のとがった先を、重なった紙ごと斜め上へ折り上げます。目を描けば完成です。', () => {
    const [a, b] = bendLine([40, 0], 0, -80);
    m.fold(a, b, tail);
    m.note('draw', '目を描く');
  });
  return m.decorate({ type: 'dot', at: [-20, -11], radius: 2.2, fill: WHITE });
}

export function penguin() {
  const top: Vec = [0, -H];
  const m = new Model(newSheet(diamond));
  m.step('縦の中心に折り筋をつける', '白い面を上にして、角が上下左右を向くように置きます。左の角を右の角に重ねて折り、開きます。', () => m.crease(() => m.fold([0, -H], [0, H], [-H, 0])));
  m.step('左右の辺を斜めに折る', '上の角から、左右の角の少し下へ向かう線で、左右の角を内側へ折ります。下側の辺の、左右の角から3分の1の所が目安です。真ん中に白いおなかが残ります。', () => {
    for (const side of [-1, 1]) m.fold(top, [side * H * 2 / 3, H / 3], [side * H, 0]);
  });
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('左右の角を内側へ折る', '左右に張り出した角を、内側へ折ります。体が細くなります。', () => {
    for (const side of [-1, 1]) m.fold([side * H / 3, -H / 3], [side * 33, H - 33], [side * H * 2 / 3, H / 3]);
  });
  m.step('下の角を折り上げる', '下の角を、左右の折り線の下の端を結ぶ線で折り上げます。ここが足元になります。', () => m.fold([-33, H - 33], [33, H - 33], [0, H]));
  m.step('縦半分に折る', '中心線で、左の半分を右の半分に重ねて折ります。白いおなかが外側の左に来ます。', () => m.fold([0, -H], [0, H], [-20, 0], { retag: 'near' }));
  m.step('頭をかぶせるように折る', '上の先を少し開き、外側からかぶせるように左へ折ります（かぶせ折り）。足元を少し開いて立たせ、目を描けば完成です。', () => {
    const [a, b] = bendLine([0, -48], 270, 170);
    m.fold(a, b, top, { tags: ['near'] });
    m.fold(a, b, top, { tags: [''], place: 'back', quiet: true });
    m.note('draw', '目を描く');
  });
  return m.decorate({ type: 'dot', at: [-5, -42], radius: 1.6, fill: WHITE });
}

export function flappingBird() {
  const m = new Model(newSheet(diamond));
  const { tip } = petalPoints;
  const root: Vec = [0, 23.5];
  birdBaseSteps(m);
  const between = { after: ['B', 'Lb', 'Rb', 'Wb'], inside: true };
  m.step('首と尾を折り出す', '下の2本の先を、それぞれ2枚の羽の間に入れながら、左右の斜め上へ折ります（中割り折り）。鶴より寝かせた角度にすると、よく動きます。', () => {
    m.fold(...bendLine(root, 90, 215), tip, { tags: ['Lf', 'Lb'], place: between, retag: tag => `neck-${tag}` });
    m.fold(...bendLine(root, 90, -28), tip, { tags: ['Rf', 'Rb'], place: between, retag: tag => `tail-${tag}` });
  });
  m.step('頭を折る', '左の先を中へ入れながら下へ折り、頭を作ります。', () => {
    const at = toward(root, 215, 34);
    m.fold(...bendLine(at, 215, 145), toward(at, 215, 10), { tags: ['neck-Lf', 'neck-Lb'], place: { after: ['neck-Lb'], inside: true } });
  });
  const folded = m.stack;
  m.step('羽を広げて遊ぶ', '手前と奥の羽を、外へ丸く曲げて完成です。首の付け根を片手で持ち、尾を静かに引いたり戻したりすると、羽が動きます。', () => {
    m.arrow([2, -26], [24, 22]); m.arrow([-2, -26], [-24, 22], 'behind');
  });
  return m.sketch(standingCrane(folded));
}

export function pig() {
  const m = new Model(newSheet(square));
  doubleBoatBase(m);
  m.step('後ろへ半分に折る', '横の中心線で、上の舟を後ろへ折ります。折り目が背中になります。', () => m.fold([-50, 0], [50, 0], [0, -25], { place: 'back', retag: tag => `far${tag}` }));
  // 足を出す折り線。背中の上の点から、舟の先の下のふちへ向かう。
  const back = 11.7;
  const line = (side: number, shift = 0): [Vec, Vec] => [[side * (back - shift), 0], [side * (back - shift + 32), 17.3]];
  m.step('足を折る', '左右の先を、手前の1枚だけ、斜めに折り下げて足にします。裏側も同じように折ります。', () => {
    const isLeg = (tag: string) => /^(far)?(sole|bow|foot)/.test(tag);
    for (const side of [-1, 1]) m.fold(...line(side), [side * 50, 0], { tags: tag => isLeg(tag) && !tag.startsWith('far'), retag: tag => `leg${tag}` });
    for (const side of [-1, 1]) m.fold(...line(side), [side * 50, 0], { tags: tag => isLeg(tag) && tag.startsWith('far'), place: 'back', retag: tag => `leg${tag}`, quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  const corner = (door: string) => ['', `door${door}`, 'far', `fardoor${door}`];
  m.step('顔の角を中へ折る', '背中の左の角を、2枚の間へ押し込みます（中割り折り）。頭から鼻へ、なだらかに下がる形になります。', () => {
    m.fold(...line(-1), [-25, 0], { tags: corner('L'), place: { after: ['far', 'fardoorL'], inside: true } });
  });
  m.step('しっぽを作る', '背中の右の角も中へ押し込みます。押し込んだ折り目のすぐ内側で外へ折り返し、角を背中の上に少し出してしっぽにします。足を少し開いて立たせ、目を描けば完成です。', () => {
    m.fold(...line(1), [25, 0], { tags: corner('R'), place: { after: ['far', 'fardoorR'], inside: true }, retag: tag => `tail${tag}` });
    m.fold(...line(1, 4), [15, 11], { tags: tag => tag.startsWith('tail'), place: { after: ['tailfar', 'tailfardoorR'], inside: true }, quiet: true });
    m.note('draw', '目を描く');
  });
  return m.decorate({ type: 'dot', at: [-23, 11], radius: 1.5, fill: INK });
}

export function wallet() {
  const m = new Model(newSheet(square));
  houseBase(m);
  m.step('左右を後ろへ折る', '左右に張り出した部分を、真ん中の四角のふちに合わせて後ろへ折ります。', () => {
    for (const side of [-1, 1]) m.fold([side * 25, 0], [side * 25, 50], [side * 50, 30], { place: 'back', retag: tag => `side-${tag}` });
  });
  const hem = (title: string, text: string, tags: (tag: string) => boolean, name: string) => m.step(title, text, () => {
    [1, 2, 3].forEach(turn => {
      const y = 50 - turn * 25 / 3;
      m.fold([-25, y], [25, y], [0, y + 2], { tags: tag => tags(tag) || tag === name, retag: name, quiet: turn > 1 });
    });
  });
  hem('白い部分を巻き上げる', '下の白い部分を、手前側の2枚重ねだけ、3分の1の幅で3回折り上げます。奥の紙は残します。白い帯が、色の部分に重なります。', tag => tag.startsWith('top'), 'hem');
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  hem('裏側も巻き上げる', '残った下の部分も、同じ幅で3回折り上げます。表と裏の白い帯の高さがそろいます。', tag => tag !== 'hem' && !tag.startsWith('top') && !tag.startsWith('roof'), 'hemBehind');
  m.step('口を上に向ける', '上下を逆にして、2本の白い帯の間を開けば完成です。中に、小さく切った紙のお金を入れられます。', () => m.rotate(180));
  return m;
}
