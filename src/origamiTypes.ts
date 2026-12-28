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
