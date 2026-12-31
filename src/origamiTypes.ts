import type { Model } from './folding/model';

export type Category = '動物' | '植物' | '乗り物' | '建物' | '飾り' | '実用品';

/** ライブラリに載せる作品。 */
export type CatalogWork = {
  /** URL と作品の保存に使うため、公開した後は変えない。 */
  id: string;
  title: string;
  /** 題名の読みがななど、検索でも見つけたい言葉。 */
  reading?: string;
  category: Category;
  difficulty: '初級' | '中級' | '上級';
  time: string;
  description: string;
  paperSize: string;
  materials: string[];
  /** 紙の色。複数枚を使う作品は、1枚目から順に並べる。形は #rrggbb に限る。 */
  colors: string[];
  /** 折り方。工程の図・折る動き・完成図は、すべてここから計算する。 */
  recipe: () => Model;
};

/*
 * ここから下は、AI が作った構成案の形。ブラウザーに保存済みのデータと、
 * 生成 API の応答がこの形なので、項目の名前と意味を変えない。
 */
export type Point2D = { x: number; y: number };
export type CreaseLine = {
  id: string;
  start: Point2D;
  end: Point2D;
  fold: 'valley' | 'mountain' | 'reverse';
  angleDeg?: number;
};
export type StepGeometry = {
  schemaVersion: 1;
  coordinateSystem: 'normalized-0-1';
  paperPolygon: Point2D[];
  creases: CreaseLine[];
};
export type FoldStep = {
  title: string;
  instruction: string;
  fold: 'valley' | 'mountain' | 'reverse';
  geometry?: StepGeometry;
};
export type OrigamiWork = {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  time: string;
  description: string;
  emoji: string;
  steps: FoldStep[];
  paperSize: string;
  paperThicknessMm?: number;
  materials: string[];
};
