import { useEffect, useState } from 'react';
import type { OrigamiWork } from './origamiTypes';

const SAVED = 'origami:saved';
const WORKS = 'origami:works';

/** 保存した配列を読む。壊れた要素は捨て、読めるものだけを返す。 */
function readList<T>(key: string, isValid: (value: unknown) => value is T): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter(isValid) : [];
  } catch {
    return [];
  }
}

const isId = (value: unknown): value is string => typeof value === 'string';
const isWork = (value: unknown): value is OrigamiWork => {
  if (typeof value !== 'object' || value === null) return false;
  const work = value as Partial<OrigamiWork>;
  return isId(work.id) && isId(work.title) && Array.isArray(work.materials)
    && Array.isArray(work.steps) && work.steps.every(step => !!step && isId(step.title) && isId(step.instruction));
};

/** 保存した作品のID。 */
export function useSavedIds() {
  const [ids, setIds] = useState(() => readList(SAVED, isId));
  useEffect(() => {
    // 別のタブで変えた内容を、こちらのタブにも反映する。
    const sync = (event: StorageEvent) => { if (event.key === SAVED) setIds(readList(SAVED, isId)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const toggle = (id: string) => {
    const current = readList(SAVED, isId);
    const next = current.includes(id) ? current.filter(other => other !== id) : [...current, id];
    setIds(next);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); } catch { /* 保存できない設定のブラウザーでは、開いている間だけ覚えておく。 */ }
  };
  return { ids, toggle };
}

/** 以前に AI で作り、このブラウザーに保存した作品。 */
export const readAiWorks = () => readList(WORKS, isWork);
export function addAiWork(work: OrigamiWork) {
  localStorage.setItem(WORKS, JSON.stringify([work, ...readAiWorks()]));
}
