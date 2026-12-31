import { useRef } from 'react';
import { modelOf } from '../catalog';
import { useInView } from '../hooks/useTicker';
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
  return <article className="card">
    <a href={workHref(work.id)} id={`card-${work.id}`}>
      {'recipe' in work ? <Picture work={work}/> : <span className="card-picture card-picture-empty">完成図なし</span>}
      <h3>{work.title}</h3>
      <p><span>{work.difficulty}</span><span>{work.time}</span></p>
    </a>
    <SaveButton title={work.title} saved={saved} onToggle={onToggleSaved}/>
  </article>;
}
