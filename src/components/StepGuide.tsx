import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Pencil, RefreshCcw, Repeat2, RotateCw, Wind } from 'lucide-react';
import { modelOf } from '../catalog';
import { drawAfter, drawBefore } from '../folding/model';
import type { NoteKind } from '../folding/model';
import { lookUp, stepTexts, useLanguage, useMessages, workText } from '../i18n';
import type { CatalogWork } from '../origamiTypes';
import { LIBRARY } from '../route';
import PaperDrawing from './PaperDrawing';
import StepStage from './StepStage';

const NOTE_ICONS: Record<NoteKind, typeof Wind> = { flip: RefreshCcw, rotate: RotateCw, inflate: Wind, repeat: Repeat2, draw: Pencil };

/** 焦点を、いま表示している工程の題名へ移す。画面が描き変わるのを待ってから移す。 */
export const focusStepTitle = () => requestAnimationFrame(() => document.getElementById('step-title')?.focus({ preventScroll: true }));

type Props = {
  work: CatalogWork;
  /** 0 から始まる工程の番号。工程の数と同じなら、完成の画面を表す。 */
  index: number;
  onMove: (index: number) => void;
};

export default function StepGuide({ work, index, onMove }: Props) {
  const t = useMessages();
  const language = useLanguage();
  const { title } = workText(work, language);
  const texts = stepTexts(work, language);
  const { steps, finish } = modelOf(work);
  const guide = useRef<HTMLElement>(null);
  const step = steps[index];
  const text = texts[index];
  const isLast = index === steps.length - 1;
  const move = (next: number) => {
    const focused = document.activeElement;
    onMove(Math.min(steps.length, Math.max(0, next)));
    // 図の上端が画面の外にあるときだけ、見える位置まで戻す。
    if (guide.current && guide.current.getBoundingClientRect().top < 0) guide.current.scrollIntoView({ block: 'start' });
    // 押したボタンが工程とともに消えると、キーボードの操作がページの先頭へ戻ってしまう。
    requestAnimationFrame(() => { if (focused && !focused.isConnected) focusStepTitle(); });
  };

  const latest = useRef(move);
  latest.current = move;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
      if (typing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      // 図が見えていないときに押しても、知らないうちに工程が進まないようにする。
      const place = guide.current?.getBoundingClientRect();
      if (!place || place.bottom < 120 || place.top > window.innerHeight - 120) return;
      if (event.key === 'ArrowRight') latest.current(index + 1);
      if (event.key === 'ArrowLeft') latest.current(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index]);

  // 図・説明と同じ枠の中に置く。狭い画面では、枠を見ている間だけ下端に留まる。
  const nav = <div className="guide-nav">
    <button type="button" className="button" aria-disabled={index === 0 || undefined} onClick={() => move(index - 1)}><ArrowLeft/>{t.previous}</button>
    {/* 完成の画面では、ここに何も置かない。続けて押したときに、別の操作が動くのを防ぐ。 */}
    {step && <button type="button" className="button primary" onClick={() => move(index + 1)}>{isLast ? t.finishFolding : t.next}<ArrowRight/></button>}
  </div>;

  return <section className="guide" id="guide" ref={guide} aria-labelledby="guide-title">
    <div className="wrap">
      <div className="guide-head">
        <h2 id="guide-title">{t.howToFold}</h2>
        <ol className="track">
          {texts.map((item, i) => <li key={i}>
            <button type="button" aria-label={t.stepName(i + 1, item.title)} aria-current={i === index ? 'step' : undefined} data-done={i < index || undefined} onClick={() => move(i)}/>
          </li>)}
        </ol>
        <p className="guide-count">{step ? <><b>{index + 1}</b> / {steps.length}</> : t.finished}</p>
      </div>

      {step ? <div className="guide-body">
        <StepStage key={index} step={step} finish={isLast ? finish : undefined} colors={work.colors} label={t.stepDiagram(index + 1, text.title)}/>
        <div className="guide-text">
          <div aria-live="polite">
            <h3 id="step-title" tabIndex={-1}>{text.title}</h3>
            <p>{text.instruction}</p>
          </div>
          <ul className="notes">{step.marks.flatMap((mark, i) => {
            if (mark.type !== 'note') return [];
            const Icon = NOTE_ICONS[mark.kind];
            return [<li key={i}><Icon/>{lookUp(t.notes, mark.text)}</li>];
          })}</ul>
          <figure className="after">
            <PaperDrawing drawing={isLast ? finish.drawing : drawAfter(step)} marks={isLast ? finish.marks : undefined} focus={isLast ? undefined : step.focus}
              colors={work.colors} label={isLast ? t.finishedPicture(title) : t.afterStep(index + 1)}/>
            <figcaption>{isLast ? t.doneWhen : t.nextWhen}</figcaption>
          </figure>
        </div>
        {nav}
      </div> : <div className="guide-body guide-done">
        <div className="stage"><PaperDrawing drawing={finish.drawing} marks={finish.marks} colors={work.colors} label={t.finishedPicture(title)}/></div>
        <div className="guide-text" aria-live="polite">
          <h3 id="step-title" tabIndex={-1}>{t.done}</h3>
          <p>{t.doneText(title)}</p>
          <p className="actions">
            <a className="button primary" href={LIBRARY}>{t.toLibrary}</a>
            <button type="button" className="button" onClick={() => move(0)}>{t.startAgain}</button>
          </p>
        </div>
        {nav}
      </div>}
    </div>
  </section>;
}

/** 全工程を並べた表。選ぶと、その工程へ移る。 */
export function StepSheet({ work, index, onMove }: Props) {
  const { steps } = modelOf(work);
  const texts = stepTexts(work, useLanguage());
  return <ol className="sheet">{steps.map((step, i) => <li key={i}>
    <button type="button" aria-current={i === index ? 'step' : undefined} onClick={() => onMove(i)}>
      <PaperDrawing drawing={drawBefore(step)} marks={step.marks} focus={step.focus} colors={work.colors}/>
      <span><b>{i + 1}</b>{texts[i].title}</span>
    </button>
  </li>)}</ol>;
}
