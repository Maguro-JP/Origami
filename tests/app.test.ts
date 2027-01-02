import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/catalog';
import { chooseLanguage } from '../src/i18n/languages';
import { parseRoute, workHref } from '../src/route';
import { NO_FILTER, searchWorks } from '../src/search';
import { readAiWorks } from '../src/storage';

test('URLから、開く画面と工程が決まる', () => {
  assert.deepEqual(parseRoute(''), { page: 'library' });
  assert.deepEqual(parseRoute('#/'), { page: 'library' });
  assert.deepEqual(parseRoute('#/works/crane'), { page: 'work', id: 'crane', step: 0 });
  // URLの工程番号は、画面の表示と同じ1始まり。
  assert.deepEqual(parseRoute('#/works/crane/3'), { page: 'work', id: 'crane', step: 2 });
});

test('壊れたURLでも、画面が止まらない', () => {
  assert.deepEqual(parseRoute('#/works/'), { page: 'library' });
  assert.deepEqual(parseRoute('#/works/%E3%81'), { page: 'library' });
  assert.deepEqual(parseRoute('#/other/crane'), { page: 'library' });
  for (const step of ['abc', '-5', '0', '']) assert.deepEqual(parseRoute(`#/works/crane/${step}`), { page: 'work', id: 'crane', step: 0 });
});

test('作ったURLを読み戻すと、同じ作品と工程になる', () => {
  for (const id of ['crane', 'ai-作品 1/2']) for (const step of [0, 1, 8]) assert.deepEqual(parseRoute(workHref(id, step)), { page: 'work', id, step });
});

const titles = (change: Partial<typeof NO_FILTER>, saved: string[] = []) => searchWorks(catalog, { ...NO_FILTER, ...change }, saved).map(work => work.title);

test('しぼり込まなければ、すべての作品が並ぶ', () => assert.equal(titles({}).length, catalog.length));

test('漢字の題名を、読みがなでも探せる', () => {
  assert.ok(titles({ query: 'つる' }).includes('伝統的な鶴'));
  assert.ok(titles({ query: 'かぶと' }).includes('かぶれる兜'));
  assert.ok(titles({ query: 'さくら' }).includes('桜の花'));
  assert.ok(titles({ query: 'はこ' }).includes('ます箱'));
});

test('文字の種類の違いを気にせず探せる', () => {
  const expected = titles({ query: 'チューリップ' });
  assert.ok(expected.length >= 2);
  for (const query of ['ちゅーりっぷ', 'ﾁｭｰﾘｯﾌﾟ', '　チューリップ ']) assert.deepEqual(titles({ query }), expected);
});

test('空白で区切った言葉は、すべて含むものだけが残る', () => {
  assert.ok(titles({ query: '紙 船' }).includes('紙の船'));
  assert.deepEqual(titles({ query: '鶴 存在しない言葉' }), []);
});

test('分類と、保存した作品でしぼり込める', () => {
  assert.ok(titles({ category: '動物' }).every(title => catalog.find(work => work.title === title)?.category === '動物'));
  assert.deepEqual(titles({ onlySaved: true }, ['fox']), ['きつねの顔']);
  assert.deepEqual(titles({ onlySaved: true, category: '植物' }, ['fox']), []);
});

test('日本語でも英語でも探せる', () => {
  assert.ok(titles({ query: 'crane' }).includes('伝統的な鶴'));
  assert.ok(titles({ query: 'Shuriken' }).includes('手裏剣'));
  assert.ok(titles({ query: 'animals frog' }).includes('ぴょんぴょんカエル'));
  // 英字は単語の頭だけを見る。car で card や scarf は出さない。
  assert.ok(!titles({ query: 'ane' }).includes('伝統的な鶴'));
});

test('表示する言語は、URL、前に選んだもの、ブラウザーの順に決まる', () => {
  assert.equal(chooseLanguage('', null, ['ja-JP', 'en']), 'ja');
  assert.equal(chooseLanguage('', null, ['en-GB', 'ja']), 'en');
  assert.equal(chooseLanguage('', null, ['fr', 'ja']), 'ja');
  assert.equal(chooseLanguage('', null, ['fr-FR']), 'en');
  assert.equal(chooseLanguage('', 'en', ['ja']), 'en');
  assert.equal(chooseLanguage('?lang=ja', 'en', ['en']), 'ja');
  assert.equal(chooseLanguage('?lang=toString', 'constructor', ['ja']), 'ja');
});

/** 公開済みの保存先の名前。変えると、利用者のブラウザーに残っている作品が読めなくなる。 */
function withStorage(value: string | null, action: () => void) {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => key === 'origami:works' ? value : null } });
  try { action(); } finally { Reflect.deleteProperty(globalThis, 'localStorage'); }
}

test('ブラウザーに残っている内容が壊れていても、読める作品だけを返す', () => {
  const work = { id: 'ai-1', title: '試作', materials: [], steps: [{ title: '折る', instruction: '半分に折ります。', fold: 'valley' }] };
  for (const broken of [null, '', '{', '"文字"', '{"a":1}', '[1,null,{"id":"x"}]']) withStorage(broken, () => assert.deepEqual(readAiWorks(), []));
  const unreadable = [null, { ...work, steps: [null] }, { ...work, description: { text: '説明' } }, { ...work, materials: [{}] }];
  withStorage(JSON.stringify([...unreadable, work]), () => assert.deepEqual(readAiWorks(), [work]));
});
