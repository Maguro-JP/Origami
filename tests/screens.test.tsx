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
import { LanguageContext, lookUp, stepTexts, workText } from '../src/i18n';
import { MESSAGES } from '../src/i18n/messages';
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

const JAPANESE = /[ぁ-んァ-ヶ一-龠々ー。、「」]/;
const inEnglish = (screen: ReactElement) => render(<LanguageContext.Provider value="en">{screen}</LanguageContext.Provider>);

for (const work of catalog) {
  test(`${work.title}: 英語の文がそろい、英語の画面に日本語が残らない`, () => {
    const { steps } = modelOf(work);
    const texts = stepTexts(work, 'en');
    assert.notEqual(workText(work, 'en').title, work.title);
    assert.equal(texts.length, steps.length);
    assert.equal(workText(work, 'en').materials.length, work.materials.length);
    for (const { title, instruction } of texts) assert.ok(title.length <= 48 && /[.!)]$/.test(instruction), `${title}: ${instruction}`);
    for (const step of steps) for (const mark of step.marks) if (mark.type === 'note') assert.doesNotMatch(lookUp(MESSAGES.en.notes, mark.text), JAPANESE);
    for (const step of [...steps.keys(), steps.length]) {
      const html = inEnglish(<WorkPage work={work} step={step} savedIds={[]} onToggleSaved={nothing}/>);
      assert.doesNotMatch(html, JAPANESE);
      if (step === steps.length) assert.match(html, /All done!/);
    }
  });

  test(`${work.title}: 英語の文の数字が、日本語と合う`, () => {
    // 寸法と枚数を訳し間違えると、折れない紙を用意させてしまう。
    const sizes = (text: string) => (text.normalize('NFKC').match(/\d+(?:\.\d+)?(?= ?(?:cm|mm|分(?!の)|min))/g) ?? []).sort();
    const english = workText(work, 'en');
    assert.deepEqual(sizes(english.time), sizes(work.time));
    assert.deepEqual(sizes(english.paperSize), sizes(work.paperSize));
    stepTexts(work, 'en').forEach((text, i) => assert.deepEqual(sizes(text.instruction), sizes(modelOf(work).steps[i].instruction), text.title));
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

test('英語の画面でも、AIの作品が未確認だと示し、作ったときの文はそのまま出す', () => {
  const html = inEnglish(<AiWorkPage work={aiWork} saved={false} onToggleSaved={nothing}/>);
  assert.match(html, /No one has checked whether it can actually be folded/);
  assert.match(html, /試作の作品/);
  assert.match(html, /Medium/);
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
    const english = inEnglish(<Library filter={NO_FILTER} onFilter={nothing} aiWorks={[]} savedIds={[]} onToggleSaved={nothing}/>);
    assert.doesNotMatch(english, JAPANESE);
    assert.match(english, /Traditional Crane[\s\S]*Medium/);
    assert.match(library({ onlySaved: true }), /まだ保存した作品がありません/);
  } finally { Reflect.deleteProperty(globalThis, 'window'); }
});
