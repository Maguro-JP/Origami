import { lerp } from '../folding/engine';
import type { PaperFacet, TagSelector, Vec } from '../folding/engine';
import { diamond, FLIP, H, Model, newSheet, square } from '../folding/model';
import type { Mark } from '../folding/model';
import { limit, lift, project, projector } from '../folding/solid';
import type { Camera } from '../folding/solid';
import { AXIS, O } from './bases';
import { offeringBox, twinHulls } from './finish';

const INK = '#26231f';
const startsWith = (...names: string[]) => (tag: string) => names.some(name => tag.startsWith(name));

/**
 * 四角い袋の口を広げて、長方形につぶす。root は動かない角、tip はその向かいの角、corners は両わきの角。
 * 口は root と tip を結ぶ線にあり、lids は口の両側の紙、floor はその奥の紙。
 */
function squashPocket(m: Model, { root, tip, corners, lids, floor, back = false }: {
  root: Vec; tip: Vec; corners: [Vec, Vec]; lids: [TagSelector, TagSelector]; floor: TagSelector; back?: boolean;
}) {
  const place = back ? 'back' as const : 'front' as const;
  const middle = lerp(root, tip, 0.5);
  corners.forEach((corner, i) => {
    // 口の片側を外へ開き、はみ出した分を内側へ折り返すと、外側の角が直角になる。
    const outer: Vec = [root[0] + corner[0] - middle[0], root[1] + corner[1] - middle[1]];
    const spread: Vec = [2 * outer[0] - root[0], 2 * outer[1] - root[1]];
    m.fold(root, corner, tip, { tags: lids[i], place, quiet: true });
    m.fold(corner, outer, spread, { tags: lids[i], place, quiet: true });
  });
  m.fold(corners[0], corners[1], tip, { tags: floor, place, quiet: true });
}

/** やっこさんと袴に共通の、座布団折りを3回重ねる工程。できた4つの袋は、上・右・下・左の順に 0〜3 と数える。 */
function tripleBlintz(m: Model) {
  m.step('縦横に折り筋をつける', '白い面を上にして置きます。縦半分、横半分に、それぞれ折って開きます。交わった所が中心です。', () => {
    m.crease(() => m.fold([0, -50], [0, 50], [-50, 0])); m.crease(() => m.fold([-50, 0], [50, 0], [0, -50]));
  });
  m.step('四隅を中心へ折る', '4つの角を、すべて中心に合わせて折ります。この折り方を「座布団折り」と呼びます。', () => {
    ([[-50, -50], [50, -50], [50, 50], [-50, 50]] as Vec[]).forEach((corner, i) => m.bring(corner, O, { retag: `lid${i}` }));
  });
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('2回目の座布団折り', '4つの角を、もう一度中心に合わせて折ります。', () => {
    ([[0, -50], [50, 0], [0, 50], [-50, 0]] as Vec[]).forEach((corner, i) => m.bring(corner, O, { retag: tag => `pocket${i}${tag}` }));
  });
  m.step('もう一度裏返す', '全体を裏返します。', () => m.flip());
  m.step('3回目の座布団折り', '4つの角を、もう一度中心に合わせて折ります。紙が厚くなるので、1つずつ強く折ります。', () => {
    ([[-25, -25], [25, -25], [25, 25], [-25, 25]] as Vec[]).forEach(corner => m.bring(corner, O, { retag: tag => `corner${tag}` }));
  });
  m.step('裏返すと袋が4つ', '裏返すと、真ん中に切れ目のある四角い袋が4つ並びます。', () => m.flip());
}

/** 座布団折りでできた袋を、外へ向けて長方形につぶす。 */
function openPocket(m: Model, index: number) {
  const [x, y] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as Vec[])[index];
  const at = (out: number, across: number): Vec => [x * out - y * across, y * out + x * across];
  // 2回目の座布団折りの後に2回裏返しているので、番号の向きは折ったときと変わらない。
  const pocket = `pocket${index}`;
  const lids = [...new Set(m.stack.filter(f => f.tag.startsWith(`${pocket}lid`)).map(f => f.tag))];
  const sideOfLid = (tag: string) => m.stack.filter(f => f.tag === tag).flatMap(f => f.paper.map(([px, py]) =>
    (f.matrix[0] * px + f.matrix[2] * py + f.matrix[4]) * -y + (f.matrix[1] * px + f.matrix[3] * py + f.matrix[5]) * x)).reduce((sum, v) => sum + v, 0);
  const [first, second] = lids.sort((p, q) => sideOfLid(p) - sideOfLid(q));
  squashPocket(m, { root: at(25, 0), tip: O, corners: [at(12.5, -12.5), at(12.5, 12.5)], lids: [[first], [second]], floor: [pocket] });
  for (const side of [-1, 1]) m.arrow(at(11, side * 1.5), at(20, side * 11));
}

export function yakko() {
  const m = new Model(newSheet(square));
  tripleBlintz(m);
  m.step('左右の袋を開く', '左の袋の切れ目に指を入れて広げ、外へ向けて長方形につぶします。右の袋も同じように開くと、両そでになります。', () => { openPocket(m, 3); openPocket(m, 1); });
  m.step('下の袋を開く', '下の袋も同じように開いてつぶします。残した上の四角が頭です。', () => openPocket(m, 2));
  return m;
}

export function hakama() {
  const m = new Model(newSheet(square));
  tripleBlintz(m);
  m.step('上下の袋を開く', '上の袋の切れ目に指を入れて広げ、外へ向けて長方形につぶします。下の袋も同じように開きます。', () => { openPocket(m, 0); openPocket(m, 2); });
  m.step('左右の袋も開く', '左右の袋も、同じように開いてつぶします。十字の形になります。', () => { openPocket(m, 3); openPocket(m, 1); });
  m.step('斜め半分に折る', '左上の半分を、左下から右上へ向かう斜めの線で後ろへ折ります。', () => {
    m.fold([-25, 25], [25, -25], [-25, -25], { place: 'back', arrow: false });
    m.arrow([-8, -20], [20, 8], 'behind');
  });
  m.step('腰を上に向ける', 'まっすぐな辺が上に来るように回すと、2本の足が並んだ袴になります。やっこさんの下に腰を重ね、のりで留めると、組み合わせて飾れます。', () => m.rotate(45));
  return m;
}

/** 二そう舟の基本形。上下に舟が1つずつ並んだ六角形で、舟の胴の手前の面は sole、左右の先は、手前の面を bow、奥の面を foot と名付ける。 */
export function doubleBoatBase(m: Model) {
  m.step('縦横に折り筋をつける', '白い面を上にして置きます。縦半分、横半分に、それぞれ折って開きます。', () => {
    m.crease(() => m.fold([0, -50], [0, 50], [-50, 0])); m.crease(() => m.fold([-50, 0], [50, 0], [0, -50]));
  });
  m.step('左右を中央へ折る', '左右の辺を、縦の折り筋に合わせて折ります。', () => {
    for (const [side, name] of [[-1, 'L'], [1, 'R']] as const) m.fold([side * 25, -50], [side * 25, 50], [side * 50, 0], { retag: `door${name}` });
  });
  m.step('上下に折り筋をつける', '上下の辺を横の折り筋に合わせて折り、しっかり折り筋をつけて開きます。', () => {
    m.crease(() => { for (const y of [-1, 1]) m.fold([-25, y * 25], [25, y * 25], [0, y * 50], { arrow: false }); });
    for (const y of [-1, 1]) m.arrow([y * 4, y * 50], [y * 4, y * 2], 'crease');
  });
  for (const [y, name, where] of [[1, 'Low', '下'], [-1, 'High', '上']] as const) {
    const text = y > 0 ? '下の辺を中央まで折り上げながら、中に隠れている左右の角を外へ引き出して、平らにつぶします。舟の形が1つできます。'
      : '上の辺も同じように、中央まで折り下げながら左右の角を引き出してつぶします。舟が上下に2つ並びます。';
    m.step(`${where}を舟の形にする`, text, () => {
      m.arrow([-4, y * 48], [-48, y * 3]); m.arrow([4, y * 48], [48, y * 3]);
      for (const [side, door] of [[-1, 'L'], [1, 'R']] as const) {
        const corner: Vec = [side * 25, y * 25];
        m.fold(corner, O, [side * 12, y * 46], { tags: [`door${door}`], quiet: true, retag: `foot${name}${door}` });
        m.fold(corner, [side * 50, 0], [side * 50, y * 25], { tags: [`foot${name}${door}`], quiet: true, retag: `bow${name}${door}` });
      }
      m.fold([-25, y * 25], [25, y * 25], [0, y * 50], { tags: [''], quiet: true, retag: `sole${name}` });
    });
  }
}

export function twinBoat() {
  const m = new Model(newSheet(square));
  doubleBoatBase(m);
  const open = m.stack;
  m.step('後ろへ半分に折る', '横の中心線で、上の舟を後ろへ折ります。舟が前後に2つ並びます。', () => m.fold([-50, 0], [50, 0], [0, -25], { place: 'back' }));
  m.step('舟を開く', '上の切れ目から指を入れて、前後の舟の口をそれぞれ開きます。底を少し離して立たせれば完成です。', () => { m.arrow([0, 3], [0, 17]); });
  return m.sketch(twinHulls(open));
}

export function trickBoat() {
  const m = new Model(newSheet(square));
  doubleBoatBase(m);
  m.step('上の舟の先を立てる', '上の舟の左右の先を、六角形の中心と上の角を結ぶ線で折り上げます。2つの先が上で並びます。', () => {
    for (const [side, door] of [[-1, 'L'], [1, 'R']] as const) m.fold(O, [side * 25, -25], [side * 50, 0], { tags: [`footHigh${door}`, `bowHigh${door}`, 'soleHigh'], retag: `mast${door}` });
  });
  m.step('斜め半分に折る', '中央の四角の右上半分を、左上から右下への斜めの線で後ろへ折ります。上に並んだ先の左側と、下の舟の手前の面は、折らずに残します。上が帆、左右が舟になります。', () => {
    m.fold([-25, -25], [25, 25], [25, -25], { tags: tag => !/^(mastL|soleLow|footLowR|bowLowR)$/.test(tag), place: 'back' });
  });
  m.step('遊び方、左の先を下げる', 'ここからは遊び方です。相手に帆の先をつまんで目を閉じてもらい、左に重なった2つの先を、1つは手前、1つは後ろへ折り下げます。', () => {
    m.fold(O, [-25, 25], [-50, 0], { tags: ['soleLow', 'footLowL', 'bowLowL'] });
    m.fold(O, [-25, 25], [-50, 0], { tags: ['mastR'], place: 'back', arrow: false });
    m.arrow([-44, 5], [-6, 43], 'behind');
  });
  m.step('帆が舳先に変わる', '右の先が上を向くように回します。帆をつまんでいたはずが、舟の先の舳先（へさき）に変わっています。下げた先を戻すと、もう一度遊べます。', () => m.rotate(-90));
  return m;
}

export function cicada() {
  const m = new Model(newSheet(diamond));
  const half = H / 2;
  m.step('三角に折る', '白い面を上にして、角が上下左右を向くように置きます。下の角を上の角に重ねて折り、長い辺が下の三角形にします。', () => m.bring([0, H], [0, -H], { retag: 'front' }));
  m.step('左右の角を上へ折る', '左右の角を、上の角に合わせて折り上げます。ひし形になります。', () => {
    for (const side of [-1, 1]) m.fold(O, [side * half, -half], [side * H, 0], { retag: `wing${side}` });
  });
  m.step('羽を折る', '折り上げた左右の三角を、先が下へはみ出すように、少し外へ開きながら斜めに折り下げます。', () => {
    const angle = 12 * Math.PI / 180;
    for (const side of [-1, 1]) m.fold([side * half, -half], [side * (half - 50 * Math.cos(angle)), -half + 50 * Math.sin(angle)], [0, -H], { tags: [`wing${side}`] });
  });
  m.step('手前の角を折り下げる', '上の角の手前の1枚を、羽の付け根の少し上で折り下げます。', () => m.fold([-40, -40], [40, -40], [0, -H], { tags: ['front'] }));
  m.step('もう1枚をずらして折る', '残った1枚も折り下げます。1枚目より少し上で折ると、頭に段ができます。', () => m.fold([-40, -46], [40, -46], [0, -H], { tags: [''] }));
  m.step('左右を後ろへ折る', '左右の角を後ろへ折り、体を細くします。目を描けば完成です。', () => {
    for (const side of [-1, 1]) m.fold([side * 17, -46], [side * 25, 0], [side * half, -half], { place: 'back' });
    m.note('draw', '目を描く');
  });
  return m.decorate({ type: 'dot', at: [-13, -42.5], radius: 2, fill: INK }, { type: 'dot', at: [13, -42.5], radius: 2, fill: INK });
}

/** 三方のもとになる形。座布団折りをした紙を、折った角が外に出るように四角くたたむ。 */
function blintzedSquareBase(m: Model) {
  // 紙は裏返して置いてあるため、紙の上の位置は左右が逆になる。
  const facet = (tag: string, ...points: Vec[]): PaperFacet => ({ tag, paper: points.map(([x, y]): Vec => [-x, y]) });
  m.collapse([
    facet('backLidL', [-25, 25], [0, 50], [-50, 50]), facet('backLidR', [25, 25], [0, 50], [50, 50]),
    facet('back', O, [25, 25], [0, 50], [-25, 25]),
    facet('leftBack', O, [-25, 25], [-50, 0]), facet('leftBackLid', [-25, 25], [-50, 50], [-50, 0]),
    facet('leftFrontLid', [-25, -25], [-50, -50], [-50, 0]), facet('leftFront', O, [-50, 0], [-25, -25]),
    facet('rightBack', O, [25, 25], [50, 0]), facet('rightBackLid', [25, 25], [50, 50], [50, 0]),
    facet('rightFrontLid', [25, -25], [50, -50], [50, 0]), facet('rightFront', O, [50, 0], [25, -25]),
    facet('front', O, [-25, -25], [0, -50], [25, -25]),
    facet('frontLidL', [-25, -25], [0, -50], [-50, -50]), facet('frontLidR', [25, -25], [0, -50], [50, -50]),
  ], 'back', FLIP);
}

export function sanbo() {
  const m = new Model(newSheet(square));
  m.step('縦横に折り筋をつける', '白い面を上にして置きます。縦半分、横半分に、それぞれ折って開きます。交わった所が中心です。', () => {
    m.crease(() => m.fold([0, -50], [0, 50], [-50, 0])); m.crease(() => m.fold([-50, 0], [50, 0], [0, -50]));
  });
  m.step('四隅を中心へ折る', '4つの角を、すべて中心に合わせて折ります。', () => ([[-50, -50], [50, -50], [50, 50], [-50, 50]] as Vec[]).forEach(corner => m.bring(corner, O)));
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('辺を合わせて折り筋をつける', '向かい合う辺どうしを重ねて半分に折り、開きます。もう一方の向きも同じように折ります。', () => {
    m.crease(() => m.fold([-25, -25], [25, 25], [25, -25])); m.crease(() => m.fold([25, -25], [-25, 25], [-25, -25]));
  });
  m.step('四角くたたむ', '左右の角と上の角を、下の角に集めるようにたたみます。最初に折った4つの角が、外側に出ます。', () => {
    m.arrow([-50, 0], [-5, 38]); m.arrow([50, 0], [5, 38]); m.arrow([0, -50], [0, 16]);
    blintzedSquareBase(m);
  });
  m.step('袋を開いてつぶす', '手前の面の切れ目から指を入れて左右に開き、下の角を上の角まで持ち上げながら長方形につぶします。裏側も同じように折ります。', () => {
    for (const side of ['front', 'back'] as const) {
      squashPocket(m, { root: O, tip: [0, 50], corners: [[-25, 25], [25, 25]], lids: [[`${side}LidL`], [`${side}LidR`]], floor: [side], back: side === 'back' });
    }
    m.arrow([-1.5, 30], [-20, 8]); m.arrow([1.5, 30], [20, 8]);
    m.note('repeat', '裏側も同じ');
  });
  // めくる1枚は、手前が右半分、奥が左半分。
  const isFront = startsWith('front', 'leftFront', 'rightFront');
  m.step('1枚ずつめくる', '手前の右側の1枚を、本のページのように左へめくります。裏返して、裏側も同じように右から左へ1枚めくります。左右が2枚ずつになります。', () => {
    m.fold(...AXIS, [25, 10], { tags: isFront, retag: tag => `turned-${tag}` });
    m.fold(...AXIS, [-25, 10], { tags: tag => !tag.startsWith('turned-') && !isFront(tag), place: 'back', retag: tag => `turned-${tag}`, quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  const near = (tag: string) => tag.startsWith('turned-') ? isFront(tag.slice(7)) : !isFront(tag);
  m.step('左右を中央へ折る', '手前の1枚の左右の辺を、中心線に合わせて折ります。裏側も同じように折ります。ここに見える真ん中の切れ目は、開きません。', () => {
    for (const side of [-1, 1]) m.fold([side * 12.5, 0], [side * 12.5, 50], [side * 25, 12], { tags: near });
    for (const side of [-1, 1]) m.fold([side * 12.5, 0], [side * 12.5, 50], [side * 25, 12], { tags: tag => !near(tag), place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('先を折り上げて耳を作る', '下のとがった部分を、手前の1枚だけ折り上げます。裏側の1枚も、裏へ折り上げます。', () => {
    m.fold([-25, 25], [25, 25], [0, 50], { tags: near, retag: 'ear' });
    m.fold([-25, 25], [25, 25], [0, 50], { tags: tag => tag !== 'ear' && !near(tag), place: 'back', retag: 'earBehind', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  m.step('底の折り筋をつける', '上の半分を後ろへ折り、しっかり折り筋をつけて戻します。ここが箱の底のふちになります。', () => m.crease(() => m.fold([-25, 12.5], [25, 12.5], O, { place: 'back' })));
  m.step('開いて箱にする', '上下を逆にして耳をつまみ、前後へ静かに開きます。底を指で押し広げ、壁をまっすぐに立てれば完成です。', () => m.note('rotate', '上下を逆にして開く'));
  return m.sketch(offeringBox());
}

/** ピアノと財布に共通の、家の形。手前の紙は top、奥の紙は base、屋根は roof と名付ける。 */
export function houseBase(m: Model) {
  m.step('半分に折る', '白い面を上にして置き、上の辺を下の辺に重ねて半分に折ります。折った辺が上に来ます。', () => m.bring([0, -50], [0, 50], { retag: 'top' }));
  m.step('縦の中心に折り筋をつける', '左右の辺を重ねて半分に折り、開きます。', () => m.crease(() => m.fold(O, [0, 50], [-50, 25])));
  m.step('左右を中央へ折る', '左右の辺を、中心の折り筋に合わせて折ります。', () => {
    for (const side of [-1, 1]) m.fold([side * 25, 0], [side * 25, 50], [side * 50, 25], { retag: tag => `${tag || 'base'}${side}` });
  });
  m.step('角を開いて屋根を作る', '折った部分のいちばん手前の1枚を外へ開き、上の角を三角につぶします。左右とも同じように折ると、家の形になります。', () => {
    for (const side of [-1, 1]) {
      const ridge: Vec = [side * 25, 0];
      m.fold(ridge, [side * 25, 50], [0, 25], { tags: [`base${side}`], quiet: true });
      m.fold(ridge, [side * 50, 25], [side * 50, 0], { tags: [`base${side}`], quiet: true });
      m.fold(ridge, [0, 25], O, { tags: [`top${side}`], quiet: true, retag: `roof${side}` });
      m.arrow([side * 1.5, 40], [side * 46, 40]);
    }
  });
}

const PIANO: Camera = { azimuth: 24, elevation: 28 };
export function piano() {
  const m = new Model(newSheet(square));
  houseBase(m);
  m.step('真ん中を折り上げる', '真ん中の手前の紙を、屋根の下の線で上へ折り上げます。', () => m.fold([-50, 25], [50, 25], [0, 50], { tags: ['top', 'top-1', 'top1'], retag: 'keys' }));
  m.step('半分に折り返す', '折り上げた部分の上の辺を、下の折り目に合わせて折り返します。ここが鍵盤になります。', () => m.fold([-50, 12.5], [50, 12.5], O, { tags: ['keys'] }));
  const flat = m.stack;
  m.step('鍵盤と左右を起こす', '鍵盤を手前へ水平に倒し、左右の壁を手前へ直角に折ると立ちます。白い鍵盤に線と黒い鍵をかけば完成です。', () => {
    m.hint(() => { for (const side of [-1, 1]) m.fold([side * 25, 0], [side * 25, 50], [side * 50, 30], { tags: startsWith('base', 'roof') }); });
    for (const side of [-1, 1]) m.arrow([side * 49, 38], [side * 28, 38]);
    m.arrow([0, 13], [0, 24]);
    m.note('draw', '鍵盤を描く');
  });
  const at = projector(PIANO);
  const key = (x: number, depth: number) => at([x, depth, -25]);
  const keys = Array.from({ length: 13 }, (_, i) => -22.75 + i * 3.5);
  return m.sketch(t => {
    const [c, s] = [Math.cos(t * Math.PI / 2), Math.sin(t * Math.PI / 2)];
    const [board, wall] = [flat.filter(f => f.tag === 'keys'), flat.filter(f => f.tag !== 'keys')];
    const edge = (x: number, keep: number) => limit([x, 0], [x, 50], [keep, 20], t > 0);
    return project([
      lift(wall, [edge(-25, 0), edge(25, 0)], ([x, y]) => [x, 0, -y], 0),
      ...[-1, 1].map(side => lift(wall, [edge(side * 25, side * 50)], ([x, y]) => [side * (25 + (Math.abs(x) - 25) * c), (Math.abs(x) - 25) * s, -y], side < 0 ? 1 : 3)),
      lift(board, [], ([x, y]) => [x, (25 - y) * s, (25 - y) * c - 25], 2),
    ], { azimuth: PIANO.azimuth * t, elevation: PIANO.elevation * t, shading: t });
  }, ...keys.map((x): Mark => ({ type: 'shape', points: [key(x, 1), key(x, 12)], fill: INK })),
  ...keys.filter((_, i) => ![2, 6, 9].includes(i)).map((x): Mark => ({ type: 'shape', closed: true, fill: INK, points: [key(x - 0.8, 1), key(x + 0.8, 1), key(x + 0.8, 7), key(x - 0.8, 7)] })));
}

export function morningGlory() {
  const m = new Model(newSheet(diamond));
  const half = H / 2;
  const corners: Vec[] = [[0, -H], [H, 0], [0, H], [-H, 0]];
  m.step('対角線に折り筋をつける', '白い面を上にして、角が上下左右を向くように置きます。2本の対角線で、それぞれ半分に折って開きます。交わった所が中心です。', () => {
    m.crease(() => m.fold([-H, 0], [H, 0], [0, -H])); m.crease(() => m.fold([0, -H], [0, H], [-H, 0]));
  });
  m.step('四隅を中心へ折る', '4つの角を、すべて中心に合わせて折ります。', () => corners.forEach((corner, i) => m.bring(corner, O, { retag: `petal${i}` })));
  m.step('先を外へ折り返す', '中心に集まった4つの先を、ふちとの真ん中あたりまで折り返します。白いひし形の模様が出ます。', () => {
    corners.forEach(([x, y], i) => m.bring(O, [x * 0.28, y * 0.28], { tags: [`petal${i}`] }));
  });
  m.step('角を丸める', '外側の4つの角を、後ろへ少し折ります。丸い花の形になれば完成です。', () => {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.fold([x * half, y * (half - 15)], [x * (half - 15), y * half], [x * half, y * half], { place: 'back' });
  });
  return m;
}
