import { searchableText } from './i18n';
import type { CatalogWork, OrigamiWork } from './origamiTypes';

export type Filter = { query: string; category: string; onlySaved: boolean };
export const NO_FILTER: Filter = { query: '', category: '', onlySaved: false };

/** 全角と半角、大文字と小文字、カタカナとひらがなの違いをそろえる。 */
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** 英字の言葉は、単語の頭だけを見る。途中も見ると、car で card の作品まで出てしまう。 */
const has = (text: string, word: string) => /^[a-z0-9]+$/.test(word) ? new RegExp(`\\b${word}`).test(text) : text.includes(word);

/** 条件に合う作品。空白で区切った言葉は、すべて含むものだけを残す。 */
export function searchWorks<T extends CatalogWork | OrigamiWork>(works: readonly T[], { query, category, onlySaved }: Filter, savedIds: readonly string[]): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return works.filter(work => {
    if ((category && work.category !== category) || (onlySaved && !savedIds.includes(work.id))) return false;
    const text = words.length ? normalize(searchableText(work)) : '';
    return words.every(word => has(text, word));
  });
}
