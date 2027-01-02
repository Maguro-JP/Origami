import { useEffect } from 'react';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { modelOf, relatedWorks } from '../catalog';
import { lookUp, stepTexts, useLanguage, useMessages, workText } from '../i18n';
import type { CatalogWork } from '../origamiTypes';
import { LIBRARY, replaceRoute, workHref } from '../route';
import FoldingMovie from './FoldingMovie';
import SaveButton from './SaveButton';
import StepGuide, { focusStepTitle, StepSheet } from './StepGuide';
import WorkCard from './WorkCard';

const showGuide = (behavior: ScrollBehavior = 'auto') => document.getElementById('guide')?.scrollIntoView({ block: 'start', behavior });

type Props = { work: CatalogWork; step: number; savedIds: string[]; onToggleSaved: (id: string) => void };

export default function WorkPage({ work, step, savedIds, onToggleSaved }: Props) {
  const t = useMessages();
  const language = useLanguage();
  const text = workText(work, language);
  const model = modelOf(work);
  const index = Math.min(step, model.steps.length);
  const move = (next: number) => replaceRoute(workHref(work.id, next));
  // 工程の番号が付いたURLで開いたときは、折り方から見せる。
  useEffect(() => { if (step > 0) showGuide('instant'); }, [work.id]);

  return <article className="work">
    <div className="wrap">
      <a className="back" href={LIBRARY}><ArrowLeft/>{t.library}</a>
      <div className="work-head">
        <div className="work-copy">
          <h1>{text.title}</h1>
          <p className="lead">{text.description}</p>
          <div className="actions">
            <button type="button" className="button primary" onClick={() => { showGuide(); focusStepTitle(); }}>{t.startFolding}<ArrowDown/></button>
            <SaveButton wide title={text.title} saved={savedIds.includes(work.id)} onToggle={() => onToggleSaved(work.id)}/>
          </div>
          <dl className="facts">
            <div><dt>{t.category}</dt><dd>{t.categories[work.category]}</dd></div>
            <div><dt>{t.difficulty}</dt><dd>{lookUp(t.difficulties, work.difficulty)}</dd></div>
            <div><dt>{t.time}</dt><dd>{text.time}</dd></div>
            <div><dt>{t.steps}</dt><dd>{model.steps.length}</dd></div>
            <div className="fact-wide"><dt>{t.paperSize}</dt><dd>{text.paperSize}</dd></div>
            <div className="fact-wide"><dt>{t.materials}</dt><dd><ul>{text.materials.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
          </dl>
        </div>
        <FoldingMovie key={work.id} model={model} colors={work.colors} title={text.title} stepTitles={stepTexts(work, language).map(step => step.title)}/>
      </div>
    </div>

    <StepGuide work={work} index={index} onMove={move}/>

    <section className="wrap section" aria-labelledby="sheet-title">
      <h2 id="sheet-title">{t.allSteps}</h2>
      <StepSheet work={work} index={index} onMove={next => { move(next); showGuide(); focusStepTitle(); }}/>
    </section>
    <section className="wrap section" aria-labelledby="related-title">
      <h2 id="related-title">{t.related}</h2>
      <div className="cards">{relatedWorks(work).map(other =>
        <WorkCard key={other.id} work={other} saved={savedIds.includes(other.id)} onToggleSaved={() => onToggleSaved(other.id)}/>)}</div>
    </section>
  </article>;
}
