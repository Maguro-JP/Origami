export type FoldStep = { title: string; instruction: string; fold: 'valley' | 'mountain' | 'reverse' };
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
