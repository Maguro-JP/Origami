import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

/** active の間、画面を描き直すたびに、前回からの秒数を渡して呼ぶ。 */
export function useTicker(active: boolean, tick: (seconds: number) => void) {
  const latest = useRef(tick);
  latest.current = tick;
  useEffect(() => {
    if (!active) return;
    let previous = performance.now();
    let request = requestAnimationFrame(function loop(now) {
      // 別のタブから戻ったときに、止まっていた時間の分だけ飛ばないようにする。
      latest.current(Math.min(0.1, Math.max(0, now - previous) / 1000));
      previous = now;
      request = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(request);
  }, [active]);
}

/** 要素が画面の中（または margin の分だけ手前）に入っているか。once なら、一度入った後は true のまま。 */
export function useInView(ref: RefObject<Element | null>, { margin = '0px', once = false } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && once) observer.disconnect();
    }, { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin, once]);
  return inView;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
