import type { CatalogWork } from './origamiTypes';
import { goldfish } from './recipes/animals';
import { bow, modularCube } from './recipes/ornaments';
import { iris, sakura, tulipBloom } from './recipes/plants';
import { coaster, pocketBook } from './recipes/tools';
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
];
