import { useMemo } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { catalog, categories, findWork, modelOf } from '../catalog';
import { lookUp, stepTexts, useLanguage, useMessages, workText } from '../i18n';
import type { OrigamiWork } from '../origamiTypes';
import { workHref } from '../route';
import { NO_FILTER, searchWorks } from '../search';
import type { Filter } from '../search';
import FoldingMovie from './FoldingMovie';
import WorkCard from './WorkCard';

/** 保存済みの AI 作品に入っている分類の値。画面には、言語ごとの名前を出す。 */
const AI_CATEGORY = 'AI作品';

type Props = {
  filter: Filter; onFilter: (filter: Filter) => void;
  aiWorks: OrigamiWork[]; savedIds: string[]; onToggleSaved: (id: string) => void;
};

export default function Library({ filter, onFilter, aiWorks, savedIds, onToggleSaved }: Props) {
  const t = useMessages();
  const language = useLanguage();
  const works = useMemo(() => [...catalog, ...aiWorks], [aiWorks]);
  const found = searchWorks(works, filter, savedIds);
  const crane = findWork('crane')!;
  const set = (change: Partial<Filter>) => onFilter({ ...filter, ...change });
  const filtered = !!(filter.query || filter.category || filter.onlySaved);

  return <>
    <section className="hero">
      <div className="wrap">
        <div className="hero-copy">
          <h1>{t.heroTitle}</h1>
          <p>{t.heroLead(catalog.length)}</p>
          <div className="actions">
            <a className="button primary" href={workHref(crane.id)}>{t.foldCrane}<ArrowRight/></a>
            <button type="button" className="button" onClick={() => document.getElementById('works')?.scrollIntoView()}>{t.findWorks}</button>
          </div>
        </div>
        <FoldingMovie loop model={modelOf(crane)} colors={crane.colors} title={workText(crane, language).title} stepTitles={stepTexts(crane, language).map(step => step.title)}/>
      </div>
    </section>

    <section className="wrap section" id="works" aria-labelledby="works-title">
      <div className="section-head"><h2 id="works-title">{t.findWorks}</h2><p aria-live="polite">{t.workCount(found.length)}</p></div>
      <div className="search">
        <Search/>
        <input type="search" value={filter.query} aria-label={t.searchLabel} placeholder={t.searchExample} onChange={event => set({ query: event.target.value })}/>
        {filter.query && <button type="button" aria-label={t.clearSearch} onClick={() => set({ query: '' })}><X/></button>}
      </div>
      <div className="chips" role="group" aria-label={t.filters}>
        {['', ...categories, ...(aiWorks.length ? [AI_CATEGORY] : [])].map(name =>
          <button type="button" key={name} aria-pressed={filter.category === name} onClick={() => set({ category: name })}>{name ? lookUp({ ...t.categories, [AI_CATEGORY]: t.aiWorks }, name) : t.all}</button>)}
        <button type="button" className="chip-saved" aria-pressed={filter.onlySaved} onClick={() => set({ onlySaved: !filter.onlySaved })}>{t.savedWorks}</button>
      </div>
      <div className="cards">{found.map(work => <WorkCard key={work.id} work={work} saved={savedIds.includes(work.id)} onToggleSaved={() => onToggleSaved(work.id)}/>)}</div>
      {!found.length && <div className="empty">
        <p>{filter.onlySaved && !savedIds.length ? t.nothingSaved : t.nothingFound}</p>
        {filtered && <button type="button" className="button" onClick={() => onFilter(NO_FILTER)}>{t.showAll}</button>}
      </div>}
    </section>
  </>;
}
