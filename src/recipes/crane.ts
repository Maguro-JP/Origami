import { diamond, H, Model, newSheet } from '../folding/model';
import type { Vec } from '../folding/engine';
import { standingCrane } from './finish';
import { petalFold, petalPoints, squareBaseSteps } from './bases';

export function crane() {
  const m = new Model(newSheet(diamond));
  const { tip, a, b, raised } = petalPoints;
  const M = H / 2;
  squareBaseSteps(m);
  m.step('左右と上に折り筋をつける', '手前の1枚だけ、左右の下の辺を中心線に合わせて折ります。上の三角も折り下げ、折り筋をつけたらすべて開きます。裏側も同じです。', () => {
    m.crease(tip, a, ['F', 'Lf', 'Lb', 'B'], false);
    m.crease(tip, b, ['F', 'Rf', 'Rb', 'B'], false);
    m.crease(a, b, ['F', 'B'], false);
    m.arrow([-M, M], [-1, 42], 'crease'); m.arrow([M, M], [1, 42], 'crease'); m.arrow([0, 0], [0, 38], 'crease');
    m.rehearse(() => { m.fold(tip, a, [-M, M], { tags: ['F', 'Lf'] }); m.fold(tip, b, [M, M], { tags: ['F', 'Rf'] }); });
    m.rehearse(() => m.fold(a, b, [0, 0]));
  });
  m.step('手前を細長く持ち上げる', '下の角の手前の1枚を持ち上げ、上の折り筋で折り返します。左右の辺が中心に寄ってきて、細長いひし形になります。', () => {
    m.mark({ type: 'line', kind: 'valley', points: [a, b] }, { type: 'line', kind: 'mountain', points: [a, tip, b] });
    m.arrow(tip, raised);
    petalFold(m);
  }, 'reverse');
  m.step('裏側も持ち上げる', '裏側も同じように、下の角の1枚を持ち上げてたたみます。これが「鶴の基本形」です。', () => {
    m.mark({ type: 'line', kind: 'mountain', points: [a, b] });
    m.arrow(tip, raised, 'behind');
    m.note('repeat', '裏側も同じ');
    petalFold(m, true);
  }, 'reverse');
  const slope = Math.tan(Math.PI / 16);
  const left: Vec = [-60 * slope, H - 60];
  const right: Vec = [60 * slope, H - 60];
  m.step('下半分を細くする', '左右の辺を中心線に合わせて折り、下の2本をさらに細くします。裏側も同じように折ります。', () => {
    m.fold(tip, left, [-30, 40], { tags: ['F', 'Wf', 'Lf'] });
    m.fold(tip, right, [30, 40], { tags: ['F', 'Wf', 'Rf'] });
    m.fold(tip, left, [-30, 40], { tags: ['B', 'Wb', 'Lb'], place: 'back', quiet: true });
    m.fold(tip, right, [30, 40], { tags: ['B', 'Wb', 'Rb'], place: 'back', quiet: true });
    m.note('repeat', '裏側も同じ');
  });
  const between = { after: ['B', 'Lb', 'Rb', 'Wb'], inside: true };
  m.step('首と尾を折り上げる', '下の細い2本を、それぞれ2枚の羽の間に折り込みながら、左右の斜め上に折り上げます（中割り折り）。', () => {
    m.fold([0, 23.5], [-20, 30.5], tip, { tags: ['Lf', 'Lb'], place: between, retag: tag => `neck-${tag}` });
    m.fold([0, 23.5], [20, 32.5], tip, { tags: ['Rf', 'Rb'], place: between, retag: tag => `tail-${tag}` });
  }, 'reverse');
  m.step('頭を折る', '左の先を内側に折り込み、くちばしを作ります。', () => {
    m.fold([-20, -1.2], [-29.8, -4], [-29.7, -13.2], { tags: ['neck-Lf', 'neck-Lb'], place: { after: ['neck-Lb'], inside: true } });
  }, 'reverse');
  const folded = m.stack;
  m.step('羽を広げる', '手前と奥の羽を持ち、ゆっくり左右へ開きます。背中がふくらんで完成です。', () => {
    m.arrow([2, -26], [24, 22]); m.arrow([-2, -26], [-24, 22], 'behind');
  });
  return m.sketch(standingCrane(folded));
}
