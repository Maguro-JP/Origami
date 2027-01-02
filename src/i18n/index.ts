import { createContext, useContext } from 'react';
import { modelOf } from '../catalog';
import type { CatalogWork, OrigamiWork } from '../origamiTypes';
import { classicTexts } from './en/classicTexts';
import { expandedTexts } from './en/expandedTexts';
import { LANGUAGES } from './languages';
import type { Language } from './languages';
import { MESSAGES } from './messages';

export type StepText = { title: string; instruction: string };
/** 日本語以外の、作品の文。折り方の工程と同じ数だけ steps を並べる。 */
export type WorkTranslation = {
  title: string;
  /** 題名のほかに、検索で見つけたい言葉。 */
  keywords?: string;
  time: string;
  description: string;
  paperSize: string;
  materials: string[];
  steps: StepText[];
};

/** 日本語は、作品の情報と折り方に書いてある文をそのまま使う。 */
const TRANSLATIONS: Record<Exclude<Language, 'ja'>, Record<string, WorkTranslation>> = { en: { ...classicTexts, ...expandedTexts } };
const translationOf = (id: string, language: Language): WorkTranslation | undefined =>
  language !== 'ja' && Object.hasOwn(TRANSLATIONS[language], id) ? TRANSLATIONS[language][id] : undefined;

export const LanguageContext = createContext<Language>('ja');
export const useLanguage = () => useContext(LanguageContext);
export const useMessages = () => MESSAGES[useLanguage()];

type WorkText = Pick<CatalogWork, 'title' | 'time' | 'description' | 'paperSize' | 'materials'>;
/** 作品の文。AI が作った作品は訳が無いので、作ったときの文のまま返す。 */
export const workText = (work: CatalogWork | OrigamiWork, language: Language): WorkText => translationOf(work.id, language) ?? work;

/** 工程の題名と説明。並びは折り方の工程と同じ。 */
export const stepTexts = (work: CatalogWork, language: Language): readonly StepText[] => translationOf(work.id, language)?.steps ?? modelOf(work).steps;

/** 表に無い言葉は、元のまま返す。AI の作品では、難しさに決まっていない言葉が入ることがある。 */
export const lookUp = (table: Record<string, string>, word: string) => Object.hasOwn(table, word) ? table[word] : word;

/** 検索の対象にする文。どの言語の言葉でも見つかるよう、すべての言語の文をつなげる。 */
export function searchableText(work: CatalogWork | OrigamiWork): string {
  const own = [work.title, 'reading' in work ? work.reading : '', work.category, work.description];
  const others = (Object.keys(LANGUAGES) as Language[]).flatMap(language => {
    const text = translationOf(work.id, language);
    return text ? [text.title, text.keywords, text.description, lookUp(MESSAGES[language].categories, work.category)] : [];
  });
  return [...own, ...others].filter(Boolean).join(' ');
}
