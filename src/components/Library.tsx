import { useMemo } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { catalog, categories, findWork, modelOf } from '../catalog';
import type { OrigamiWork } from '../origamiTypes';
import { workHref } from '../route';
import { NO_FILTER, searchWorks } from '../search';
import type { Filter } from '../search';
import FoldingMovie from './FoldingMovie';
import WorkCard from './WorkCard';

const AI_CATEGORY = 'AI作品';

type Props = {
  filter: Filter; onFilter: (filter: Filter) => void;
  aiWorks: OrigamiWork[]; savedIds: string[]; onToggleSaved: (id: string) => void;
};

export default function Library({ filter, onFilter, aiWorks, savedIds, onToggleSaved }: Props) {
  const works = useMemo(() => [...catalog, ...aiWorks], [aiWorks]);
  const found = searchWorks(works, filter, savedIds);
  const crane = findWork('crane')!;
  const set = (change: Partial<Filter>) => onFilter({ ...filter, ...change });
  const filtered = !!(filter.query || filter.category || filter.onlySaved);

  return <>
    <section className="hero">
      <div className="wrap">
        <div className="hero-copy">
          <h1>一枚の紙から、<br/><em>物語</em>がはじまる。</h1>
          <p>{catalog.length}の作品を、折る動きのついた図で案内します。<br/>紙を一枚用意して、折ってみませんか。</p>
          <div className="actions">
            <a className="button primary" href={workHref(crane.id)}>鶴を折ってみる<ArrowRight/></a>
            <button type="button" className="button" onClick={() => document.getElementById('works')?.scrollIntoView()}>作品をさがす</button>
          </div>
        </div>
        <FoldingMovie loop model={modelOf(crane)} colors={crane.colors} title={crane.title}/>
      </div>
    </section>

    <section className="wrap section" id="works" aria-labelledby="works-title">
      <div className="section-head"><h2 id="works-title">作品をさがす</h2><p aria-live="polite">{found.length}作品</p></div>
      <div className="search">
        <Search/>
        <input type="search" value={filter.query} aria-label="作品名やキーワード" placeholder="作品名やキーワード（例: つる、箱）" onChange={event => set({ query: event.target.value })}/>
        {filter.query && <button type="button" aria-label="検索の文字を消す" onClick={() => set({ query: '' })}><X/></button>}
      </div>
      <div className="chips" role="group" aria-label="しぼり込み">
        {['', ...categories, ...(aiWorks.length ? [AI_CATEGORY] : [])].map(name =>
          <button type="button" key={name} aria-pressed={filter.category === name} onClick={() => set({ category: name })}>{name || 'すべて'}</button>)}
        <button type="button" className="chip-saved" aria-pressed={filter.onlySaved} onClick={() => set({ onlySaved: !filter.onlySaved })}>保存した作品</button>
      </div>
      <div className="cards">{found.map(work => <WorkCard key={work.id} work={work} saved={savedIds.includes(work.id)} onToggleSaved={() => onToggleSaved(work.id)}/>)}</div>
      {!found.length && <div className="empty">
        <p>{filter.onlySaved && !savedIds.length ? 'まだ保存した作品がありません。作品の右上にあるしおりの印を押すと、ここに集まります。' : '条件に合う作品がありません。'}</p>
        {filtered && <button type="button" className="button" onClick={() => onFilter(NO_FILTER)}>すべての作品を見る</button>}
      </div>}
    </section>
  </>;
}
