import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Pencil, RefreshCcw, Repeat2, RotateCw, Wind } from 'lucide-react';
import { modelOf } from '../catalog';
import { drawAfter, drawBefore } from '../folding/model';
import type { NoteKind } from '../folding/model';
import type { CatalogWork } from '../origamiTypes';
import { LIBRARY } from '../route';
import PaperDrawing from './PaperDrawing';
import StepStage from './StepStage';

const NOTE_ICONS: Record<NoteKind, typeof Wind> = { flip: RefreshCcw, rotate: RotateCw, inflate: Wind, repeat: Repeat2, draw: Pencil };

type Props = {
  work: CatalogWork;
  /** 0 から始まる工程の番号。工程の数と同じなら、完成の画面を表す。 */
  index: number;
  onMove: (index: number) => void;
};

export default function StepGuide({ work, index, onMove }: Props) {
  const { steps, finish } = modelOf(work);
  const guide = useRef<HTMLElement>(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const move = (next: number) => {
    onMove(Math.min(steps.length, Math.max(0, next)));
    // 図の上端が画面の外にあるときだけ、見える位置まで戻す。
    if (guide.current && guide.current.getBoundingClientRect().top < 0) guide.current.scrollIntoView({ block: 'start' });
  };

  const latest = useRef(move);
  latest.current = move;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
      if (typing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowRight') latest.current(index + 1);
      if (event.key === 'ArrowLeft') latest.current(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index]);

  // 図・説明と同じ枠の中に置く。狭い画面では、枠を見ている間だけ下端に留まる。
  const nav = <div className="guide-nav">
    <button type="button" className="button" disabled={index === 0} onClick={() => move(index - 1)}><ArrowLeft/>前へ</button>
    {step
      ? <button type="button" className="button primary" onClick={() => move(index + 1)}>{isLast ? '折り終わった' : '次の工程へ'}<ArrowRight/></button>
      : <button type="button" className="button primary" onClick={() => move(0)}>もう一度、最初から</button>}
  </div>;

  return <section className="guide" id="guide" ref={guide} aria-labelledby="guide-title">
    <div className="wrap">
      <div className="guide-head">
        <h2 id="guide-title">折り方</h2>
        <ol className="track">
          {steps.map((item, i) => <li key={i}>
            <button type="button" aria-label={`工程${i + 1} ${item.title}`} aria-current={i === index ? 'step' : undefined} data-done={i < index || undefined} onClick={() => move(i)}/>
          </li>)}
        </ol>
        <p className="guide-count">{step ? <><b>{index + 1}</b> / {steps.length}</> : '完成'}</p>
      </div>

      {step ? <div className="guide-body">
        <StepStage key={index} step={step} finish={isLast ? finish : undefined} colors={work.colors} label={`工程${index + 1}の図。${step.title}`}/>
        <div className="guide-text">
          <div aria-live="polite">
            <h3>{step.title}</h3>
            <p>{step.instruction}</p>
          </div>
          <ul className="notes">{step.marks.flatMap((mark, i) => {
            if (mark.type !== 'note') return [];
            const Icon = NOTE_ICONS[mark.kind];
            return [<li key={i}><Icon/>{mark.text}</li>];
          })}</ul>
          <figure className="after">
            <PaperDrawing drawing={isLast ? finish.drawing : drawAfter(step)} marks={isLast ? finish.marks : undefined} focus={isLast ? undefined : step.focus}
              colors={work.colors} label={isLast ? `${work.title}の完成図` : `工程${index + 1}を終えた後の形`}/>
            <figcaption>{isLast ? 'この形になれば、完成です' : 'この形になれば、次へ進みます'}</figcaption>
          </figure>
        </div>
        {nav}
      </div> : <div className="guide-body guide-done">
        <div className="stage"><PaperDrawing drawing={finish.drawing} marks={finish.marks} colors={work.colors} label={`${work.title}の完成図`}/></div>
        <div className="guide-text" aria-live="polite">
          <h3>できあがり</h3>
          <p>{work.title}が完成しました。形が違うときは、違いが出た工程まで戻って見比べてください。</p>
          <p><a className="button" href={LIBRARY}>作品一覧へ</a></p>
        </div>
        {nav}
      </div>}
    </div>
  </section>;
}

/** 全工程を並べた表。選ぶと、その工程へ移る。 */
export function StepSheet({ work, index, onMove }: Props) {
  const { steps } = modelOf(work);
  return <ol className="sheet">{steps.map((step, i) => <li key={i}>
    <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => onMove(i)}>
      <PaperDrawing drawing={drawBefore(step)} marks={step.marks} focus={step.focus} colors={work.colors}/>
      <span><b>{i + 1}</b>{step.title}</span>
    </button>
  </li>)}</ol>;
}
