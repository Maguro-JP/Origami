import { useEffect } from 'react';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { modelOf, relatedWorks } from '../catalog';
import type { CatalogWork } from '../origamiTypes';
import { LIBRARY, replaceRoute, workHref } from '../route';
import FoldingMovie from './FoldingMovie';
import SaveButton from './SaveButton';
import StepGuide, { focusStepTitle, StepSheet } from './StepGuide';
import WorkCard from './WorkCard';

const showGuide = (behavior: ScrollBehavior = 'auto') => document.getElementById('guide')?.scrollIntoView({ block: 'start', behavior });

type Props = { work: CatalogWork; step: number; savedIds: string[]; onToggleSaved: (id: string) => void };

export default function WorkPage({ work, step, savedIds, onToggleSaved }: Props) {
  const model = modelOf(work);
  const index = Math.min(step, model.steps.length);
  const move = (next: number) => replaceRoute(workHref(work.id, next));
  // 工程の番号が付いたURLで開いたときは、折り方から見せる。
  useEffect(() => { if (step > 0) showGuide('instant'); }, [work.id]);

  return <article className="work">
    <div className="wrap">
      <a className="back" href={LIBRARY}><ArrowLeft/>作品一覧</a>
      <div className="work-head">
        <div className="work-copy">
          <h1>{work.title}</h1>
          <p className="lead">{work.description}</p>
          <div className="actions">
            <button type="button" className="button primary" onClick={() => { showGuide(); focusStepTitle(); }}>折り始める<ArrowDown/></button>
            <SaveButton wide title={work.title} saved={savedIds.includes(work.id)} onToggle={() => onToggleSaved(work.id)}/>
          </div>
          <dl className="facts">
            <div><dt>分類</dt><dd>{work.category}</dd></div>
            <div><dt>難しさ</dt><dd>{work.difficulty}</dd></div>
            <div><dt>時間の目安</dt><dd>{work.time}</dd></div>
            <div><dt>工程</dt><dd>{model.steps.length}</dd></div>
            <div className="fact-wide"><dt>紙の大きさ</dt><dd>{work.paperSize}</dd></div>
            <div className="fact-wide"><dt>用意するもの</dt><dd><ul>{work.materials.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
          </dl>
        </div>
        <FoldingMovie key={work.id} model={model} colors={work.colors} title={work.title}/>
      </div>
    </div>

    <StepGuide work={work} index={index} onMove={move}/>

    <section className="wrap section" aria-labelledby="sheet-title">
      <h2 id="sheet-title">全工程を見る</h2>
      <StepSheet work={work} index={index} onMove={next => { move(next); showGuide(); focusStepTitle(); }}/>
    </section>
    <section className="wrap section" aria-labelledby="related-title">
      <h2 id="related-title">次に折るなら</h2>
      <div className="cards">{relatedWorks(work).map(other =>
        <WorkCard key={other.id} work={other} saved={savedIds.includes(other.id)} onToggleSaved={() => onToggleSaved(other.id)}/>)}</div>
    </section>
  </article>;
}
