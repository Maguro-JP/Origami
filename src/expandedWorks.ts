import type { CatalogWork } from './origamiTypes';
import { goldfish } from './recipes/animals';
import { bow, modularCube } from './recipes/ornaments';
import { iris, sakura, tulipBloom } from './recipes/plants';
import { coaster, pocketBook } from './recipes/tools';
import { flappingBird, penguin, pig, swan, wallet, whale } from './recipes/traditionalMore';
import { cicada, hakama, morningGlory, piano, sanbo, trickBoat, twinBoat, yakko } from './recipes/traditional';
import { sailboat, simpleHouse } from './recipes/vehicles';

/** 定番に続けて並べる作品。 */
export const expandedWorks: CatalogWork[] = [
  {
    id: 'tadpole-fish', title: '金魚', reading: 'きんぎょ', category: '動物', difficulty: '初級', time: '8分',
    description: '尾びれを広げて仕上げる、夏の飾りにもぴったりの金魚。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（目を描く場合）'], colors: ['#e6492d'], recipe: goldfish,
  },
  {
    id: 'sakura', title: '桜の花', reading: 'さくらのはな', category: '植物', difficulty: '中級', time: '12分',
    description: '折って切って開くと五枚の花びらになる、春らしい花。',
    paperSize: '7.5cm × 7.5cm', materials: ['正方形の折り紙 1枚', 'はさみ'], colors: ['#f5a9be'], recipe: sakura,
  },
  {
    id: 'iris', title: 'あやめ', category: '植物', difficulty: '中級', time: '15分',
    description: '細長い花びらが特徴の伝統的な折り花。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#7f68c6'], recipe: iris,
  },
  {
    id: 'tulip-bloom', title: '立体チューリップ', reading: 'りったいちゅーりっぷ', category: '植物', difficulty: '初級', time: '8分',
    description: '息を吹き込んで花びらをふくらませる立体の花。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#f4a62a'], recipe: tulipBloom,
  },
  {
    id: 'sailboat', title: 'ヨット', category: '乗り物', difficulty: '初級', time: '7分',
    description: '大小二枚の白い帆を立てたヨット。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#3a86c8'], recipe: sailboat,
  },
  {
    id: 'simple-house', title: '家', reading: 'いえ', category: '建物', difficulty: '初級', time: '5分',
    description: '大きな屋根と白い壁を一枚で作る簡単な家。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（窓やドアを描く場合）'], colors: ['#d2603f'], recipe: simpleHouse,
  },
  {
    id: 'pocket-book', title: 'ポケット', category: '実用品', difficulty: '初級', time: '5分',
    description: 'メモや小さなカードを入れられる紙のポケット。',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚'], colors: ['#86a84f'], recipe: pocketBook,
  },
  {
    id: 'coaster', title: '四角いコースター', reading: 'しかくいこーすたー', category: '実用品', difficulty: '初級', time: '4分',
    description: '折り重ねて厚みを出す、簡単な紙コースター。',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚'], colors: ['#c27b45'], recipe: coaster,
  },
  {
    id: 'bow', title: 'リボン', category: '飾り', difficulty: '初級', time: '6分',
    description: 'じゃばらに折って作る、プレゼントに添えたいリボン。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', '帯にする細い紙 1本', 'のり'], colors: ['#e0405a', '#f4b52e'], recipe: bow,
  },
  {
    id: 'modular-cube', title: 'ユニットキューブ', reading: '立方体 りっぽうたい', category: '飾り', difficulty: '中級', time: '20分',
    description: '同じパーツを組み合わせて作る立方体。',
    paperSize: '7.5cm × 7.5cm（各パーツ）', materials: ['正方形の紙 6枚（3色を2枚ずつ）'], colors: ['#e8553a', '#3f8f8a', '#f2b632'], recipe: modularCube,
  },
  {
    id: 'yakko', title: 'やっこさん', category: '飾り', difficulty: '初級', time: '8分',
    description: '両そでを広げた、着物姿の人の形。袴と組み合わせて飾れます。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#2f6fb5'], recipe: yakko,
  },
  {
    id: 'hakama', title: '袴', reading: 'はかま', category: '飾り', difficulty: '中級', time: '10分',
    description: 'やっこさんに合わせる、2本の足が並んだ袴。同じ大きさの紙で折ります。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'のり（やっこさんと組み合わせる場合）'], colors: ['#3b4a7a'], recipe: hakama,
  },
  {
    id: 'trick-boat', title: 'だまし舟', reading: 'だましぶね', category: '乗り物', difficulty: '中級', time: '12分',
    description: '帆をつまんで目を閉じている間に、帆が舟の先に変わる、手品のような舟。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#d9482b'], recipe: trickBoat,
  },
  {
    id: 'catamaran', title: '二そう舟', reading: 'にそうぶね', category: '乗り物', difficulty: '中級', time: '10分',
    description: '2つの舟が横に並んでつながった舟。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#2a8c8c'], recipe: twinBoat,
  },
  {
    id: 'cicada', title: 'セミ', reading: 'せみ 蝉', category: '動物', difficulty: '初級', time: '6分',
    description: '羽をたたんで木にとまる、夏のセミ。白い帯が模様になります。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（目を描く場合）'], colors: ['#8a5a34'], recipe: cicada,
  },
  {
    id: 'sanbo', title: '三方', reading: 'さんぼう', category: '実用品', difficulty: '上級', time: '18分',
    description: 'お供えをのせる台の形をした、耳つきの箱。豆やお菓子を入れられます。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#c9543f'], recipe: sanbo,
  },
  {
    id: 'piano', title: 'ピアノ', category: '飾り', difficulty: '初級', time: '8分',
    description: '左右の壁で立つ、小さなピアノ。鍵盤はペンで描きます。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（鍵盤を描く場合）'], colors: ['#4a4541'], recipe: piano,
  },
  {
    id: 'morning-glory', title: 'あさがお', reading: '朝顔', category: '植物', difficulty: '初級', time: '4分',
    description: '真ん中に白いひし形の模様が出る、夏の花。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#6a5fc9'], recipe: morningGlory,
  },
  {
    id: 'swan', title: '白鳥', reading: 'はくちょう', category: '動物', difficulty: '初級', time: '6分',
    description: '長い首をすっと伸ばした、白い体の鳥。紙の色は羽の模様になります。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#5b9bd0'], recipe: swan,
  },
  {
    id: 'whale', title: 'くじら', reading: '鯨', category: '動物', difficulty: '初級', time: '5分',
    description: '大きな頭と、ぴょんと上がった尾。5工程で折れます。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', '白いペンか丸シール（目をつける場合）'], colors: ['#2f6f9f'], recipe: whale,
  },
  {
    id: 'penguin', title: 'ペンギン', category: '動物', difficulty: '初級', time: '6分',
    description: '白いおなかと色の背中で、足元を開くと立つペンギン。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', '白いペンか丸シール（目をつける場合）'], colors: ['#3a4a63'], recipe: penguin,
  },
  {
    id: 'flapping-bird', title: 'はばたく鳥', reading: 'はばたくとり', category: '動物', difficulty: '中級', time: '12分',
    description: '尾を引くと羽が動く鳥。途中までは鶴と同じ折り方です。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#d9603b'], recipe: flappingBird,
  },
  {
    id: 'pig', title: 'ぶた', reading: '豚', category: '動物', difficulty: '中級', time: '12分',
    description: '4本の足で立つ、なだらかな背中のぶた。途中までは二そう舟と同じ折り方です。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（目を描く場合）'], colors: ['#e58a9b'], recipe: pig,
  },
  {
    id: 'wallet', title: '財布', reading: 'さいふ', category: '実用品', difficulty: '初級', time: '7分',
    description: 'おみせやさんごっこに使える、白いふちの財布。',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'], colors: ['#b5483a'], recipe: wallet,
  },
];
