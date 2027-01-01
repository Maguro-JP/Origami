import type { Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, square } from '../folding/model';
import { O } from './bases';

const triangleUp = (m: Model, retag?: string) => m.step('三角に折る', '白い面を上にして、角が上下左右を向くように置きます。下の角を上の角に重ねて折り、長い辺が下の三角形にします。',
  () => m.bring([0, H], [0, -H], { retag }));

export function cup() {
  const m = new Model(newSheet(diamond));
  triangleUp(m, 'front');
  // 折り返した辺がちょうど水平になる位置。角を反対側の斜めの辺に当てると決まる。
  const t = Math.tan(Math.PI / 8);
  const x = H * (1 - t) / (1 + t);
  const y = H - x;
  m.step('右の角を折る', '右の角を、左の斜めの辺に当たるところまで折ります。折った部分の上の辺が、水平になる位置が目安です。', () => m.bring([H, 0], [-x, -y], { retag: 'right' }));
  m.step('左の角を折る', '左の角も同じように、反対側の端に合わせて折り、重ねます。', () => m.bring([-H, 0], [x, -y], { retag: 'left' }));
  m.step('手前の三角を折り下げる', '上に出ている三角の手前の1枚を折り下げ、最後に折った角の裏側（すき間）に差し込みます。', () => m.fold([-H, -y], [H, -y], [0, -H], { tags: ['front'], place: { after: ['right'] } }));
  m.step('裏側の三角を折って口を開く', '残った1枚を裏側へ折り下げます。口を丸く開き、底を押して整えれば完成です。', () => m.fold([-H, -y], [H, -y], [0, -H], { tags: [''], place: 'back' }));
  return m;
}

export function envelope() {
  const m = new Model(newSheet(diamond));
  m.step('左右の角を折る', '白い面を上にして、角が上下左右を向くように置きます。左右の角を、中心を少し越えて重なる位置まで折ります。', () => {
    m.bring([-H, 0], [5, 0], { arrow: false }); m.bring([H, 0], [-5, 0], { arrow: false });
    // 左右の矢印の先が中心で重ならないように、高さをずらす。
    m.arrow([-H, 0], [3, 5]); m.arrow([H, 0], [-3, -5]);
  });
  m.step('下の角を折り上げる', '下の角を、左右の重なりを覆うように中心の少し上まで折り上げます。左右の色の面に重なるところだけをのりで留め、先の1.5cmほどは付けずに残します。', () => m.bring([0, H], [0, -9], { retag: 'pocket' }));
  m.step('先を折り返す', '折り上げた角の先を少し折り返し、口をまっすぐにします。', () => m.fold([-10, 0], [10, 0], [0, -9], { tags: ['pocket'], arrow: false }));
  m.step('ふたを折る', '上の角を折り下げてふたにします。中身を入れて、シールなどで留めれば完成です。', () => m.bring([0, -H], [0, 12]));
  return m.decorate({ type: 'dot', at: [0, 8], radius: 4, fill: '#c8281e' });
}

export function cornerBookmark() {
  const m = new Model(newSheet(diamond));
  triangleUp(m, 'front');
  m.step('左右の角に折り筋をつける', '左右の角を頂点に合わせて折り、折り筋をつけたら開きます。', () => {
    m.crease(() => { for (const side of [-1, 1]) m.fold(O, [side * H / 2, -H / 2], [side * H, 0], { arrow: false }); });
    for (const side of [-1, 1]) m.arrow([side * H, 0], [side * 2, 2 - H], 'crease');
  });
  m.step('手前の1枚を折り下げる', '頂点の手前の1枚だけを、下の辺に合わせて折り下げます。ここがポケットの口になります。', () => m.bring([0, -H], O, { tags: ['front'], retag: 'pocket' }));
  m.step('左右を折り上げる', '左右の角を、もう一度頂点に合わせて折り上げます。', () => {
    for (const side of [-1, 1]) m.fold(O, [side * H / 2, -H / 2], [side * H, 0], { tags: ['front', ''], retag: 'side' });
  });
  m.step('先をポケットに差し込む', '折り上げた左右の先を、ポケットのふちで後ろへ折り、中へ差し込みます。ページの角にかぶせて使います。', () => {
    m.fold([-H, -H / 2], [H, -H / 2], [0, -H], { tags: ['side'], place: { after: [''] }, arrow: false });
    for (const side of [-1, 1]) m.arrow([side * 3, 3 - H], [side * 3, -8], 'insert');
  });
  return m;
}

export function pocketBook() {
  const m = new Model(newSheet(diamond));
  triangleUp(m, 'front');
  const third = H / 3;
  m.step('右の角を折る', '下の辺を3等分する位置を目安に、右の角を左へまっすぐ折ります。', () => m.bring([H, 0], [-third, 0]));
  m.step('左の角を重ねる', '左の角も同じ幅で右へ折り、重ねます。', () => m.bring([-H, 0], [third, 0], { retag: tag => `flap${tag}` }));
  m.step('先を折り返す', '重ねた角の先を、左の辺まで折り返します。', () => m.bring([third, 0], [-third, 0], { tags: ['flap', 'flapfront'], retag: tag => tag.replace('flap', 'tip') }));
  m.step('開いて四角につぶす', '折り返した三角を起こし、すき間に指を入れて開きます。下の折り目が真ん中に来るように、小さな四角につぶします。', () => {
    const corner = (side: number): Vec => [side * third / 2, -third / 2];
    m.arrow([-third, 0], [-1, 2 - third]);
    // 手前の紙は右へ戻し、左右とも、下半分を折り上げる。
    m.fold(O, [0, -H], [-20, -20], { tags: ['tipfront'], quiet: true });
    for (const [side, tag] of [[-1, 'tip'], [1, 'tipfront']] as const) m.fold(O, corner(side), [side * 20, -1], { tags: [tag], quiet: true, retag: 'cover' });
  });
  m.step('ふたを折る', '上の三角を、左右の肩より5mmほど下の線で手前へ折り下げ、先を小さな四角のすき間に差し込めば完成です。',
    () => m.fold([-H, 3 - 2 * third], [H, 3 - 2 * third], [0, -H], { place: { after: ['tip', 'tipfront'] } }));
  return m;
}

export function coaster() {
  const m = new Model(newSheet(square));
  const corners: Vec[] = [[-50, -50], [50, -50], [50, 50], [-50, 50]];
  m.step('縦横に折り筋をつける', '白い面を上にして置きます。縦半分、横半分に、それぞれ折って開きます。交わった所が中心です。', () => {
    m.crease(() => m.fold([0, -50], [0, 50], [-50, 0])); m.crease(() => m.fold([-50, 0], [50, 0], [0, -50]));
  });
  m.step('四隅を中心へ折る', '4つの角を、すべて中心に合わせて折ります。', () => corners.forEach((corner, i) => m.bring(corner, O, { retag: `petal${i}` })));
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('もう一度、四隅を中心へ折る', '4つの角を、もう一度中心に合わせて折ります。', () => ([[0, -50], [50, 0], [0, 50], [-50, 0]] as Vec[]).forEach(corner => m.bring(corner, O)));
  m.step('裏返す', 'もう一度裏返すと、4つの四角が並びます。', () => m.flip());
  m.step('中心の角を外へ折る', '中心に集まった4つの角を、それぞれ外側の角に向けて、半分を少し越えるところまで折り返します。白い模様が出れば完成です。', () => {
    corners.forEach(([x, y], i) => m.fold([x * 0.3, 0], [0, y * 0.3], O, { tags: [`petal${i}`], layers: 1 }));
  });
  return m;
}
