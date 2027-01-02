import { useRef } from 'react';
import { modelOf } from '../catalog';
import { useInView } from '../hooks/useTicker';
import { lookUp, useLanguage, useMessages, workText } from '../i18n';
import type { CatalogWork, OrigamiWork } from '../origamiTypes';
import { workHref } from '../route';
import PaperDrawing from './PaperDrawing';
import SaveButton from './SaveButton';

/** 完成図。画面に近づいてから計算し、一覧を開いた直後の待ち時間を減らす。 */
function Picture({ work }: { work: CatalogWork }) {
  const panel = useRef<HTMLSpanElement>(null);
  const near = useInView(panel, { margin: '400px', once: true });
  const finish = near ? modelOf(work).finish : null;
  return <span className="card-picture" ref={panel}>{finish && <PaperDrawing drawing={finish.drawing} marks={finish.marks} colors={work.colors}/>}</span>;
}

type Props = { work: CatalogWork | OrigamiWork; saved: boolean; onToggleSaved: () => void };

export default function WorkCard({ work, saved, onToggleSaved }: Props) {
  const t = useMessages();
  const { title, time } = workText(work, useLanguage());
  return <article className="card">
    <a href={workHref(work.id)} id={`card-${work.id}`}>
      {'recipe' in work ? <Picture work={work}/> : <span className="card-picture card-picture-empty">{t.noPicture}</span>}
      <h3>{title}</h3>
      <p><span>{lookUp(t.difficulties, work.difficulty)}</span><span>{time}</span></p>
    </a>
    <SaveButton title={title} saved={saved} onToggle={onToggleSaved}/>
  </article>;
}
