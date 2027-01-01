import { memo } from 'react';
import type { Segment, Vec } from '../folding/engine';
import type { Drawing, Focus, Mark } from '../folding/model';
import { arrowControl, boxOf, groupsOf } from '../folding/view';
import type { Box } from '../folding/view';

export type PaperColors = readonly string[];
export type DrawingLayer = { drawing: Drawing; marks?: Mark[]; opacity?: number; markOpacity?: number; shift?: Vec };

const PAPER_BACK = '#fffdf8';
const INK = '#2b2622';
/** 折り線と矢印の色。谷折り・山折り・切る線の3つは、線の形でも見分けられるようにする。 */
export const MARK_COLORS = { valley: '#0f5fa6', mountain: '#c2281a', cut: '#111111' } as const;

const path = (points: readonly Vec[]) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

const strokes = (segments: readonly Segment[]) => segments.map(segment => `M${path(segment)}`).join('');

/** 陰の色。半透明を重ねると面の継ぎ目が線になって見えるため、色を先に混ぜておく。 */
function darken(hex: string, amount: number) {
  if (!amount) return hex;
  const shadow = [36, 20, 14];
  const mixed = [1, 3, 5].map((at, i) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - amount) + shadow[i] * amount));
  return `rgb(${mixed.join(' ')})`;
}

const fade = (opacity = 1) => opacity < 1 ? opacity : undefined;

/** 重なり合わない面のまとまり。面を塗り終えてから、線を引く。 */
function FacetGroup({ facets, colors, unit }: { facets: Drawing; colors: PaperColors; unit: number }) {
  const opacities = [...new Set(facets.map(facet => facet.opacity ?? 1))];
  return <g strokeLinecap="round" strokeLinejoin="round">
    {facets.map(({ sheet, colored, shade = 0, opacity, points }, i) => {
      const fill = darken(colored ? colors[sheet % colors.length] : PAPER_BACK, shade);
      return points.length > 2 && <polygon key={i} points={path(points)} fill={fill} stroke={fill} strokeWidth={unit * 0.4} opacity={fade(opacity)}/>;
    })}
    {opacities.map(opacity => {
      const same = facets.filter(facet => (facet.opacity ?? 1) === opacity);
      const [creases, edges] = [same.flatMap(facet => facet.creases), same.flatMap(facet => facet.edges)];
      return <g key={opacity} stroke={INK} opacity={fade(opacity)}>
        {creases.length > 0 && <path d={strokes(creases)} strokeOpacity={0.26} strokeWidth={unit * 0.32}/>}
        {edges.length > 0 && <path d={strokes(edges)} strokeWidth={unit * 0.5}/>}
      </g>;
    })}
  </g>;
}

type LineMark = Extract<Mark, { type: 'line' | 'arrow' }>;
function lineOf(mark: LineMark) {
  if (mark.type === 'line') return `M${path(mark.points)}`;
  const { from, to, via } = mark;
  return via ? `M${path([from, ...via, to])}` : `M${path([from])} Q${path([arrowControl(from, to)])} ${path([to])}`;
}

/** 折り線と矢印の下に敷く、白い縁。紙の色と似た色の線でも読めるようにする。 */
function MarkHalo({ mark, unit }: { mark: Mark; unit: number }) {
  if (mark.type !== 'line' && mark.type !== 'arrow') return null;
  const isLine = mark.type === 'line';
  return <path d={lineOf(mark)} fill="none" stroke={PAPER_BACK} strokeOpacity={isLine ? 0.88 : 0.8} strokeWidth={unit * (isLine ? 1.9 : 2.1)}
    strokeLinecap={isLine ? undefined : 'round'} strokeLinejoin={isLine ? undefined : 'round'}/>;
}

function MarkShape({ mark, unit }: { mark: Mark; unit: number }) {
  if (mark.type === 'note') return null;
  if (mark.type === 'dot') return <circle cx={mark.at[0]} cy={mark.at[1]} r={mark.radius} fill={mark.fill}/>;
  if (mark.type === 'shape') return <polyline points={path(mark.closed ? [...mark.points, mark.points[0]] : mark.points)} fill={mark.closed ? mark.fill : 'none'}
    stroke={mark.closed ? INK : mark.fill} strokeWidth={unit * (mark.closed ? 0.5 : 0.95)} strokeLinecap="round" strokeLinejoin="round"/>;
  if (mark.type === 'line') {
    const dash = { valley: [3, 1.8], mountain: [4, 1.5, 0.7, 1.5], cut: [] }[mark.kind].map(n => (n * unit).toFixed(2)).join(' ');
    return <path d={lineOf(mark)} fill="none" stroke={MARK_COLORS[mark.kind]} strokeWidth={unit * 0.95} strokeDasharray={dash || undefined}/>;
  }
  const { from, to, via } = mark;
  const control = arrowControl(from, to);
  const behind = mark.kind === 'behind' || mark.kind === 'creaseBehind';
  const color = behind ? MARK_COLORS.mountain : INK;
  const head = (at: Vec, [x, y]: Vec) => <path transform={`translate(${at[0]} ${at[1]}) rotate(${Math.atan2(at[1] - y, at[0] - x) * 180 / Math.PI}) scale(${unit})`} d="M0,0 L-4.6,-2.3 L-3.6,0 L-4.6,2.3 Z"
    fill={behind ? PAPER_BACK : color} stroke={color} strokeWidth={0.7} strokeLinejoin="round"/>;
  return <g>
    <path d={lineOf(mark)} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={unit * 0.8} strokeDasharray={mark.kind === 'insert' ? `${unit * 1.3} ${unit * 1.1}` : undefined}/>
    {head(to, via?.[via.length - 1] ?? control)}
    {(mark.kind === 'crease' || mark.kind === 'creaseBehind') && head(from, via?.[0] ?? control)}
  </g>;
}

type CanvasProps = {
  box: Box; layers: DrawingLayer[]; colors: PaperColors; className?: string;
  /** 読み上げ用の説明。省略すると、読み上げの対象から外す。 */
  label?: string;
};
/** 決まった範囲に、1枚以上の絵を重ねて描く。動きの再生でも使う。 */
export function PaperCanvas({ box, layers, colors, label, className = '' }: CanvasProps) {
  const unit = box.size / 100;
  // 起き上がった紙は写す範囲の外まで伸びるため、枠（paper）を別に置き、枠の端までは描けるようにする。
  return <span className={`paper ${className}`}><svg viewBox={`${box.x.toFixed(2)} ${box.y.toFixed(2)} ${box.size.toFixed(2)} ${box.size.toFixed(2)}`}
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    {layers.map(({ drawing, marks = [], opacity = 1, markOpacity = 1, shift }, i) => opacity > 0 && <g key={i} opacity={fade(opacity)}
      transform={shift && `translate(${shift.map(n => n.toFixed(2)).join(' ')})`}>
      {groupsOf(drawing).map((facets, k) => <FacetGroup key={k} facets={facets} colors={colors} unit={unit}/>)}
      {marks.length > 0 && <g opacity={fade(markOpacity)}>
        {marks.map((mark, k) => <MarkHalo key={k} mark={mark} unit={unit}/>)}
        {marks.map((mark, k) => <MarkShape key={k} mark={mark} unit={unit}/>)}
      </g>}
    </g>)}
  </svg></span>;
}

type Props = { drawing: Drawing; colors: PaperColors; label?: string; marks?: Mark[]; focus?: Focus; className?: string };

/** 動かない1枚の図。 */
export default memo(function PaperDrawing({ drawing, colors, label, marks, focus, className }: Props) {
  const layers = [{ drawing, marks }];
  return <PaperCanvas box={boxOf(layers, focus)} layers={layers} colors={colors} label={label} className={className}/>;
});
