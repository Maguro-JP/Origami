import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Bookmark, Languages } from 'lucide-react';
import { findWork } from './catalog';
import AiWorkPage from './components/AiWorkPage';
import Library from './components/Library';
import WorkPage from './components/WorkPage';
import { LanguageContext, workText } from './i18n';
import { isLanguage, LANGUAGES, readLanguage, saveLanguage } from './i18n/languages';
import { MESSAGES } from './i18n/messages';
import { LIBRARY, parseRoute, useHash } from './route';
import { NO_FILTER } from './search';
import { readAiWorks, useSavedIds } from './storage';

export default function App() {
  const [language, setLanguage] = useState(readLanguage);
  const t = MESSAGES[language];
  const hash = useHash();
  const route = useMemo(() => parseRoute(hash), [hash]);
  const { ids: savedIds, toggle } = useSavedIds();
  const [aiWorks] = useState(readAiWorks);
  // 作品を見た後に一覧へ戻っても、しぼり込みと位置を保つ。
  const [filter, setFilter] = useState(NO_FILTER);
  const listPosition = useRef(0);

  const workId = route.page === 'work' ? route.id : null;
  const work = workId ? findWork(workId) : undefined;
  const aiWork = workId && !work ? aiWorks.find(item => item.id === workId) : undefined;
  const shown = work ?? aiWork;
  const title = shown && workText(shown, language).title;
  useEffect(() => {
    document.title = title ? `${t.pageTitle(title)} | ${t.site}` : t.site;
    document.documentElement.lang = language;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.siteDescription);
  }, [title, t, language]);

  const lastWork = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (workId) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      lastWork.current = workId;
      return;
    }
    window.scrollTo({ top: listPosition.current, behavior: 'instant' });
    if (lastWork.current) document.getElementById(`card-${lastWork.current}`)?.focus({ preventScroll: true });
    const remember = () => { listPosition.current = window.scrollY; };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [workId]);
  useEffect(() => { window.history.scrollRestoration = 'manual'; }, []);

  const showSaved = () => {
    setFilter({ ...NO_FILTER, onlySaved: true });
    if (workId) window.location.hash = LIBRARY;
    // 一覧に切り替わった後で、作品の並びまで移る。
    setTimeout(() => document.getElementById('works')?.scrollIntoView());
  };
  const showTop = (event: MouseEvent) => {
    // 新しいタブで開くときは、いまのタブをそのままにする。
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    listPosition.current = 0;
    lastWork.current = null;
    if (!workId) window.scrollTo(0, 0);
  };

  return <LanguageContext.Provider value={language}>
    <header className="site-head"><div className="wrap">
      <a className="brand" href={LIBRARY} onClick={showTop}>
        <svg viewBox="0 0 32 32" aria-hidden><path d="M2 30 2 8 24 30Z" fill="#cf3216"/><path d="M2 8 24 30 30 2Z" fill="#f58a1f"/><path d="M2 8 13 19 30 2Z" fill="#1b1714"/></svg>
        <b>Origami</b><span>{t.tagline}</span>
      </a>
      <div className="head-tools">
        <label className="head-language"><Languages/>
          <select aria-label={t.language} value={language} onChange={event => {
            if (!isLanguage(event.target.value)) return;
            setLanguage(event.target.value);
            saveLanguage(event.target.value);
          }}>{Object.entries(LANGUAGES).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}</select>
        </label>
        <button type="button" className="head-saved" aria-label={`${t.savedWorks} ${savedIds.length}`} onClick={showSaved}><Bookmark/><span>{t.savedWorks}</span><b>{savedIds.length}</b></button>
      </div>
    </div></header>
    <main>
      {work && route.page === 'work' ? <WorkPage key={work.id} work={work} step={route.step} savedIds={savedIds} onToggleSaved={toggle}/>
        : aiWork ? <AiWorkPage work={aiWork} saved={savedIds.includes(aiWork.id)} onToggleSaved={() => toggle(aiWork.id)}/>
          : workId ? <div className="wrap empty not-found"><h1>{t.notFound}</h1><p>{t.notFoundHelp}</p><a className="button" href={LIBRARY}>{t.toLibrary}</a></div>
            : <Library filter={filter} onFilter={setFilter} aiWorks={aiWorks} savedIds={savedIds} onToggleSaved={toggle}/>}
    </main>
    <footer className="site-foot"><div className="wrap"><p>{t.site}</p></div></footer>
  </LanguageContext.Provider>;
}
