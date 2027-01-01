import { useState } from 'react';
import { ArrowRight, Download, Sparkles } from 'lucide-react';
import type { FoldStep, OrigamiWork } from '../origamiTypes';
import { workHref } from '../route';

/*
 * AI に折り方の構成案を作らせる画面。いまは入口を置いていない。
 * 使うときは App.tsx の画面の分岐に足し、onCreate で storage.ts の addAiWork に保存する。
 */

type GenerateResponse = {
  title: string; description: string; steps: FoldStep[]; paperSize?: string; paperThicknessMm?: number; materials?: string[]; notice?: string; error?: string;
};
const LEVELS = [['beginner', '初級'], ['intermediate', '中級'], ['advanced', '上級']] as const;
const PAPERS = ['15cm × 15cm', '20cm × 20cm', '7.5cm × 7.5cm', 'A4用紙'];
const THICKNESSES = [[0.05, '薄手（0.05 mm）'], [0.1, '標準（0.10 mm）'], [0.15, '厚手（0.15 mm）'], [0.2, '厚紙（0.20 mm）']] as const;
const IDEAS = ['空を飛ぶドラゴン', '小さな花束', '立体の星'];

function exportWork(work: OrigamiWork) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(work, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${work.title}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Studio({ onCreate }: { onCreate: (work: OrigamiWork) => void }) {
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState<string>('beginner');
  const [paperSize, setPaperSize] = useState(PAPERS[0]);
  const [paperThicknessMm, setThickness] = useState(0.1);
  const [constraints, setConstraints] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [generated, setGenerated] = useState<OrigamiWork | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function generate() {
    if (subject.trim().length < 2) { setError('作りたいものを2文字以上で入力してください。'); return; }
    setLoading(true); setError(''); setGenerated(null);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, level, paperSize, paperThicknessMm, constraints, passphrase }),
      });
      const data = await response.json() as GenerateResponse;
      if (!response.ok) throw new Error(data.error ?? '生成に失敗しました');
      const work: OrigamiWork = {
        id: `ai-${Date.now()}`, title: data.title, category: 'AI作品', difficulty: LEVELS.find(([value]) => value === level)?.[1] ?? '初級',
        time: `${Math.max(5, (data.steps?.length ?? 4) * 3)}分`, description: data.description, emoji: '✨', steps: data.steps,
        paperSize: data.paperSize ?? paperSize, paperThicknessMm: data.paperThicknessMm ?? paperThicknessMm, materials: data.materials ?? ['折り紙 1枚'],
      };
      setGenerated(work);
      onCreate(work);
      setNotice(data.notice ?? '生成しました');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '通信エラー');
    } finally {
      setLoading(false);
    }
  }

  return <section className="wrap section studio">
    <h1>想像を、折り方に。</h1>
    <p className="lead">作りたいものを教えてください。AIが折り方の構成案を考えます。</p>
    <div className="studio-grid">
      <form onSubmit={event => { event.preventDefault(); void generate(); }}>
        <label>何を作りたいですか？<textarea rows={4} value={subject} onChange={event => setSubject(event.target.value)} placeholder="例：羽ばたく鳥、立体的なバラ"/></label>
        <div className="chips">{IDEAS.map(idea => <button type="button" key={idea} onClick={() => setSubject(idea)}>{idea}</button>)}</div>
        <fieldset><legend>難しさ</legend><div className="chips">{LEVELS.map(([value, name]) =>
          <button type="button" key={value} aria-pressed={level === value} onClick={() => setLevel(value)}>{name}</button>)}</div></fieldset>
        <label>紙の大きさ<select value={paperSize} onChange={event => setPaperSize(event.target.value)}>{PAPERS.map(size => <option key={size}>{size}</option>)}</select></label>
        <label>紙の厚さ<select value={paperThicknessMm} onChange={event => setThickness(Number(event.target.value))}>{THICKNESSES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
        <label>追加のリクエスト（任意）<input value={constraints} onChange={event => setConstraints(event.target.value)} placeholder="ハサミを使わない、1枚だけで作る"/></label>
        <label>合言葉<input type="password" value={passphrase} onChange={event => setPassphrase(event.target.value)} autoComplete="off"/></label>
        <button type="submit" className="button primary" disabled={loading}><Sparkles/>{loading ? '折り方を考えています' : '折り方を生成する'}</button>
        {error && <p className="notice" role="alert">{error}</p>}
      </form>
      <div aria-live="polite">{generated ? <>
        <h2>{generated.title}</h2>
        <p>{generated.description}</p>
        <p>{generated.paperSize} ・ 厚さ {generated.paperThicknessMm ?? 0.1} mm ・ {generated.time}</p>
        <div className="actions">
          <a className="button primary" href={workHref(generated.id)}>手順を確認する<ArrowRight/></a>
          <button type="button" className="button" onClick={() => exportWork(generated)}><Download/>JSONで書き出す</button>
        </div>
        <p className="notice">{notice}</p>
      </> : <p>ここに、あなたの作品が表示されます。</p>}</div>
    </div>
    <p className="notice">AIが提案する手順は未検証の構成案です。実際に折って成立性を確認してください。</p>
  </section>;
}
