import { aiSettings } from './_ai.js';

type Response = {
  setHeader(name: string, value: string): void;
  status(code: number): Response;
  json(body: unknown): unknown;
};

/** API が動いているかと、AI を使う設定がそろっているかを返す。 */
export default function handler(_req: unknown, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, aiEnabled: aiSettings() !== null, runtime: process.env.VERCEL ? 'vercel-node' : 'local' });
}
