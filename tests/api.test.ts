import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { inspect } from 'node:util';
import generate from '../api/generate';
import app from '../server/index';

/*
 * AI で折り方の案を作る API の試験。AI の代わりに、決めた文を返すサーバーを手元に立てる。
 * 本物の AI は呼ばないので、料金はかからない。
 */
const KEY = 'your-api-key-here';
const PASSPHRASE = 'your-passphrase-here';
const request = { subject: '小さな鳥', level: 'beginner' };
const step = { title: '半分に折る', instruction: '上の辺を下の辺に重ねます。', fold: 'valley' };
const square = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
const crease = { id: 'a', start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 }, fold: 'valley' };
const geometry = { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: square, creases: [crease] };
const work = {
  title: '小さな鳥', description: '羽を広げた鳥です。', difficulty: '初級', paperSize: '15cm × 15cm', paperThicknessMm: 0.1,
  materials: ['折り紙 1枚'], steps: [{ ...step, geometry }, step],
};

/** AI に届いた依頼と、AI が返す文、返事の番号（200 なら成功）。 */
let sent: { authorization?: string; body: Record<string, unknown> }[] = [];
let reply = '';
let replyStatus = 200;
const ai = createServer((req, res) => {
  let text = '';
  req.on('data', chunk => { text += chunk; });
  req.on('end', () => {
    sent.push({ authorization: req.headers.authorization, body: JSON.parse(text) });
    res.writeHead(replyStatus, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'test', object: 'chat.completion', created: 0, model: 'test', choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: reply } }] }));
  });
});
const local = createServer(app);

const open = (server: Server) => new Promise<string>(resolve => {
  server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
});
let origin = '';
before(async () => {
  process.env.OPENAI_BASE_URL = `${await open(ai)}/v1`;
  origin = await open(local);
});
after(() => { ai.close(); local.close(); });
beforeEach(() => { sent = []; reply = JSON.stringify(work); replyStatus = 200; setUp({}); });

function setUp({ key = '', passphrase = '', model = '' }) {
  process.env.OPENAI_API_KEY = key;
  process.env.AI_PASSPHRASE = passphrase;
  process.env.OPENAI_MODEL = model;
}
async function post(body: unknown) {
  const response = await fetch(`${origin}/api/generate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: response.headers.get('content-type')?.includes('json') ? await response.json() : null };
}

test('設定がそろうまでは、見本を返し、AI を呼ばない', async () => {
  const settings = [{}, { key: KEY }, { passphrase: PASSPHRASE }, { key: KEY, passphrase: PASSPHRASE.slice(0, 15) }, { key: KEY, passphrase: 'a'.repeat(201) }];
  for (const setting of settings) {
    setUp(setting);
    const { status, body } = await post(request);
    assert.equal(status, 200);
    assert.equal(body.mode, 'demo');
    assert.equal(body.title, '小さな鳥の折り紙');
    assert.ok(body.steps.length >= 2);
  }
  assert.equal(sent.length, 0);
});

test('合言葉が無い、または違うときは断り、AI を呼ばない', async () => {
  setUp({ key: KEY, passphrase: PASSPHRASE });
  for (const passphrase of [undefined, '', PASSPHRASE.slice(0, -1), `${PASSPHRASE} `, PASSPHRASE.toUpperCase()]) {
    const { status, body } = await post({ ...request, passphrase });
    assert.equal(status, 401);
    assert.deepEqual(body, { error: '合言葉が違います。' });
  }
  assert.equal(sent.length, 0);
});

test('合言葉が合えば、AI の案を、未検証だと断って返す', async () => {
  setUp({ key: KEY, passphrase: PASSPHRASE });
  const { status, body } = await post({ ...request, constraints: '1枚で作る', passphrase: PASSPHRASE });
  assert.equal(status, 200);
  const { mode, notice, ...rest } = body;
  assert.equal(mode, 'ai');
  assert.match(notice, /未検証/);
  assert.deepEqual(rest, work);

  assert.equal(sent.length, 1);
  assert.equal(sent[0].authorization, `Bearer ${KEY}`);
  assert.equal(sent[0].body.model, 'gpt-6-luna');
  const limit = Number(sent[0].body.max_completion_tokens);
  assert.ok(limit > 0 && limit <= 16_000, '1回の長さの上限が無いか、大きすぎる');
  const text = JSON.stringify(sent[0].body);
  assert.match(text, /小さな鳥/);
  assert.match(text, /1枚で作る/);
  assert.ok(!text.includes(PASSPHRASE), '合言葉を AI に送っている');
});

test('長さの上限ちょうどの合言葉も使える', async () => {
  const passphrase = 'a'.repeat(200);
  setUp({ key: KEY, passphrase });
  assert.equal((await post({ ...request, passphrase })).body.mode, 'ai');
});

test('使うモデルは、設定で変えられる', async () => {
  setUp({ key: KEY, passphrase: PASSPHRASE, model: 'another-model' });
  await post({ ...request, passphrase: PASSPHRASE });
  assert.equal(sent[0].body.model, 'another-model');
});

test('AI の案が使えない形なら、利用者に渡さない', async t => {
  t.mock.method(console, 'error', () => {});
  setUp({ key: KEY, passphrase: PASSPHRASE });
  const withGeometry = (change: object) => JSON.stringify({ ...work, steps: [{ ...step, geometry: { ...geometry, ...change } }, step] });
  const broken = {
    '空の文': '',
    'JSON ではない文': 'すみません、作れません。',
    '途中で切れた JSON': JSON.stringify(work).slice(0, -20),
    '工程が1つだけ': JSON.stringify({ ...work, steps: [step] }),
    '知らない折り方': JSON.stringify({ ...work, steps: [step, { ...step, fold: 'twist' }] }),
    '長さの無い折り線': withGeometry({ creases: [{ ...crease, end: crease.start }] }),
    '広さの無い紙': withGeometry({ paperPolygon: [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 }] }),
    '紙の外の折り線': withGeometry({ creases: [{ ...crease, end: { x: 1.5, y: 0.5 } }] }),
    '折り線の無い図': withGeometry({ creases: [] }),
  };
  for (const [name, text] of Object.entries(broken)) {
    reply = text;
    const { status, body } = await post({ ...request, passphrase: PASSPHRASE });
    assert.equal(status, 502, name);
    assert.deepEqual(Object.keys(body), ['error'], name);
  }
  assert.equal(sent.length, Object.keys(broken).length);
});

test('AI 側が失敗したときは、そう伝え、自動ではやり直さず、合言葉を記録に残さない', async t => {
  const log = t.mock.method(console, 'error', () => {});
  setUp({ key: KEY, passphrase: PASSPHRASE });
  for (const [count, status] of [401, 429, 500, 503].entries()) {
    replyStatus = status;
    assert.equal((await post({ ...request, passphrase: PASSPHRASE })).status, 502);
    assert.equal(sent.length, count + 1, `${status} の後に、もう一度呼んでいる`);
  }
  assert.equal(log.mock.callCount(), 4);
  assert.ok(!inspect(log.mock.calls.map(call => call.arguments), { depth: 10 }).includes(PASSPHRASE));
});

test('受け付けない呼び方を断る', async () => {
  setUp({ key: KEY, passphrase: PASSPHRASE });
  assert.equal((await fetch(`${origin}/api/generate`)).status, 405);
  const wrong = [{}, { ...request, subject: '鳥' }, { ...request, level: '初級' }, { ...request, paperSize: 'あ'.repeat(41) }, { ...request, constraints: 'あ'.repeat(501) }, '{"subject":'];
  for (const body of wrong) assert.equal((await post(body)).status, 400, JSON.stringify(body));
  assert.equal(sent.length, 0);
});

test('公開先で、本文を読むと例外になっても、入力の誤りとして返す', async () => {
  const result: { status?: number; body?: unknown } = {};
  const res = { setHeader() {}, status(code: number) { result.status = code; return res; }, json(body: unknown) { result.body = body; } };
  await generate({ method: 'POST', get body(): unknown { throw new Error('Invalid JSON'); } }, res);
  assert.deepEqual(result, { status: 400, body: { error: '入力内容を確認してください。' } });
});

test('AI を使えるかは、設定がそろったときだけ「使える」と答える', async () => {
  const aiEnabled = async () => (await (await fetch(`${origin}/api/health`)).json()).aiEnabled;
  assert.equal(await aiEnabled(), false);
  setUp({ key: KEY });
  assert.equal(await aiEnabled(), false);
  setUp({ key: KEY, passphrase: PASSPHRASE });
  assert.equal(await aiEnabled(), true);
});

test('公開先にある API は、手元のサーバーにもある', async () => {
  const names = readdirSync(new URL('../api/', import.meta.url)).filter(name => !name.startsWith('_')).map(name => name.replace(/\.ts$/, ''));
  assert.ok(names.includes('generate'));
  for (const name of names) assert.notEqual((await fetch(`${origin}/api/${name}`)).status, 404, name);
  assert.equal((await fetch(`${origin}/api/unknown`)).status, 404);
});

test('api/ の中の読み込みには、.js を付ける', () => {
  // 公開先は1ファイルずつ変換して動かすので、拡張子が無いと起動に失敗する。手元では付けなくても動いてしまう。
  const folder = new URL('../api/', import.meta.url);
  for (const name of readdirSync(folder)) {
    for (const [, path] of readFileSync(new URL(name, folder), 'utf8').matchAll(/from '(\.[^']*)'/g)) assert.match(path, /\.js$/, name);
  }
});

test('AI を待つ時間は、公開先で関数が止められる時間より短い', () => {
  const root = new URL('../', import.meta.url);
  const wait = /timeout: ([\d_]+)/.exec(readFileSync(new URL('api/generate.ts', root), 'utf8'));
  assert.ok(wait, '待つ時間に上限が無い');
  const { maxDuration } = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')).functions['api/generate.ts'];
  assert.ok(Number(wait[1].replaceAll('_', '')) < maxDuration * 1000);
});
