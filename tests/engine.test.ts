import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, foldStack, translation } from '../src/folding/engine';
import type { Stack } from '../src/folding/engine';
import { FLIP, Model, newSheet, rectangle, square } from '../src/folding/model';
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

test('2回裏返すと、元の向きに戻る', () => {
  const model = new Model(half());
  const before = model.stack.map(facet => facet.matrix);
  model.step('裏返す', '', () => { model.flip(); model.flip(); });
  model.stack.forEach((facet, i) => facet.matrix.forEach((value, k) => assert.ok(Math.abs(value - before[i][k]) < 1e-9)));
  assert.deepEqual(apply(FLIP, [3, 4]).map(Math.round), [-3, 4]);
});

test('折って開く操作は、紙の置き場所を変えない', () => {
  const model = new Model(newSheet(square));
  model.step('折り筋をつける', '', () => model.crease([-50, 0], [50, 0]));
  assert.equal(model.stack.length, 1);
  assert.equal(model.stack[0].creases.length, 1);
  assert.deepEqual(model.steps[0].phases.map(phase => phase.kind), ['crease', 'crease']);
});

test('切った印のない工程で紙が減ると、検査で見つかる', () => {
  const model = new Model(newSheet(square));
  model.step('紙が減る', '', () => { model.stack = newSheet(rectangle(100, 60)); });
  assert.match(auditSteps(model.steps).join(), /面積が変わっている/);
});
