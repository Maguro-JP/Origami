/** 選べる言語。足すときは、ここに名前を足し、型のエラーが出た所に訳を書く。 */
export const LANGUAGES = { ja: '日本語', en: 'English' } as const;
export type Language = keyof typeof LANGUAGES;

const LANGUAGE = 'origami:language';
export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(LANGUAGES, value);

/** 最初に表示する言語。URL の ?lang=、前に選んだ言語、ブラウザーの言語の順に見る。どれも無ければ英語にする。 */
export function chooseLanguage(search: string, stored: string | null, preferred: readonly string[]): Language {
  const fromUrl = new URLSearchParams(search).get('lang');
  return [fromUrl, stored, ...preferred.map(tag => tag.toLowerCase().split('-')[0])].find(isLanguage) ?? 'en';
}

export function readLanguage(): Language {
  let stored: string | null = null;
  // 保存先を使えないブラウザーでも、表示は続ける。
  try { stored = localStorage.getItem(LANGUAGE); } catch { /* 前に選んだ言語は無いものとして扱う */ }
  return chooseLanguage(window.location.search, stored, navigator.languages ?? [navigator.language]);
}

/** 選んだ言語を覚える。URL の ?lang= は、読み直したときに選び直した言語より優先されるため外す。 */
export function saveLanguage(language: Language) {
  try { localStorage.setItem(LANGUAGE, language); } catch { /* 開いている間だけ切り替わる */ }
  const url = new URL(window.location.href);
  if (!url.searchParams.has('lang')) return;
  url.searchParams.delete('lang');
  window.history.replaceState(window.history.state, '', url);
}
