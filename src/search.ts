import type { CatalogWork, OrigamiWork } from './origamiTypes';

export type Filter = { query: string; category: string; onlySaved: boolean };
export const NO_FILTER: Filter = { query: '', category: '', onlySaved: false };

/** 全角と半角、大文字と小文字、カタカナとひらがなの違いをそろえる。 */
const normalize = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const searchText = (work: CatalogWork | OrigamiWork) => normalize([work.title, 'reading' in work ? work.reading : '', work.category, work.description].join(' '));

/** 条件に合う作品。空白で区切った言葉は、すべて含むものだけを残す。 */
export function searchWorks<T extends CatalogWork | OrigamiWork>(works: readonly T[], { query, category, onlySaved }: Filter, savedIds: readonly string[]): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return works.filter(work => (!category || work.category === category) && (!onlySaved || savedIds.includes(work.id))
    && words.every(word => searchText(work).includes(word)));
}
