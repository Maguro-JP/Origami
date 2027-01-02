import { ArrowLeft } from 'lucide-react';
import { lookUp, useMessages } from '../i18n';
import type { OrigamiWork, Point2D, StepGeometry } from '../origamiTypes';
import { LIBRARY } from '../route';
import { MARK_COLORS } from './PaperDrawing';
import SaveButton from './SaveButton';

/** AI が返した座標をそのまま描く。折れるかどうかは確かめていない。 */
function GeometryDiagram({ geometry, label }: { geometry: StepGeometry; label: string }) {
  const at = ({ x, y }: { x: number; y: number }) => `${10 + x * 180},${10 + y * 180}`;
  return <svg viewBox="0 0 200 200" role="img" aria-label={label}>
    <polygon points={geometry.paperPolygon.map(at).join(' ')} fill="#fffdf8" stroke="#2b2622"/>
    {geometry.creases.map(({ id, start, end, fold }) => <path key={id} d={`M${at(start)} L${at(end)}`}
      stroke={fold === 'mountain' ? MARK_COLORS.mountain : MARK_COLORS.valley} strokeWidth="1.8" strokeDasharray={fold === 'mountain' ? '8 3 1.4 3' : '6 3.6'}/>)}
  </svg>;
}

const isPoint = (point?: Point2D | null) => Number.isFinite(point?.x) && Number.isFinite(point?.y);
/** 図の座標が欠けている工程は、文だけを出す。 */
const canDraw = (geometry?: StepGeometry | null): geometry is StepGeometry => Array.isArray(geometry?.paperPolygon) && geometry.paperPolygon.every(isPoint)
  && Array.isArray(geometry.creases) && geometry.creases.every(crease => isPoint(crease?.start) && isPoint(crease?.end));

type Props = { work: OrigamiWork; saved: boolean; onToggleSaved: () => void };

/** 以前に AI で作り、このブラウザーに保存した作品。 */
export default function AiWorkPage({ work, saved, onToggleSaved }: Props) {
  const t = useMessages();
  return <article className="work ai-work wrap">
    <a className="back" href={LIBRARY}><ArrowLeft/>{t.library}</a>
    <div className="work-copy">
      <h1>{work.title}</h1>
      <p className="lead">{work.description}</p>
      <p className="notice">{t.aiNotice}</p>
      <div className="actions"><SaveButton wide title={work.title} saved={saved} onToggle={onToggleSaved}/></div>
      <dl className="facts">
        <div><dt>{t.difficulty}</dt><dd>{lookUp(t.difficulties, work.difficulty)}</dd></div>
        <div><dt>{t.time}</dt><dd>{work.time}</dd></div>
        <div className="fact-wide"><dt>{t.paperSize}</dt><dd>{work.paperSize}</dd></div>
        <div className="fact-wide"><dt>{t.materials}</dt><dd><ul>{work.materials.map((item, i) => <li key={i}>{item}</li>)}</ul></dd></div>
      </dl>
    </div>
    <section className="section" aria-labelledby="ai-steps">
      <h2 id="ai-steps">{t.aiSteps}</h2>
      <ol className="ai-steps">{work.steps.map((step, i) => <li key={i}>
        {canDraw(step.geometry) ? <div className="ai-figure"><GeometryDiagram geometry={step.geometry} label={t.aiDiagram(i + 1)}/></div>
          : <div className="ai-figure ai-figure-empty">{t.noDiagram}</div>}
        <div><h3><b>{i + 1}</b>{step.title}</h3><p>{step.instruction}</p><small>{t.folds[step.fold]}</small></div>
      </li>)}</ol>
    </section>
  </article>;
}
