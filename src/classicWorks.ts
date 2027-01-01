import type { CatalogWork } from './origamiTypes';
import { butterfly, catFace, dogFace, fish, fox, jumpingFrog, rabbit } from './recipes/animals';
import { crane } from './recipes/crane';
import { fortuneTeller, heart, masuBox, ninjaStar, pinwheel, samuraiHelmet, star, waterbomb } from './recipes/ornaments';
import { lily, tulip } from './recipes/plants';
import { cornerBookmark, cup, envelope } from './recipes/tools';
import { boat, paperAirplane } from './recipes/vehicles';

/** 昔から親しまれている定番の作品。 */
export const classicWorks: CatalogWork[] = [
  {
    id: 'crane', title: '伝統的な鶴', reading: 'つる', category: '動物', difficulty: '中級', time: '15分',
    description: '折り紙の定番。羽を広げた美しい鶴。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#dd3a22'], recipe: crane,
  },
  {
    id: 'fox', title: 'きつねの顔', reading: 'きつねのかお', category: '動物', difficulty: '初級', time: '5分',
    description: '一枚の紙からできるかわいいきつねの顔。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（顔を描く場合）'], colors: ['#ef7f2d'], recipe: fox,
  },
  {
    id: 'tulip', title: 'チューリップ', category: '植物', difficulty: '初級', time: '8分',
    description: '花と茎を組み合わせて飾れるチューリップ。',
    paperSize: '花 11.8cm × 11.8cm、葉 15cm × 15cm',
    materials: ['花の色の折り紙 1枚（ひと回り小さいもの）', '緑の折り紙 1枚', 'のりまたはテープ'], colors: ['#e2574c', '#3f8f5b'], recipe: tulip,
  },
  {
    id: 'boat', title: '紙の船', reading: 'かみのふね', category: '乗り物', difficulty: '初級', time: '6分',
    description: '開くと船の形になる昔ながらの紙の船。',
    paperSize: 'A4用紙', materials: ['長方形の紙 1枚'], colors: ['#2f7fb8'], recipe: boat,
  },
  {
    id: 'star', title: 'ラッキースター', reading: 'ほし', category: '飾り', difficulty: '中級', time: '12分',
    description: '細長い紙から作る、ぷっくり立体的な星。',
    paperSize: '幅1cm、長さ25cmくらいの細長い紙', materials: ['細長い紙 1本'], colors: ['#f5bd35'], recipe: star,
  },
  {
    id: 'butterfly', title: 'ちょうちょ', category: '動物', difficulty: '初級', time: '7分',
    description: '左右に大きな羽を広げた、定番のちょうちょ。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#8a72c8'], recipe: butterfly,
  },
  {
    id: 'dog-face', title: 'いぬの顔', reading: 'いぬのかお', category: '動物', difficulty: '初級', time: '4分',
    description: '垂れ耳が特徴の、簡単な犬の顔。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（顔を描く場合）'], colors: ['#c98a4b'], recipe: dogFace,
  },
  {
    id: 'cat-face', title: 'ねこの顔', reading: 'ねこのかお', category: '動物', difficulty: '初級', time: '4分',
    description: 'ぴんと立った耳がかわいい猫の顔。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（顔を描く場合）'], colors: ['#eba63e'], recipe: catFace,
  },
  {
    id: 'rabbit', title: 'うさぎ', category: '動物', difficulty: '初級', time: '8分',
    description: '長い耳が目印の、飾って楽しめるうさぎの顔。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（顔を描く場合）'], colors: ['#f2a3ad'], recipe: rabbit,
  },
  {
    id: 'fish', title: 'さかな', reading: '魚', category: '動物', difficulty: '初級', time: '6分',
    description: '丸い体に小さな尾びれが付いた、シンプルな魚。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（目を描く場合）'], colors: ['#3b9bb3'], recipe: fish,
  },
  {
    id: 'jumping-frog', title: 'ぴょんぴょんカエル', reading: '蛙', category: '動物', difficulty: '中級', time: '10分',
    description: 'おしりを押すと跳ねる、遊べる折り紙。',
    paperSize: '7.5cm × 15cm', materials: ['正方形の折り紙を半分に切ったもの 1枚', 'ペン（目を描く場合）'], colors: ['#62a744'], recipe: jumpingFrog,
  },
  {
    id: 'lily', title: 'ゆりの花', reading: 'ゆりのはな', category: '植物', difficulty: '中級', time: '15分',
    description: '四枚の花びらを開いて仕上げる花。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#f08fa8'], recipe: lily,
  },
  {
    id: 'heart', title: 'ハート', category: '飾り', difficulty: '初級', time: '5分',
    description: 'メッセージカードにも添えられる平面のハート。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#e0405a'], recipe: heart,
  },
  {
    id: 'masu-box', title: 'ます箱', reading: 'ますばこ はこ', category: '飾り', difficulty: '初級', time: '8分',
    description: '小物を入れられる、実用的な四角い箱。',
    paperSize: '20cm × 20cm', materials: ['正方形の折り紙 1枚'], colors: ['#4678b4'], recipe: masuBox,
  },
  {
    id: 'fortune-teller', title: 'パクパク（四角いくじ）', reading: 'しかくいくじ', category: '飾り', difficulty: '初級', time: '6分',
    description: '指を入れて動かせる、昔ながらの遊び。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（くじを書く場合）'], colors: ['#35a08f'], recipe: fortuneTeller,
  },
  {
    id: 'samurai-helmet', title: 'かぶれる兜', reading: 'かぶと', category: '飾り', difficulty: '初級', time: '6分',
    description: '新聞紙など大きな紙でも作れる、端午の節句の定番。',
    paperSize: '新聞紙または大きめの正方形の紙', materials: ['大きめの正方形の紙 1枚'], colors: ['#3f7fae'], recipe: samuraiHelmet,
  },
  {
    id: 'paper-airplane', title: '基本の紙飛行機', reading: 'かみひこうき', category: '乗り物', difficulty: '初級', time: '4分',
    description: 'まっすぐ飛ばしやすい、基本形の紙飛行機。',
    paperSize: 'A4用紙', materials: ['A4などの長方形の紙 1枚'], colors: ['#5aa7dd'], recipe: paperAirplane,
  },
  {
    id: 'waterbomb', title: '風船（ふうせん）', reading: 'かみふうせん', category: '飾り', difficulty: '初級', time: '7分',
    description: '息を吹き込むと立体になる、昔ながらの紙風船。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#ee6b43'], recipe: waterbomb,
  },
  {
    id: 'cup', title: '紙コップ', reading: 'かみこっぷ', category: '実用品', difficulty: '初級', time: '5分',
    description: '水を入れられる簡易カップ。短時間の使用向け。',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚'], colors: ['#58b09f'], recipe: cup,
  },
  {
    id: 'envelope', title: '簡単な封筒', reading: 'ふうとう', category: '実用品', difficulty: '初級', time: '6分',
    description: '小さなメモやカードを入れられる封筒。',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚', 'のりまたはシール'], colors: ['#e0907c'], recipe: envelope,
  },
  {
    id: 'corner-bookmark', title: '三角しおり', reading: 'さんかくしおり', category: '実用品', difficulty: '初級', time: '3分',
    description: '本のページの角にかぶせるシンプルなしおり。',
    paperSize: '7.5cm × 7.5cm', materials: ['正方形の紙 1枚'], colors: ['#5a9e6f'], recipe: cornerBookmark,
  },
  {
    id: 'pinwheel', title: 'かざぐるま', category: '飾り', difficulty: '初級', time: '6分',
    description: '風を受けて回る、懐かしい紙のかざぐるま。',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚', 'はさみ', '押しピンなどの留め具', 'ストローまたは棒'], colors: ['#e8452f', '#b58a5a'], recipe: pinwheel,
  },
  {
    id: 'ninja-star', title: '手裏剣', reading: 'しゅりけん', category: '飾り', difficulty: '中級', time: '10分',
    description: '同じ形のパーツを二つ組み合わせる伝統的な手裏剣。',
    paperSize: '7.5cm × 15cm（各パーツ）', materials: ['同じ大きさの長方形の紙 2枚（色違い）'], colors: ['#dd3a22', '#8d97a8'], recipe: ninjaStar,
  },
];
