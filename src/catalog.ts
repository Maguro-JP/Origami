import { classicWorks } from './classicWorks';
import { expandedWorks } from './expandedWorks';
import type { Model } from './folding/model';
import type { CatalogWork, Category } from './origamiTypes';

/** ライブラリに並ぶ全作品。作品を足すときは、元の2つの配列のどちらか一方だけに書く。 */
export const catalog: readonly CatalogWork[] = [...classicWorks, ...expandedWorks];
export const categories: readonly Category[] = ['動物', '植物', '乗り物', '建物', '飾り', '実用品'];

export const findWork = (id: string) => catalog.find(work => work.id === id);

const models = new Map<string, Model>();
/** 作品を折った結果。計算は、最初に使うときの1回だけ行う。 */
export function modelOf(work: CatalogWork): Model {
  const model = models.get(work.id) ?? work.recipe();
  models.set(work.id, model);
  return model;
}

/** 折り終えた後に薦める作品。同じ分類を先に、足りなければほかの分類から選ぶ。 */
export function relatedWorks(work: CatalogWork, count = 4): CatalogWork[] {
  const others = [...catalog.slice(catalog.indexOf(work) + 1), ...catalog.slice(0, catalog.indexOf(work))];
  return [...others.filter(w => w.category === work.category), ...others.filter(w => w.category !== work.category)].slice(0, count);
}
