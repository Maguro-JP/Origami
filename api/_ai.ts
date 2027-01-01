// 名前が _ で始まるファイルは、公開先で URL を持たない。api/ の中だけで使う部品を置く。

/** 合言葉の長さの下限。短いと、総当たりで当てられてしまう。 */
const MIN_PASSPHRASE_LENGTH = 16;
/** 合言葉の長さの上限。受け取る側も同じ長さで断るので、これより長い合言葉は使えない。 */
export const MAX_PASSPHRASE_LENGTH = 200;

/**
 * AI を動かすための設定。そろっていなければ null を返す。
 *
 * API キーだけで動くと、URL を知っている人なら誰でも使え、その料金が持ち主にかかる。
 * そのため、使う人を確かめる合言葉も決めてあるときだけ動かす。
 */
export function aiSettings() {
  const { OPENAI_API_KEY: apiKey, AI_PASSPHRASE: passphrase, OPENAI_MODEL: model } = process.env;
  if (!apiKey || !passphrase) return null;
  if (passphrase.length < MIN_PASSPHRASE_LENGTH || passphrase.length > MAX_PASSPHRASE_LENGTH) return null;
  return { apiKey, passphrase, model: model || 'gpt-6-luna' };
}
