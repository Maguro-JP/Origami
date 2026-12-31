import { addCrease, apply, compose, reflection, restack, rotation, splitStack, transformStack, translation } from '../folding/engine';
import type { Placement, Segment, Vec } from '../folding/engine';
import { diamond, H, Model, newSheet, rectangle, square } from '../folding/model';
import { balloonBaseSteps, FLAP, O } from './bases';
import { projector } from '../folding/solid';
import { balloon, boxCamera, curve, foldedBox, fortuneTeller as fortuneTellerSketch, luckyStar, ribbon, unitCube } from './finish';

const polar = (degrees: number, radius: number): Vec => [radius * Math.cos(degrees * Math.PI / 180), radius * Math.sin(degrees * Math.PI / 180)];

/** 四隅を中心に合わせて折る（座布団折り）。name は折った角に付ける名前。 */
function blintz(m: Model, corners: Vec[], name: string) {
  corners.forEach((corner, i) => m.bring(corner, O, { retag: `${name}${i}` }));
}
const squareCorners: Vec[] = [[-50, -50], [50, -50], [50, 50], [-50, 50]];

export function star() {
  // 五角形の辺の長さ。帯の幅は、結び目がちょうど正五角形になる幅にする。
  const side = 20;
  const radius = side / (2 * Math.sin(Math.PI / 5));
  const corners = Array.from({ length: 5 }, (_, i) => polar(54 + i * 72, radius));
  const [bottom, top] = [corners[0][1], corners[4][1]];
  const left = corners[2][0];
  const length = 226;
  const m = new Model([{ sheet: 0, tag: 'tail0', matrix: [1, 0, 0, 1, 0, 0], creases: [],
    paper: [[left, top], [left + length, top], [left + length, bottom], [corners[1][0], bottom]] }]);
  // 帯は図の幅の何倍も長いため、結び目のまわりだけを写す。
  m.focus = { center: [8, 2], size: 104 };
  // 帯は五角形の辺を1つおきに横切るため、折る辺は2つずつ進む。
  const edges = [4, 2, 0, 3, 1];
  let count = 0;
  const wrap = (place: Placement, visible = false) => {
    const i = edges[count % 5];
    const [a, b] = [corners[i], corners[(i + 1) % 5]];
    const outward = polar(90 + i * 72, 1);
    m.fold(a, b, [a[0] + b[0], a[1] + b[1]], { tags: [`tail${count}`], retag: `tail${count + 1}`, place, quiet: !visible, arrow: false });
    if (visible) m.arrow([outward[0] * 34, outward[1] * 34], [outward[0] * -6, outward[1] * -6], typeof place === 'object' ? 'insert' : 'fold');
    count += 1;
  };
  m.step('帯の端を結ぶ', '細長い紙を、白い面を上にして置きます。端で輪を作って1回結び、しわにならないように引きしめて平らにつぶすと、正五角形になります。', () => {
    // 結び目は、2回目が裏へ回り、3回目が輪の間を通る。
    wrap('front'); wrap('back'); wrap({ after: ['tail0'] });
    const loop = curve([48, 3], [66, -32], [36, -38], [4, -44], [2, -14], [0, 10], [-3, 36]);
    m.arrow(loop[0], loop[loop.length - 1], 'fold', loop.slice(1, -1));
  });
  m.step('五角形に巻きつける', '長い方の帯を、五角形の辺に沿って折りながら、表と裏へ交互に巻きつけます。きつく巻きすぎないのがコツです。', () => {
    wrap('back', true);
    while (count < 7) wrap(count % 2 ? 'back' : 'front');
  });
  m.focus = undefined;
  m.step('端を差し込む', '残った帯の端を、五角形のすき間に差し込みます。長すぎるときは切ります。', () => wrap({ after: [`tail${count - 1}`] }, true), 'reverse');
  m.step('ふくらませる', '五角形の5つの辺の中央を、つめの先で順番にそっと押します。中央がふくらんで星になります。', () => {
    for (let i = 0; i < 5; i += 1) m.arrow(polar(90 + i * 72, 30), polar(90 + i * 72, 14.5), 'push');
  }, 'mountain');
  return m.sketch(luckyStar);
}

export function heart() {
  const m = new Model(newSheet(diamond));
  const quarter = H / 2;
  const base = (H - quarter) / 2;
  m.step('上の角を中心へ折る', '白い面を上にして、角が上下左右を向くように置きます。対角線の折り筋をつけてから、上の角を中心に合わせて折ります。', () => {
    m.crease([-H, 0], [H, 0], undefined, false); m.crease([0, -H], [0, H], undefined, false);
    m.bring([0, -H], O);
  });
  m.step('下の角を上の辺へ折る', '下の角を、上の辺に合わせて折り上げます。', () => m.bring([0, H], [0, -quarter]));
  m.step('左右を折り上げる', '下の辺の中央を起点に、左右を中心線に合わせて折り上げます。', () => {
    for (const side of [-1, 1]) m.fold([0, base], [side * 40, base - 40], [side * H, 0]);
  });
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('角を丸める', '上と左右のとがった角を、手前へ少し折ります。折る量をそろえると、丸みのあるきれいな形になります。', () => {
    m.fold([-30, -48], [30, -48], [0, -53], { arrow: false });
    for (const side of [-1, 1]) m.fold([side * 39, -35], [side * 39, -18], [side * 44, -26.5], { arrow: false });
  });
  m.step('表に返す', 'もう一度裏返して、左右がそろっていれば完成です。', () => m.flip());
  return m;
}

export function masuBox() {
  const m = new Model(newSheet(diamond));
  const half = H / 2;
  const quarter = H / 4;
  const corners: Vec[] = [[0, -H], [H, 0], [0, H], [-H, 0]];
  m.step('四隅を中心へ折る', '白い面を上にして置きます。対角線の折り筋をつけてから、4つの角をすべて中心に合わせて折ります。', () => {
    m.crease([-H, 0], [H, 0], undefined, false); m.crease([0, -H], [0, H], undefined, false);
    blintz(m, corners, 'corner');
  });
  const flapLines: Segment[] = [[[-half, -quarter], [half, -quarter]], [[-half, quarter], [half, quarter]]];
  m.step('上下に折り筋をつける', '上下の辺を中心に合わせて折り、折り筋をつけて開きます。', () => flapLines.forEach(([a, b], i) => {
    m.crease(a, b, undefined, false);
    m.arrow([i ? 4 : -4, i ? half : -half], [i ? 4 : -4, 0], 'crease');
    if (i) m.rehearse(() => { for (const y of [-1, 1]) m.fold([-half, y * quarter], [half, y * quarter], [0, y * half]); });
  }));
  m.step('左右に折り筋をつける', '左右の辺も中心に合わせて折り、折り筋をつけて開きます。', () => flapLines.forEach(([a, b], i) => {
    m.crease([a[1], a[0]], [b[1], b[0]], undefined, false);
    m.arrow([i ? half : -half, i ? 4 : -4], [0, i ? 4 : -4], 'crease');
    if (i) m.rehearse(() => { for (const x of [-1, 1]) m.fold([x * quarter, -half], [x * quarter, half], [x * half, 0]); });
  }));
  m.step('左右の角を開く', '左右の三角を外へ開きます。上下の三角は折ったままにします。', () => {
    m.fold([half, -half], [half, half], O, { tags: ['corner1'], retag: 'side' });
    m.fold([-half, -half], [-half, half], O, { tags: ['corner3'], retag: 'side' });
  });
  m.step('上下の側面を立てる', '上下の折り筋を山にして起こし、向かい合う2枚の壁を立てます。左右の三角の根もとの折り筋は、内側へ入れます。', () => {
    m.arrow([-6, -half], [-6, -6], 'push'); m.arrow([6, half], [6, 6], 'push');
    m.mark({ type: 'line', kind: 'mountain', points: [[-half, -quarter], [half, -quarter]] }, { type: 'line', kind: 'mountain', points: [[-half, quarter], [half, quarter]] });
    const flat = m.stack;
    m.pose(t => foldedBox(flat, 90 * t, 0, 0, t));
  }, 'mountain');
  m.step('左右の側面をかぶせる', '左右の三角を持ち上げ、立てた壁を包むように箱の内側へ折り込みます。角を中心に合わせて整えれば完成です。', () => {
    const at = projector(boxCamera());
    for (const side of [1, -1]) {
      m.mark({ type: 'line', kind: 'valley', points: [at([side * quarter, -quarter, 0]), at([side * quarter, quarter, 0])] });
      m.arrow(at([side * H * 0.94, 0, 0]), at([side * 3, 0, 0]));
    }
  }, 'reverse');
  const flat = m.stack;
  // 右を折り込んでから、左を折り込む。
  return m.sketch(t => foldedBox(flat, 90, 270 * Math.min(1, t * 2), 270 * Math.max(0, t * 2 - 1)));
}

export function fortuneTeller() {
  const m = new Model(newSheet(square));
  m.step('四隅を中心へ折る', '白い面を上にして置き、対角線の折り筋をつけてから、4つの角を中心に合わせて折ります。', () => {
    m.crease([-50, -50], [50, 50], undefined, false); m.crease([50, -50], [-50, 50], undefined, false);
    blintz(m, squareCorners, 'pocket');
  });
  m.step('裏返す', '全体を裏返します。', () => m.flip());
  m.step('もう一度、四隅を中心へ折る', '4つの角を、もう一度中心に合わせて折ります。', () => blintz(m, [[0, -50], [50, 0], [0, 50], [-50, 0]], 'number'));
  m.step('縦横に折り筋をつける', '縦半分、横半分にそれぞれ折って開き、折り筋をつけます。', () => { m.crease([-25, 0], [25, 0]); m.crease([0, -25], [0, 25]); });
  m.step('裏返して指を入れる', '裏返すと、4つの四角いポケットが出ます。下から親指と人さし指を入れ、中心を押し上げるようにつまむと完成です。', () => {
    m.flip();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.arrow([x * 34, y * 34], [x * 12, y * 12], 'push');
  }, 'reverse');
  return m.sketch(fortuneTellerSketch());
}

export function samuraiHelmet() {
  const m = new Model(newSheet(diamond));
  const half = H / 2;
  m.step('三角に折る', '白い面を上にして、角が上下左右を向くように置きます。上の角を下の角に重ねて折り、長い辺が上の三角形にします。', () => m.bring([0, -H], [0, H], { retag: 'front' }));
  m.step('左右の角を下へ折る', '左右の角を、下の角に合わせて折ります。ひし形になります。', () => {
    for (const side of [-1, 1]) m.fold(O, [side * half, half], [side * H, 0], { retag: `horn${side}` });
  });
  m.step('手前の角を上へ折る', '手前に重なった左右の三角を、それぞれ上の角に合わせて折り上げます。', () => {
    for (const side of [-1, 1]) m.fold([-half, half], [half, half], [0, H], { tags: [`horn${side}`], retag: `tip${side}` });
  });
  m.step('つのを作る', '折り上げた三角の先を、左右の斜め外へ折ります。先が外へ飛び出し、兜のつの（くわがた）になります。', () => {
    for (const side of [-1, 1]) m.fold([0, half], [side * 13, 13], O, { tags: [`tip${side}`] });
  });
  m.step('手前の下を折り上げる', '下に残った三角の手前の1枚を、つのの根もとの少し上まで折り上げます。', () => m.fold([-40, 45], [40, 45], [0, H], { tags: ['front'], retag: 'brim' }));
  m.step('もう一度折り上げる', '同じ部分を、下の線でもう一度折り上げます。これが兜のふちになります。', () => {
    m.fold([-40, half], [40, half], [0, 40], { tags: ['front', 'brim'], arrow: false });
    m.arrow([10, 45], [10, 26]);
  });
  m.step('奥の1枚をしまう', '残った奥の三角を、裏側へ折り上げます。下から開いて形を整えれば完成です。', () => m.fold([-40, half], [40, half], [0, H], { tags: [''], place: 'back' }), 'mountain');
  return m;
}

export function waterbomb() {
  const m = new Model(newSheet(square));
  balloonBaseSteps(m);
  const faces = [
    { left: FLAP.frontLeft, right: FLAP.frontRight, place: 'front' as const, quiet: false },
    { left: FLAP.backLeft, right: FLAP.backRight, place: 'back' as const, quiet: true },
  ];
  m.step('左右の角を頂点へ', '手前の1枚の左右の角を、上の頂点に合わせて折ります。裏側も同じように折ります。', () => {
    for (const { left, right, place, quiet } of faces) {
      m.bring([-50, 50], O, { tags: left, place, quiet, retag: 'tip-left' }); m.bring([50, 50], O, { tags: right, place, quiet, retag: 'tip-right' });
      m.stack = m.stack.map(f => f.tag.startsWith('tip-') ? { ...f, tag: `${place}-${f.tag}` } : f);
    }
    m.note('repeat', '裏側も同じ');
  });
  m.step('左右の角を中心へ', '手前の1枚の左右の角を、中心に合わせて折ります。裏側も同じように折ります。', () => {
    for (const { left, right, place, quiet } of faces) {
      m.bring([-25, 25], [0, 25], { tags: [...left, `${place}-tip-left`], place, quiet }); m.bring([25, 25], [0, 25], { tags: [...right, `${place}-tip-right`], place, quiet });
    }
    m.note('repeat', '裏側も同じ');
  });
  m.step('先をポケットに差し込む', '上に出ている小さな三角の先を折り下げ、左右の三角のすき間（ポケット）に差し込みます。裏側も同じです。', () => {
    for (const { place, quiet } of faces) for (const side of ['left', 'right']) {
      const reach = side === 'left' ? -12.5 : 12.5;
      m.fold([reach, 12.5], [0, 12.5], O, { tags: [`${place}-tip-${side}`], place, quiet, arrow: false });
      if (!quiet) m.arrow([reach / 5, 1], [reach / 2, 20], 'insert');
    }
    m.note('repeat', '裏側も同じ');
  }, 'reverse');
  m.step('ふくらませる', '下の角の小さな穴から、ゆっくり息を吹き込みます。四角くふくらんだら、角を軽く整えて完成です。', () => {
    m.note('inflate', '下から息を吹き込む');
    m.arrow([0, 72], [0, 53], 'push');
  }, 'mountain');
  return m.sketch(balloon());
}

export function pinwheel() {
  const m = new Model(newSheet(square, 0, reflection(O, [0, 1])));
  m.step('対角線に折り筋をつける', '色の面を上にして置き、2本の対角線をそれぞれ折って開きます。', () => { m.crease([-50, -50], [50, 50]); m.crease([50, -50], [-50, 50]); });
  const inner = 9;
  m.step('切り込みを入れる', '4つの角から中心へ、折り筋に沿ってはさみで切り込みを入れます。中心の近くは、2cmほど切らずに残します。', () => {
    m.cuts = squareCorners.map(([x, y]): Segment => [[x, y], [Math.sign(x) * inner, Math.sign(y) * inner]]);
    m.cuts.forEach(cut => m.mark({ type: 'line', kind: 'cut', points: [...cut] }));
    m.stack = squareCorners.map((corner, i) => ({ ...m.stack[0], tag: `blade${i}`, creases: [], paper: [O, corner, squareCorners[(i + 1) % 4]] }));
  }, 'reverse');
  // 紙は左右を逆にして置いているため、図の右上の羽から時計と反対回りに並ぶ。
  m.step('羽を中心へ集める', '4枚の羽の、同じ側の角を1つおきに中心へ曲げます。折り目はつけず、ふんわり丸めます。', () => squareCorners.forEach(([x, y], i) => m.bring([-x, y], O, { tags: [`blade${i}`] })));
  m.step('中心を留める', '集めた角と中心をピンでまとめて刺し、裏に当てた棒に留めます。羽が軽く回るように、少しすき間を空けます。', () => {
    m.arrow([26, -34], [2, -3], 'push');
    m.stack = [...newSheet([[-2, 0], [2, 0], [2, 98], [-2, 98]], 1, reflection(O, [0, 1])), ...m.stack];
  }, 'reverse');
  return m.decorate({ type: 'dot', at: O, radius: 4.2, fill: '#26231f' }, { type: 'dot', at: O, radius: 1.8, fill: '#fffefa' });
}

export function ninjaStar() {
  // 半分に折った帯の上端と下端。2枚を重ねるときに中央の四角が原点へ来るよう、最初から上へずらして置く。
  const [top, bottom] = [-12.5, 12.5];
  const m = new Model(newSheet(rectangle(100, 50), 0, translation(0, top)));
  m.step('横に半分に折る', '長方形の紙を横長に置き、上の辺を下の辺に重ねて折ります。同じものを2枚作ります。', () => m.bring([0, top - 25], [0, bottom]));
  m.step('両端を斜めに折る', '右の端は右下の角を、左の端は左上の角を、それぞれ反対側の辺に合わせて三角に折ります。もう1枚は、左右を逆に折ります。', () => {
    m.fold([25, bottom], [50, top], [50, bottom], { retag: 'end' });
    m.fold([-25, top], [-50, bottom], [-50, top], { retag: 'end' });
    m.note('repeat', 'もう1枚は左右を逆に');
  });
  m.step('左右を折り曲げる', '中央の四角を残して、右側を下へ、左側を上へ斜めに折ります。S字の形になります。', () => {
    m.fold([0, top], [25, bottom], [50, top], { retag: 'right' });
    m.fold([0, bottom], [-25, top], [-50, bottom], { tags: ['', 'end'], retag: 'left' });
  });
  // 2枚目は、左右を逆に折ってから裏返したもの。輪郭は1枚目と同じで、重なり順と表裏が逆になる。
  const first = m.stack;
  const flipX = reflection(O, [0, 1]);
  const second = [...first].reverse().map(f => ({ ...f, sheet: 1, tag: `second-${f.tag}`, paper: f.paper.map(p => apply(flipX, p)),
    matrix: compose(rotation(90), compose(f.matrix, flipX)), creases: [] }));
  m.step('2枚を重ねる', '2枚目を裏返して直角の向きに置き、その上に1枚目を重ねます。中央の四角どうしを合わせます。', () => { m.stack = [...second, ...first]; });
  m.step('手前に折って差し込む', '下になった2枚目の左右の先を手前へ折ります。先は、1枚目の中央にある三角のすき間に差し込みます。', () => {
    for (const [x, name] of [[12.5, 'left'], [-12.5, 'right']] as const) {
      m.fold([x, -40], [x, 40], [3 * x, 0], { tags: [`second-${name}`], retag: `${name}Tip`, arrow: false });
      m.arrow([3 * x, 0], [-0.7 * x, 0], 'insert');
    }
    // 先は、手前の三角に乗ってから、奥の三角の下へもぐる。
    m.stack = splitStack(m.stack, O, [0, 1], ['leftTip', 'rightTip'], (tag, side) => (tag === 'leftTip') === (side > 0) ? 'tucked' : 'tip');
    m.stack = restack(m.stack, ['tucked'], ['', 'end']);
  }, 'reverse');
  m.step('裏側も差し込む', '残った上下の先は裏側へ折り、2枚目のすき間に差し込みます。平らに整えれば完成です。', () => {
    for (const [y, name] of [[12.5, 'right'], [-12.5, 'left']] as const) {
      m.fold([-40, y], [40, y], [0, 3 * y], { tags: [name], place: 'back', retag: `${name}Tip` });
    }
    m.stack = splitStack(m.stack, O, [1, 0], ['leftTip', 'rightTip'], (tag, side) => (tag === 'leftTip') === (side > 0) ? 'tuckedBehind' : 'tip');
    m.stack = restack(m.stack, ['tuckedBehind'], ['second-left', 'second-right']);
  }, 'mountain');
  return m;
}

export function bow() {
  const m = new Model(newSheet(square));
  const pleats = 8;
  const width = 100 / pleats;
  m.step('半分ずつ折り筋をつける', '白い面を上にして置き、横に半分、さらに半分と折って、8等分の折り筋をつけます。', () => {
    for (let i = 1; i < pleats; i += 1) m.crease([-50, 50 - i * width], [50, 50 - i * width], undefined, false);
    m.arrow([-6, 50], [-6, -50], 'crease');
    m.rehearse(() => m.fold([-50, 0], [50, 0], [0, 50]));
    m.rehearse(() => { for (const y of [-1, 1]) m.fold([-50, y * 25], [50, y * 25], [0, y * 50]); });
  });
  m.step('じゃばらに折る', '下から順に、山折りと谷折りを交互にくり返し、細長いじゃばらにします。', () => {
    for (let i = 1; i < pleats; i += 1) {
      const y = 50 - i * width;
      const place = i % 2 ? 'front' as const : 'back' as const;
      m.fold([-50, y], [50, y], [0, y + 1], { tags: tag => tag === 'pleat' || i === 1 || tag === '', place, quiet: true });
      m.mark({ type: 'line', kind: i % 2 ? 'valley' : 'mountain', points: [[-50, y], [50, y]] });
    }
    m.arrow([44, 50], [44, 28]);
  });
  m.step('中央を帯で留める', '真ん中をつまんで細くし、別の細い紙を巻きつけて、裏でのり留めします。', () => {
    m.arrow([0, -66], [0, -52], 'push'); m.arrow([0, -21], [0, -35], 'push');
    m.stack = [...m.stack, ...newSheet([[-5, -52], [5, -52], [5, -35.5], [-5, -35.5]], 1)
      .map(f => ({ ...f, matrix: compose(reflection(O, [0, 1]), f.matrix) }))];
  }, 'mountain');
  m.step('左右を開く', '左右のじゃばらを、扇のように上下へ広げれば完成です。', () => {
    for (const side of [-1, 1]) { m.arrow([side * 46, -45], [side * 44, -66]); m.arrow([side * 46, -42], [side * 44, -22]); }
  });
  return m.sketch(ribbon);
}

export function modularCube() {
  const m = new Model(newSheet(square));
  m.step('上下を中心へ折る', '白い面を上にして置き、横の中心線の折り筋をつけてから、上下の辺を中心線に合わせて折ります。', () => {
    m.crease([-50, 0], [50, 0], undefined, false);
    m.bring([0, -50], O, { retag: 'upper' }); m.bring([0, 50], O, { retag: 'lower' });
  });
  m.step('ひだの角を内側へ折る', '中央で向かい合う辺のうち、下のひだの左の角と、上のひだの右の角を、それぞれ内側へ三角に折り込みます。', () => {
    m.fold([-50, 25], [-25, 0], [-50, 0], { tags: ['lower'], place: { after: ['', 'upper'] }, retag: 'lowerCorner' });
    m.fold([50, -25], [25, 0], [50, 0], { tags: ['upper'], place: { after: [''] }, retag: 'upperCorner' });
  }, 'reverse');
  m.step('角を斜めに折って差し込む', '左上の角を下の辺に合わせて大きく斜めに折り、先を下のひだの内側に差し込みます。右下の角も、上のひだの内側に差し込みます。', () => {
    // 左半分は下のひだが、右半分は上のひだがいちばん手前になるため、上下のひだを中央で分けて並べ直す。
    const order = ['', 'upperLeft', 'lowerRight', 'lowerCorner', 'upperCorner', 'lowerLeft', 'upperRight'];
    m.stack = splitStack(m.stack, O, [0, 1], ['upper', 'lower'], (tag, side) => tag + (side > 0 ? 'Left' : 'Right'))
      .sort((p, q) => order.indexOf(p.tag) - order.indexOf(q.tag));
    const under = { after: ['', 'upperLeft', 'lowerRight'] };
    m.fold([-50, 25], [0, -25], [-50, -25], { tags: ['', 'upperLeft'], place: under, retag: 'left' });
    m.fold([50, -25], [0, 25], [50, 25], { tags: ['', 'lowerRight'], place: under, retag: 'right' });
  }, 'reverse');
  const unit = m.stack;
  m.step('裏返して両端を折る', '裏返して、左右のとがった先を中央の四角に合わせて折ります。', () => {
    m.flip();
    m.fold([0, -25], [-25, 0], [-50, -25], { retag: 'leftTab' }); m.fold([0, 25], [25, 0], [50, 25], { retag: 'rightTab' });
  });
  m.step('先を起こして6個作る', '折った先を起こします。これが差し込み用のつめ、中央の四角が立方体の1面になります。同じものを6個作ります。', () => {
    m.fold([0, 25], [25, 0], O, { tags: ['rightTab'] }); m.fold([0, -25], [-25, 0], O, { tags: ['leftTab'] });
    m.stack = addCrease(addCrease(m.stack, [0, -25], [-25, 0]), [0, 25], [25, 0]);
    m.note('repeat', '6個作る');
  });
  // 差し込み口のある面を手前にして、隣り合う2個を並べる。
  const creased = addCrease(addCrease(unit, [0, -25], [25, 0]), [0, 25], [-25, 0]);
  const neighbor = (gap: number) => transformStack(creased, compose(translation(-25 - gap, -25 - gap), rotation(-90))).map(f => ({ ...f, sheet: 1 }));
  m.stack = [...neighbor(17), ...creased];
  m.step('組み立てる', 'つめを、隣のパーツの斜めのすき間に差し込みます。3個で1つの角を作り、残りの3個で反対側を閉じれば立方体の完成です。', () => {
    const pocket = creased.findIndex(f => f.tag === 'lowerCorner');
    m.stack = [...creased.slice(0, pocket), ...neighbor(0), ...creased.slice(pocket)];
    m.arrow([-26, -26], [-8, 4], 'insert');
  }, 'reverse');
  return m.sketch(unitCube());
}
