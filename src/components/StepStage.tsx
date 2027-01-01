import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { drawBefore } from '../folding/model';
import type { Finish, Mark, RecordedStep } from '../folding/model';
import { frameAt, motionOf, secondsOf } from '../folding/motion';
import { useTicker } from '../hooks/useTicker';
import { MARK_COLORS, PaperCanvas } from './PaperDrawing';
import type { PaperColors } from './PaperDrawing';

const LINES = {
  valley: { text: '谷折り（手前へ折る）', dash: '6 3.6' },
  mountain: { text: '山折り（後ろへ折る）', dash: '8 3 1.4 3' },
  cut: { text: '切る', dash: undefined },
};
const ARROWS = { behind: '後ろへ折る', crease: '折って、戻す', creaseBehind: '後ろへ折って、戻す', insert: 'すき間に差し込む' };

/** 図に出てくる記号だけの説明。 */
function Legend({ marks }: { marks: Mark[] }) {
  const lines = (['valley', 'mountain', 'cut'] as const).filter(kind => marks.some(m => m.type === 'line' && m.kind === kind));
  const arrows = (['behind', 'crease', 'creaseBehind', 'insert'] as const).filter(kind => marks.some(m => m.type === 'arrow' && m.kind === kind));
  // 記号が無い工程でも場所を取り、工程を進めるボタンの位置が動かないようにする。
  if (!lines.length && !arrows.length) return <div className="legend"/>;
  return <ul className="legend" aria-label="図の記号">
    {lines.map(kind => <li key={kind}>
      <svg viewBox="0 0 34 10" aria-hidden><line x1="1" y1="5" x2="33" y2="5" stroke={MARK_COLORS[kind]} strokeWidth="2" strokeDasharray={LINES[kind].dash}/></svg>{LINES[kind].text}
    </li>)}
    {arrows.map(kind => {
      const behind = kind === 'behind' || kind === 'creaseBehind';
      const [color, fill] = behind ? [MARK_COLORS.mountain, '#fff'] : ['currentColor', 'currentColor'];
      return <li key={kind}>
        <svg viewBox="0 0 34 10" aria-hidden>
          <line x1="4" y1="5" x2="28" y2="5" stroke={color} strokeWidth="1.6" strokeDasharray={kind === 'insert' ? '3 2.4' : undefined}/>
          <path d="M33 5 26 1.5 27.6 5 26 8.5Z" fill={fill} stroke={color}/>
          {(kind === 'crease' || kind === 'creaseBehind') && <path d="M1 5 8 1.5 6.4 5 8 8.5Z" fill={fill} stroke={color}/>}
        </svg>{ARROWS[kind]}
      </li>;
    })}
  </ul>;
}

type Props = { step: RecordedStep; finish?: Finish; colors: PaperColors; label: string };

/** 1つの工程の図。つまみを動かすと、紙が折れていく途中を見られる。工程を変えるときは key で作り直す。 */
export default function StepStage({ step, finish, colors, label }: Props) {
  const { clips, box } = useMemo(() => motionOf(step, finish), [step, finish]);
  const seconds = secondsOf(clips);
  const position = useRef(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const move = (next: number) => { position.current = next; setProgress(next); };

  useTicker(playing, elapsed => {
    const next = Math.min(1, position.current + elapsed / seconds);
    move(next);
    if (next === 1) setPlaying(false);
  });
  const toggle = () => {
    if (!playing && position.current === 1) move(0);
    setPlaying(!playing);
  };

  const layers = progress === 0 ? [{ drawing: drawBefore(step), marks: step.marks }] : frameAt(clips, progress);
  return <div className="stage">
    <PaperCanvas box={box} layers={layers} colors={colors} label={label}/>
    <Legend marks={step.marks}/>
    <div className="stage-controls">{clips.length > 0 ? <>
      <button type="button" className="play" onClick={toggle}>
        {playing ? <Pause/> : progress === 1 ? <RotateCcw/> : <Play/>}{playing ? '止める' : progress === 1 ? 'もう一度' : '動きを見る'}
      </button>
      <input type="range" min={0} max={1000} value={Math.round(progress * 1000)} aria-label="折る動き" aria-valuetext={`${Math.round(progress * 100)}%`}
        style={{ '--done': `${progress * 100}%` } as CSSProperties}
        onChange={event => { setPlaying(false); move(Number(event.target.value) / 1000); }}
        onKeyDown={event => {
          const amount = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[event.key];
          if (!amount) return;
          event.preventDefault();
          setPlaying(false);
          move(Math.min(1, Math.max(0, position.current + amount)));
        }}
        // 指やマウスで動かした後は、矢印キーを工程の移動に使えるようにする。
        onPointerUp={event => event.currentTarget.blur()}/>
    </> : 'この工程には、折る動きがありません'}</div>
  </div>;
}
