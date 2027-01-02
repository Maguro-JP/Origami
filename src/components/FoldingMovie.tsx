import { useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Model } from '../folding/model';
import { movieFrame, movieOf } from '../folding/movie';
import { boxOf } from '../folding/view';
import { useMessages } from '../i18n';
import { prefersReducedMotion, useInView, useTicker } from '../hooks/useTicker';
import { PaperCanvas } from './PaperDrawing';
import type { PaperColors } from './PaperDrawing';

type Props = {
  model: Model; colors: PaperColors; title: string;
  /** 工程の題名。表示する言語のもの。 */
  stepTitles: readonly string[];
  /** 開いたときから動かし、終わったら最初に戻って繰り返す。 */
  loop?: boolean;
};

/** 完成した作品を見せて、最初の1枚から折り上がるまでを再生する。 */
export default function FoldingMovie({ model, colors, title, stepTitles, loop = false }: Props) {
  const t = useMessages();
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage);
  // 動きを減らす設定のときは、自分から動かさない。
  const [playing, setPlaying] = useState(() => loop && !prefersReducedMotion());
  const [time, setTime] = useState<number | null>(playing ? 0 : null);
  const elapsed = useRef(0);
  const started = time !== null;
  const movie = useMemo(() => started ? movieOf(model) : null, [started, model]);

  useTicker(playing && inView && !!movie, seconds => {
    if (!movie) return;
    elapsed.current += seconds;
    // 完成した姿は、少し長めに見せる。
    if (elapsed.current >= movie.seconds + (loop ? 3 : 0)) {
      elapsed.current = 0;
      if (!loop) { setPlaying(false); setTime(null); return; }
    }
    setTime(elapsed.current);
  });
  const toggle = () => {
    if (!started) { elapsed.current = 0; setTime(0); }
    setPlaying(!playing);
  };

  const { finish, steps } = model;
  const done = [{ drawing: finish.drawing, marks: finish.marks }];
  const frame = movie && time !== null ? movieFrame(movie, time) : { step: steps.length, box: boxOf(done), layers: done };
  return <figure className="movie" ref={stage}>
    <PaperCanvas box={frame.box} layers={frame.layers} colors={colors} label={started ? t.foldingMotion(title) : t.finishedPicture(title)}/>
    <figcaption>
      <button type="button" className="movie-toggle" onClick={toggle}>
        {playing ? <Pause/> : <Play/>}
        <span>{playing ? t.pause : started ? t.resume : t.watch}</span>
      </button>
      <span className="movie-step">{frame.step < steps.length ? <><b>{frame.step + 1}</b> / {steps.length}　{stepTitles[frame.step]}</> : <>{title}　{t.finished}</>}</span>
    </figcaption>
  </figure>;
}
