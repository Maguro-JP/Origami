import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, foldStack, IDENTITY, transformStack, translation } from '../src/folding/engine';
import type { Facet, Stack } from '../src/folding/engine';
import { FLIP, Model, newSheet, rectangle, square } from '../src/folding/model';
import type { Mark } from '../src/folding/model';
import { auditSteps, paperArea, validateStack } from '../src/folding/validate';

const half = () => foldStack(newSheet(square), [-50, 0], [50, 0], [0, -50]).stack;

test('折ると面が分かれ、紙の面積は変わらない', () => {
  const stack = half();
  assert.equal(stack.length, 2);
  assert.ok(Math.abs(paperArea(stack) - 10000) < 1e-6);
  assert.deepEqual(validateStack(stack), []);
});

test('折った面は、折り線の反対側の同じ距離に移る', () => {
  const moved = half().find(facet => facet.paper.some(([, y]) => y < 0));
  assert.ok(moved);
  const [x, y] = apply(moved.matrix, [20, -30]);
  assert.ok(Math.abs(x - 20) < 1e-9 && Math.abs(y - 30) < 1e-9);
});

test('紙が破れている状態を見つける', () => {
  const [bottom, top] = half();
  const torn: Stack = [bottom, { ...top, matrix: translation(8, 0) }];
  assert.match(validateStack(torn).join(), /離れている/);
});

test('紙どうしがすり抜けている状態を見つける', () => {
  // 細長い紙をじゃばらに折った4枚の帯。下から順に重ねれば折れ、2枚目と3枚目を入れ替えると折れない。
  const strips = (order: number[]): Stack => order.map(i => ({
    sheet: 0, tag: `strip${i}`, creases: [], paper: [[i * 25, 0], [i * 25 + 25, 0], [i * 25 + 25, 20], [i * 25, 20]],
    matrix: i % 2 ? [-1, 0, 0, 1, (i + 1) * 25, 0] : [1, 0, 0, 1, -i * 25, 0],
  }));
  assert.deepEqual(validateStack(strips([0, 1, 2, 3])), []);
  assert.match(validateStack(strips([0, 2, 1, 3])).join(), /すり抜けている/);
});

test('折り目を突き抜ける紙は、どんなに細くても見つける', () => {
  // 半分に折った紙の間に、折り目をまたぐ細い帯をはさむ。
  const [bottom, top] = half();
  const band = (x: number, width: number, from: number): Facet =>
    ({ sheet: 1, tag: 'band', creases: [], matrix: IDENTITY, paper: [[x, from], [x + width, from], [x + width, 30], [x, 30]] });
  for (const width of [40, 5, 1, 0.3]) for (const x of [-37.3, 11.8]) {
    assert.deepEqual(validateStack([bottom, band(x, width, 1), top]), [], `幅${width}の帯は、折り目の手前で止まっていれば通る`);
    assert.match(validateStack([bottom, band(x, width, -10), top]).join(), /すり抜けている/, `幅${width}の帯が、${x} で折り目を突き抜けている`);
  }
});

test('裏返すと、左右と重なりの順が入れ替わる', () => {
  const model = new Model(half());
  const [bottom, top] = model.stack;
  model.step('裏返す', '', () => model.flip());
  assert.deepEqual(model.stack.map(facet => facet.tag), [top.tag, bottom.tag]);
  assert.deepEqual(model.stack.map(facet => facet.paper), [top.paper, bottom.paper]);
  const [x, y] = apply(model.stack[1].matrix, [20, 30]);
  assert.ok(Math.abs(x + 20) < 1e-9 && Math.abs(y - 30) < 1e-9);
});

test('2回裏返すと、元の向きに戻る', () => {
  const model = new Model(half());
  const before = model.stack.map(facet => facet.matrix);
  model.step('裏返す', '', () => { model.flip(); model.flip(); });
  model.stack.forEach((facet, i) => facet.matrix.forEach((value, k) => assert.ok(Math.abs(value - before[i][k]) < 1e-9)));
  assert.deepEqual(apply(FLIP, [3, 4]).map(Math.round), [-3, 4]);
});

test('折って開く操作は、紙の置き場所を変えない', () => {
  const model = new Model(newSheet(square));
  model.step('折り筋をつける', '', () => model.crease(() => model.fold([-50, 0], [50, 0], [0, -50])));
  assert.equal(model.stack.length, 1);
  assert.equal(model.stack[0].creases.length, 1);
  assert.deepEqual(model.steps[0].phases.map(phase => phase.kind), ['crease', 'crease']);
});

test('折り線は、折った結果から自動で引かれる', () => {
  const lines = (action: (model: Model) => void) => {
    const model = new Model(newSheet(square));
    model.step('折る', '', () => action(model));
    return model.steps[0].marks.filter((mark): mark is Extract<Mark, { type: 'line' }> => mark.type === 'line');
  };
  const [valley, ...rest] = lines(model => model.fold([-50, 0], [50, 0], [0, -50]));
  assert.equal(rest.length, 0);
  assert.equal(valley.kind, 'valley');
  assert.deepEqual(valley.points.map(([x, y]) => [Math.round(x), Math.round(y)]).sort((p, q) => p[0] - q[0]), [[-50, 0], [50, 0]]);
  assert.deepEqual(lines(model => model.fold([-50, 0], [50, 0], [0, -50], { place: 'back' })).map(line => line.kind), ['mountain']);
  assert.deepEqual(lines(model => model.bend(() => model.fold([-50, 0], [50, 0], [0, -50]))), []);
  assert.deepEqual(lines(model => model.flip()), []);
});

test('折ってあった所を開くと、折り筋が残る', () => {
  const model = new Model(newSheet(square));
  model.step('折る', '', () => model.fold([-50, 0], [50, 0], [0, -50], { retag: 'top' }));
  model.step('開く', '', () => model.fold([-50, 0], [50, 0], [0, 50], { tags: ['top'], arrow: false }));
  assert.equal(model.stack.flatMap(facet => facet.creases).length > 0, true);
});

test('図と食い違う工程の書き方は、作るときに止まる', () => {
  const step = (action: (model: Model) => void) => { const model = new Model(newSheet(square)); model.step('試す', '', () => action(model)); };
  const upper = (model: Model) => model.fold([-50, 0], [50, 0], [0, -50]);
  assert.throws(() => step(model => { model.flip(); upper(model); }), /次の工程に分けて/);
  assert.throws(() => step(model => { model.crease(() => upper(model)); upper(model); }), /別の工程に分けて/);
});

test('紙が増える、黙って減る、工程の間で裏返る誤りを、検査が見つける', () => {
  const audit = (action: (model: Model) => void) => { const model = new Model(newSheet(square)); action(model); return auditSteps(model.steps).join(); };
  assert.equal(audit(model => model.step('折る', '', () => model.fold([-50, 0], [50, 0], [0, -50]))), '');
  assert.match(audit(model => model.step('減る', '', () => { model.stack = newSheet(rectangle(100, 60)); })), /面積が減っている/);
  assert.match(audit(model => model.step('増える', '', () => { model.stack = [...model.stack, ...newSheet(rectangle(20, 20), 0, translation(200, 0))]; })), /面積が増えている/);
  assert.match(audit(model => {
    model.step('折る', '', () => model.fold([-50, 0], [50, 0], [0, -50]));
    model.stack = transformStack(model.stack, FLIP);
    model.step('続き', '', () => model.fold([0, 0], [0, 50], [-50, 0]));
  }), /形がつながっていない/);
});
