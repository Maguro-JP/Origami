import { drawAfter, drawBefore } from './model';
import type { Drawing, Model } from './model';
import { motionOf } from './motion';
import type { Layer } from './motion';
import { boxOf, mixBox } from './view';
import type { Box } from './view';

/** 通しで見る動きの1場面。工程の間は、止まって次の形へ視点を寄せる。 */
type Scene = { step: number; seconds: number; from: Box; to: Box; frame: (time: number) => Layer[] };
export type Movie = { scenes: Scene[]; seconds: number };
export type MovieFrame = { step: number; box: Box; layers: Layer[] };

const HOLD = 0.55;
/** 工程の変わり目。別の紙に替わるときも急に切り替わらないよう、新しい図を重ねてから、前の図を消す。 */
const change = (before: Drawing | undefined, after: Drawing) => (time: number): Layer[] => [
  ...(before && before !== after ? [{ drawing: before, opacity: Math.min(1, Math.max(0, 2 - time * 2.5)) }] : []),
  { drawing: after, opacity: before && before !== after ? Math.min(1, time * 2.5) : 1 },
];

/** 最初の紙から完成までをつなげた動き。 */
export function movieOf(model: Model): Movie {
  const { finish, steps } = model;
  const scenes: Scene[] = [];
  const done = [{ drawing: finish.drawing, marks: finish.marks, opacity: 1 }];
  let view: Box | undefined;
  steps.forEach((step, index) => {
    const { clips, box, shift: [dx, dy] } = motionOf(step, index === steps.length - 1 ? finish : undefined);
    scenes.push({ step: index, seconds: HOLD, from: view ?? box, to: box, frame: change(index ? drawAfter(steps[index - 1]) : undefined, drawBefore(step)) });
    clips.forEach(clip => scenes.push({ step: index, seconds: clip.seconds, from: box, to: box, frame: clip.frame }));
    // 次の場面は、ずらす前の位置から始まる。見た目が飛ばないように、写す範囲の方をずらす。
    view = { ...box, x: box.x - dx, y: box.y - dy };
  });
  const close = boxOf(done);
  scenes.push({ step: steps.length, seconds: 0.9, from: view ?? close, to: close, frame: () => done });
  return { scenes, seconds: scenes.reduce((sum, scene) => sum + scene.seconds, 0) };
}

/** 始まりから seconds 秒後の絵。 */
export function movieFrame({ scenes }: Movie, seconds: number): MovieFrame {
  let rest = Math.max(0, seconds);
  const scene = scenes.find(s => { if (rest <= s.seconds) return true; rest -= s.seconds; return false; }) ?? scenes[scenes.length - 1];
  const time = Math.min(1, rest / scene.seconds);
  return { step: scene.step, box: mixBox(scene.from, scene.to, time), layers: scene.frame(time) };
}
