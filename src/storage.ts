import { useEffect, useRef, useState } from 'react';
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

const isText = (value: unknown): value is string => typeof value === 'string';
/** 画面に出す項目が、どれも表示できる形か。 */
const isWork = (value: unknown): value is OrigamiWork => {
  if (typeof value !== 'object' || value === null) return false;
  const work = value as Partial<OrigamiWork>;
  return isText(work.id) && isText(work.title) && Array.isArray(work.materials) && work.materials.every(isText)
    && [work.category, work.difficulty, work.time, work.description, work.paperSize].every(item => item === undefined || isText(item))
    && Array.isArray(work.steps) && work.steps.every(step => !!step && isText(step.title) && isText(step.instruction));
};

/** 保存した作品のID。 */
export function useSavedIds() {
  const [ids, setIds] = useState(() => readList(SAVED, isText));
  const unsaved = useRef(false);
  useEffect(() => {
    // 別のタブで変えた内容を、こちらのタブにも反映する。
    const sync = (event: StorageEvent) => { if (event.key === SAVED) setIds(readList(SAVED, isText)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const toggle = (id: string) => {
    // 別のタブで足した分を消さないよう、保存先の内容を元にする。保存できないブラウザーでは、開いている間だけ画面の側で覚えておく。
    const current = unsaved.current ? ids : readList(SAVED, isText);
    const next = current.includes(id) ? current.filter(other => other !== id) : [...current, id];
    setIds(next);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); unsaved.current = false; } catch { unsaved.current = true; }
  };
  return { ids, toggle };
}

/** 以前に AI で作り、このブラウザーに保存した作品。 */
export const readAiWorks = () => readList(WORKS, isWork);
export function addAiWork(work: OrigamiWork) {
  localStorage.setItem(WORKS, JSON.stringify([work, ...readAiWorks()]));
}
