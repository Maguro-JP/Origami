import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, modelOf } from '../src/catalog';
import { drawAfter, drawBefore } from '../src/folding/model';
import { frameAt, motionOf, secondsOf } from '../src/folding/motion';
import { movieFrame, movieOf } from '../src/folding/movie';
import { difference, lookOf } from './look';
import type { View } from './look';

const differ = (first: View, second: View) => difference(lookOf(first), lookOf(second));
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

/** 絵が急に変わる所を探す。変化の大きい区間を半分ずつに狭めていき、狭めても変化が残れば、なめらかに動いていない。 */
function largestJump(viewAt: (time: number) => View): { time: number; change: number } {
  const at = (time: number) => {
    const view = viewAt(time);
    // 別の紙が現れたり消えたりする途中は、濃さで少しずつ変わるため、ここでは比べない。
    const fading = view.layers.some(layer => (layer.opacity > 0 && layer.opacity < 1) || layer.drawing.some(facet => (facet.opacity ?? 1) < 1));
    return { time, look: lookOf(view), fading };
  };
  type Moment = ReturnType<typeof at>;
  const between = (a: Moment, b: Moment): { time: number; change: number } => {
    const change = difference(a.look, b.look);
    if (change <= ALLOWED || a.fading || b.fading) return { time: a.time, change: 0 };
    if (b.time - a.time < 1e-4) return { time: a.time, change };
    const middle = at((a.time + b.time) / 2);
    const [left, right] = [between(a, middle), between(middle, b)];
    return left.change > right.change ? left : right;
  };
  const moments = Array.from({ length: 33 }, (_, i) => at(i / 32));
  return moments.slice(1).map((moment, i) => between(moments[i], moment)).reduce((worst, jump) => jump.change > worst.change ? jump : worst);
}

// すき間に差し込む動きでは、差し込み口に隠れる分だけ、わずかに絵が変わる。
const ALLOWED = 0.005;

for (const work of catalog) {
  const { steps, finish } = modelOf(work);
  const motions = steps.map((step, i) => motionOf(step, i === steps.length - 1 ? finish : undefined));

  test(`${work.title}: 動きの始まりと終わりが、工程の図と一致する`, () => {
    motions.forEach(({ clips, box, shift }, i) => {
      if (!clips.length) return;
      const after = i === steps.length - 1 ? finish.drawing : drawAfter(steps[i]);
      const start = differ({ layers: [{ drawing: drawBefore(steps[i]), opacity: 1 }], box }, { layers: frameAt(clips, 0), box });
      const end = differ({ layers: [{ drawing: after, opacity: 1, shift }], box }, { layers: frameAt(clips, 1), box });
      assert.ok(start <= ALLOWED, `工程${i + 1}の始まりが ${percent(start)} 違う`);
      assert.ok(end <= ALLOWED, `工程${i + 1}の終わりが ${percent(end)} 違う`);
    });
  });

  test(`${work.title}: 折る途中で、絵が急に変わらない`, () => {
    motions.forEach(({ clips, box }, i) => {
      if (!clips.length) return;
      const { time, change } = largestJump(progress => ({ layers: frameAt(clips, progress), box }));
      assert.equal(change, 0, `工程${i + 1}の ${percent(time)} の所で、${percent(change)} が急に変わる`);
    });
  });

  test(`${work.title}: 通しの再生が、場面の変わり目で飛ばない`, () => {
    const { scenes } = movieOf(modelOf(work));
    scenes.slice(1).forEach((scene, i) => {
      const previous = scenes[i];
      const gap = differ({ layers: previous.frame(1), box: previous.to }, { layers: scene.frame(0), box: scene.from });
      assert.ok(gap <= ALLOWED, `工程${scene.step + 1}に入るときに ${percent(gap)} 変わる`);
    });
  });
}

test('動きの長さが、見ていられる範囲に収まる', () => {
  for (const work of catalog) {
    modelOf(work).steps.forEach((step, i) => assert.ok(secondsOf(motionOf(step).clips) <= 9, `${work.id} 工程${i + 1}`));
    const { seconds } = movieOf(modelOf(work));
    assert.ok(seconds > 4 && seconds < 45, `${work.id} の通しが ${seconds.toFixed(0)} 秒`);
  }
});

test('通しの再生は、最後に完成図で止まる', () => {
  const model = modelOf(catalog[0]);
  const movie = movieOf(model);
  const frame = movieFrame(movie, movie.seconds + 10);
  assert.equal(frame.step, model.steps.length);
  assert.equal(frame.layers[0].drawing, model.finish.drawing);
});
