import { createHash, timingSafeEqual } from 'node:crypto';
import OpenAI from 'openai';
import { z } from 'zod';
import { aiSettings, MAX_PASSPHRASE_LENGTH } from './_ai.js';

type Request = { method?: string; body?: unknown };
type Response = {
  setHeader(name: string, value: string): void;
  status(code: number): Response;
  json(body: unknown): unknown;
};

const inputSchema = z.object({
  subject: z.string().trim().min(2).max(100),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  paperSize: z.string().trim().min(1).max(40).default('15cm × 15cm'),
  paperThicknessMm: z.number().min(0.05).max(0.5).default(0.1),
  constraints: z.string().max(500).optional(),
  passphrase: z.string().max(MAX_PASSPHRASE_LENGTH).optional(),
});

/** これより短い折り線や狭い紙は、図に描けない。 */
const TOO_SMALL = 0.0001;
const foldSchema = z.enum(['valley', 'mountain', 'reverse']);
const pointSchema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });
const creaseSchema = z.object({
  id: z.string().trim().min(1).max(40),
  start: pointSchema,
  end: pointSchema,
  fold: foldSchema,
  angleDeg: z.number().min(-180).max(180).optional(),
}).refine(({ start, end }) => Math.hypot(start.x - end.x, start.y - end.y) >= TOO_SMALL, '折り線の両端が同じ点');
const geometrySchema = z.object({
  schemaVersion: z.literal(1),
  coordinateSystem: z.literal('normalized-0-1'),
  paperPolygon: z.array(pointSchema).min(3).max(20).refine(points => twiceArea(points) >= TOO_SMALL, '紙に広さが無い'),
  creases: z.array(creaseSchema).min(1).max(40),
});
const workSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(300),
  difficulty: z.string().trim().min(1).max(30),
  paperSize: z.string().trim().min(1).max(40),
  paperThicknessMm: z.number().min(0.05).max(0.5),
  materials: z.array(z.string().trim().min(1).max(100)).min(1).max(10),
  steps: z.array(z.object({
    title: z.string().trim().min(1).max(80),
    instruction: z.string().trim().min(1).max(500),
    fold: foldSchema,
    geometry: geometrySchema.optional(),
  })).min(2).max(30),
});

/** 多角形の面積の2倍。 */
function twiceArea(points: { x: number; y: number }[]) {
  return Math.abs(points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a.x * b.y - b.x * a.y;
  }, 0));
}

function demo(subject: string, level: string, paperSize: string, paperThicknessMm: number) {
  return {
    title: subject + 'の折り紙',
    description: subject + 'を作る折り方の構成案です。角と辺を丁寧に合わせてください。',
    difficulty: level,
    paperSize,
    paperThicknessMm,
    materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '中心線をつける', instruction: '紙を半分に折って折り筋をつけ、開きます。', fold: 'valley' },
      { title: '角を中心に合わせる', instruction: '左右の角を中心線に合わせて折ります。', fold: 'valley' },
      { title: '形を整える', instruction: '作品の特徴が出るように角度を調整して折ります。', fold: 'mountain' },
      { title: '仕上げる', instruction: '全体をゆっくり開き、立体感と形を整えます。', fold: 'mountain' },
    ],
  };
}

/** 公開先では、壊れた JSON が届くと、body を読んだ所で例外になる。 */
function readBody(req: Request) {
  try { return req.body; } catch { return undefined; }
}

/** 2つの文字列が同じか。どこまで合っていたかを、かかった時間から読み取られないように比べる。 */
function isSame(a: string, b: string) {
  const digest = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** 折り方の案を作る。公開先でも手元でも、この関数が動く。 */
export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const parsed = inputSchema.safeParse(readBody(req));
  if (!parsed.success) return res.status(400).json({ error: '入力内容を確認してください。' });
  const input = parsed.data;

  const ai = aiSettings();
  if (!ai) {
    return res.status(200).json({
      ...demo(input.subject, input.level, input.paperSize, input.paperThicknessMm),
      mode: 'demo',
      notice: 'AI の設定がそろっていないため、決まった見本を表示しています。',
    });
  }
  if (!isSame(input.passphrase ?? '', ai.passphrase)) return res.status(401).json({ error: '合言葉が違います。' });

  try {
    // 待つ時間は、vercel.json の maxDuration より短くする。長いと、失敗の知らせを返す前に止められる。
    // 自動ではやり直さない。時間切れになった分にも料金がかかるため。
    const client = new OpenAI({ apiKey: ai.apiKey, timeout: 50_000, maxRetries: 0 });
    const completion = await client.chat.completions.create({
      model: ai.model,
      // 1回にかかる料金の上限になる。30工程の案でも収まる長さにする。
      max_completion_tokens: 16_000,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: "あなたは折り紙設計者です。物理的に実行可能な折り紙の手順を日本語で提案してください。JSONのみで返し、title,description,difficulty,paperSize,paperThicknessMm(number),materials(string[]),steps({title,instruction,fold:valley|mountain|reverse,geometry?}[])を含めてください。geometryはschemaVersion=1, coordinateSystem='normalized-0-1', paperPolygon([{x,y}]), creases([{id,start:{x,y},end:{x,y},fold,angleDeg?}])です。座標は紙の左上を(0,0)、右下を(1,1)とする正規化座標です。geometryを出す場合は各工程の紙輪郭と折り線を具体的に記述し、推測できない場合は省略してください。折り線の両端は異なる点にしてください。各手順は一つの動作に分け、曖昧さを避けてください。実物検証済みと主張しないでください。",
        },
        {
          role: 'user',
          content: `題材:${input.subject}\n難易度:${input.level}\n紙:${input.paperSize}\n紙厚:${input.paperThicknessMm}mm（折り重ね枚数による厚みの累積と、狭い箇所の干渉を考慮すること）\n条件:${input.constraints ?? '特になし'}`,
        },
      ],
    });
    const raw = completion.choices[0]?.message.content;
    if (!raw) throw new Error('empty AI response');
    const parsedWork = workSchema.safeParse(JSON.parse(raw));
    if (!parsedWork.success) throw new Error('invalid generated work structure');
    return res.status(200).json({
      ...parsedWork.data,
      mode: 'ai',
      notice: 'AIが生成した未検証の折り方です。実際に折って成立性を確認してください。',
    });
  } catch (error) {
    console.error('Origami generation failed', error);
    return res.status(502).json({ error: '生成に失敗しました。API設定と入力を確認してください。' });
  }
}
