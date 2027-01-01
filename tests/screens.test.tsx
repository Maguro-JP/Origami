import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog, modelOf } from '../src/catalog';
import AiWorkPage from '../src/components/AiWorkPage';
import Library from '../src/components/Library';
import SaveButton from '../src/components/SaveButton';
import Studio from '../src/components/Studio';
import WorkPage from '../src/components/WorkPage';
import type { OrigamiWork } from '../src/origamiTypes';
import { NO_FILTER } from '../src/search';
import { useSavedIds } from '../src/storage';

const nothing = () => {};
/** 画面をHTMLにする。計算の失敗が文字として紛れ込んでいないかも確かめる。 */
function render(screen: ReactElement): string {
  const html = renderToStaticMarkup(screen);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|\[object/);
  return html;
}

for (const work of catalog) {
  test(`${work.title}: すべての工程と完成の画面を表示できる`, () => {
    const { steps } = modelOf(work);
    [...steps.keys(), steps.length, 999].forEach(step => {
      const html = render(<WorkPage work={work} step={step} savedIds={[]} onToggleSaved={nothing}/>);
      if (step < steps.length) assert.ok(html.includes(steps[step].instruction));
      else assert.ok(html.includes('できあがり'));
    });
  });
}

test('完成の画面には、進むボタンを置かない', () => {
  const work = catalog[0];
  const html = (step: number) => render(<WorkPage work={work} step={step} savedIds={[]} onToggleSaved={nothing}/>);
  const last = modelOf(work).steps.length - 1;
  assert.match(html(0), /aria-disabled="true"[^>]*>(?:(?!<\/button>).)*前へ/);
  assert.match(html(last), /折り終わった/);
  assert.doesNotMatch(html(last + 1), /折り終わった|次の工程へ/);
});

test('公開済みの保存先から、保存した作品を読む', () => {
  const Saved = () => <>{useSavedIds().ids.join()}</>;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => key === 'origami:saved' ? '["crane",null,"fox"]' : null } });
  try { assert.equal(render(<Saved/>), 'crane,fox'); } finally { Reflect.deleteProperty(globalThis, 'localStorage'); }
});

test('しおりの読み上げ名が、保存の状態と合う', () => {
  assert.match(render(<SaveButton title="鶴" saved={false} onToggle={nothing}/>), /aria-pressed="false" aria-label="鶴を保存する"/);
  assert.match(render(<SaveButton title="鶴" saved onToggle={nothing}/>), /aria-pressed="true" aria-label="鶴は保存済み"/);
});

const aiWork: OrigamiWork = {
  id: 'ai-1', title: '試作の作品', category: 'AI作品', difficulty: '中級', time: '約20分', emoji: '', description: '説明です。', paperSize: '15cm角', materials: ['折り紙1枚'],
  steps: [
    { title: '半分に折る', instruction: '谷折りします。', fold: 'valley', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1',
      paperPolygon: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }], creases: [{ id: 'a', start: { x: 0, y: 0 }, end: { x: 1, y: 1 }, fold: 'valley' }] } },
    { title: '図の無い工程', instruction: '形を整えます。', fold: 'reverse' },
  ],
};

test('AIの作品には、折れるか確かめていないことを示す', () => {
  const html = render(<AiWorkPage work={aiWork} saved={false} onToggleSaved={nothing}/>);
  assert.match(html, /折れるかどうかは確かめていません/);
  assert.match(html, /図はありません/);
});

test('AIに案を作らせる画面では、合言葉を伏せ字で受け取り、未検証だと断る', () => {
  const html = render(<Studio onCreate={nothing}/>);
  assert.match(html, /合言葉<input type="password"/);
  assert.match(html, /未検証の構成案です/);
});

test('座標の欠けたAIの作品でも、文は表示できる', () => {
  for (const geometry of [{}, { paperPolygon: [null], creases: [] }, { paperPolygon: [], creases: [{}] }]) {
    const broken = { ...aiWork, steps: [{ ...aiWork.steps[0], geometry }] } as unknown as OrigamiWork;
    assert.match(render(<AiWorkPage work={broken} saved onToggleSaved={nothing}/>), /図はありません[\s\S]*谷折りします/);
  }
});

test('一覧に作品が並び、見つからないときは戻し方を示す', () => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { matchMedia: () => ({ matches: true }) } });
  try {
    const library = (filter: Partial<typeof NO_FILTER>, aiWorks: OrigamiWork[] = []) =>
      render(<Library filter={{ ...NO_FILTER, ...filter }} onFilter={nothing} aiWorks={aiWorks} savedIds={[]} onToggleSaved={nothing}/>);
    assert.ok(catalog.every(work => library({}).includes(`card-${work.id}`)));
    assert.doesNotMatch(library({}), /AI作品/);
    assert.match(library({}, [aiWork]), /試作の作品/);
    assert.match(library({ query: 'どこにも無い言葉' }), /条件に合う作品がありません[\s\S]*すべての作品を見る/);
    assert.match(library({ onlySaved: true }), /まだ保存した作品がありません/);
  } finally { Reflect.deleteProperty(globalThis, 'window'); }
});
