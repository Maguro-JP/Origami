import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, categories, findWork, modelOf, relatedWorks } from '../src/catalog';
import { motionOf } from '../src/folding/motion';
import { auditSteps } from '../src/folding/validate';

// 保存した作品とURLが、このIDを使っている。変えると、利用者の保存が外れ、共有したURLが開けなくなる。
const PUBLISHED_IDS = [
  'crane', 'fox', 'tulip', 'boat', 'star', 'butterfly', 'dog-face', 'cat-face', 'rabbit', 'fish', 'jumping-frog', 'lily', 'heart', 'masu-box',
  'fortune-teller', 'samurai-helmet', 'paper-airplane', 'waterbomb', 'cup', 'envelope', 'corner-bookmark', 'pinwheel', 'ninja-star',
  'tadpole-fish', 'sakura', 'iris', 'tulip-bloom', 'sailboat', 'simple-house', 'pocket-book', 'coaster', 'bow', 'modular-cube',
  'yakko', 'hakama', 'trick-boat', 'catamaran', 'cicada', 'sanbo', 'piano', 'morning-glory',
  'swan', 'whale', 'penguin', 'flapping-bird', 'pig', 'wallet',
];

test('公開済みの作品が、すべて1回ずつ並んでいる', () => {
  assert.deepEqual(catalog.map(work => work.id).sort(), [...PUBLISHED_IDS].sort());
  assert.equal(new Set(catalog.map(work => work.title)).size, catalog.length);
});

test('作品の情報が、画面に出せる形でそろっている', () => {
  for (const work of catalog) {
    assert.ok(categories.includes(work.category), `${work.id}: 分類`);
    assert.ok(['初級', '中級', '上級'].includes(work.difficulty), `${work.id}: 難しさ`);
    assert.match(work.time, /^\d+分$/, `${work.id}: 時間`);
    assert.ok(work.description && work.paperSize && work.materials.length, `${work.id}: 説明・紙・材料`);
    // 陰の色を計算するため、色は6桁で書く。
    for (const color of work.colors) assert.match(color, /^#[0-9a-f]{6}$/, `${work.id}: 色`);
  }
});

for (const work of catalog) {
  test(`${work.title}: 全工程が実際に折れる`, () => {
    const { steps, finish } = modelOf(work);
    assert.deepEqual(auditSteps(steps), []);
    assert.ok(finish.drawing.length);
    const sheets = Math.max(...[finish.drawing, ...steps.map(step => step.stack)].flat().map(facet => facet.sheet)) + 1;
    assert.ok(work.colors.length === 1 || work.colors.length >= sheets, '紙の枚数だけ色がある');
    steps.forEach((step, i) => {
      assert.match(step.instruction, /。$/, `工程${i + 1}の説明`);
      assert.ok(step.title && step.title.length <= 18, `工程${i + 1}の題名`);
      assert.ok(step.marks.length || motionOf(step).clips.length, `工程${i + 1}: 印も動きも無く、何をするのか伝わらない`);
    });
  });
}

test('IDから作品を探せる', () => {
  assert.equal(findWork('crane')?.title, '伝統的な鶴');
  assert.equal(findWork('nothing'), undefined);
});

test('おすすめには、自分以外の作品が重複なく出る', () => {
  for (const work of catalog) {
    const related = relatedWorks(work);
    assert.equal(related.length, 4);
    assert.equal(new Set([work, ...related]).size, 5);
  }
});
