import { useSyncExternalStore } from 'react';

/** step は、0 から始まる工程の番号。最後の工程より1つ大きい番号は、完成の画面を表す。 */
export type Route = { page: 'library' } | { page: 'work'; id: string; step: number };

export const LIBRARY = '#/';
export const workHref = (id: string, step = 0) => `#/works/${encodeURIComponent(id)}${step ? `/${step + 1}` : ''}`;

export function parseRoute(hash: string): Route {
  const [page, id, step] = hash.replace(/^#\/?/, '').split('/');
  if (page !== 'works' || !id) return { page: 'library' };
  const number = Number.parseInt(step ?? '1', 10);
  try {
    return { page: 'work', id: decodeURIComponent(id), step: Number.isFinite(number) ? Math.max(0, number - 1) : 0 };
  } catch {
    // 途中で切れたURLなど、文字に戻せないとき。
    return { page: 'library' };
  }
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('hashchange', notify);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('hashchange', notify);
  };
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);

/** 履歴を増やさずに移る。工程を進めるたびに履歴が増えると、「戻る」で一覧に帰れなくなる。 */
export function replaceRoute(href: string) {
  if (href === window.location.hash) return;
  window.history.replaceState(window.history.state, '', href);
  notify();
}
