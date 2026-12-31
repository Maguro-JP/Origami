import type { OrigamiWork } from './origamiTypes';

export const classicWorks: OrigamiWork[] = [
  {
    id: 'butterfly', title: 'ちょうちょ', category: '動物', difficulty: '初級', time: '7分',
    description: '左右に大きな羽を広げた、定番のちょうちょ。', emoji: '🦋',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '十字の折り筋', instruction: '色の面を下にして置き、縦・横それぞれ半分に折って開き、十字の折り筋をつけます。', fold: 'valley' },
      { title: '三角の折り筋', instruction: '対角線でも半分に折って開き、反対の対角線にも折り筋をつけます。', fold: 'valley' },
      { title: '三角形にたたむ', instruction: '折り筋に沿って左右を内側へ寄せ、二重の三角形にたたみます。', fold: 'valley' },
      { title: '上の羽を作る', instruction: '手前の三角形の左右の角を、頂点より少し上に出るように折り上げます。', fold: 'valley' },
      { title: '羽を整える', instruction: '裏返し、下の頂点を上へ折り上げます。中央を軽くつまみ、左右の羽を広げて形を整えます。', fold: 'mountain' }
    ]
  },
  {
    id: 'dog-face', title: 'いぬの顔', category: '動物', difficulty: '初級', time: '4分',
    description: '垂れ耳が特徴の、簡単な犬の顔。', emoji: '🐶',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（任意）'],
    steps: [
      { title: '三角形に折る', instruction: '色の面を外側にして、対角線で半分に折り三角形にします。', fold: 'valley', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.96,y:0.96},{x:0.04,y:0.96}], creases: [{id:'base',start:{x:0.04,y:0.96},end:{x:0.96,y:0.96},fold:'valley'},{id:'center',start:{x:0.5,y:0.04},end:{x:0.5,y:0.96},fold:'valley'}] } },
      { title: '耳を折る', instruction: '左右の角を斜め下へ折り、垂れた耳を作ります。左右の幅をそろえます。', fold: 'valley', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.96,y:0.96},{x:0.04,y:0.96}], creases: [{id:'left-ear',start:{x:0.04,y:0.96},end:{x:0.28,y:0.58},fold:'valley'},{id:'right-ear',start:{x:0.96,y:0.96},end:{x:0.72,y:0.58},fold:'valley'}] } },
      { title: 'あごを作る', instruction: '下の頂点を少し上へ折り、顔の下側を平らにします。', fold: 'mountain', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.96,y:0.96},{x:0.5,y:0.78},{x:0.04,y:0.96}], creases: [{id:'left-ear',start:{x:0.04,y:0.96},end:{x:0.28,y:0.58},fold:'valley'},{id:'right-ear',start:{x:0.96,y:0.96},end:{x:0.72,y:0.58},fold:'valley'},{id:'chin',start:{x:0.04,y:0.78},end:{x:0.96,y:0.78},fold:'mountain'}] } },
      { title: '顔を仕上げる', instruction: '裏返して目や鼻を描き、耳と輪郭を整えます。', fold: 'mountain', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.96,y:0.96},{x:0.5,y:0.78},{x:0.04,y:0.96}], creases: [{id:'chin',start:{x:0.04,y:0.78},end:{x:0.96,y:0.78},fold:'mountain'}] } }
    ]
  },
  {
    id: 'cat-face', title: 'ねこの顔', category: '動物', difficulty: '初級', time: '4分',
    description: 'ぴんと立った耳がかわいい猫の顔。', emoji: '🐱',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン（任意）'],
    steps: [
      { title: '三角形に折る', instruction: '対角線で半分に折り、三角形にします。長い辺を手前に置きます。', fold: 'valley', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.96,y:0.96},{x:0.04,y:0.96}], creases: [{id:'base',start:{x:0.04,y:0.96},end:{x:0.96,y:0.96},fold:'valley'},{id:'center',start:{x:0.5,y:0.04},end:{x:0.5,y:0.96},fold:'valley'}] } },
      { title: '耳を作る', instruction: '左右の角を斜め上へ折り上げ、猫の耳を作ります。', fold: 'valley', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.78,y:0.42},{x:0.96,y:0.96},{x:0.04,y:0.96},{x:0.22,y:0.42}], creases: [{id:'left-ear',start:{x:0.04,y:0.96},end:{x:0.22,y:0.42},fold:'valley'},{id:'right-ear',start:{x:0.96,y:0.96},end:{x:0.78,y:0.42},fold:'valley'}] } },
      { title: '顔の下を折る', instruction: '下の角を少し上へ折り、顔の輪郭を整えます。', fold: 'mountain', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.78,y:0.42},{x:0.96,y:0.78},{x:0.04,y:0.78},{x:0.22,y:0.42}], creases: [{id:'left-ear',start:{x:0.04,y:0.96},end:{x:0.22,y:0.42},fold:'valley'},{id:'right-ear',start:{x:0.96,y:0.96},end:{x:0.78,y:0.42},fold:'valley'},{id:'chin',start:{x:0.04,y:0.78},end:{x:0.96,y:0.78},fold:'mountain'}] } },
      { title: '表情を描く', instruction: '裏返して目・鼻・ひげを描きます。', fold: 'mountain', geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.04},{x:0.78,y:0.42},{x:0.96,y:0.78},{x:0.04,y:0.78},{x:0.22,y:0.42}], creases: [{id:'chin',start:{x:0.04,y:0.78},end:{x:0.96,y:0.78},fold:'mountain'}] } }
    ]
  },
  {
    id: 'rabbit', title: 'うさぎ', category: '動物', difficulty: '初級', time: '8分',
    description: '長い耳が目印の、飾って楽しめるうさぎ。', emoji: '🐰',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '対角線をつける', instruction: '対角線で半分に折って開き、中心の折り筋をつけます。', fold: 'valley' },
      { title: '左右を中心へ', instruction: '左右の辺を中心線に合わせて折り、細長い凧形にします。', fold: 'valley' },
      { title: '耳を作る', instruction: '上側の細い先端を斜め外側へ折り返し、左右の耳を作ります。', fold: 'valley' },
      { title: '顔と体を整える', instruction: '下側を内側へ折り込んで形を整え、耳を開いて立たせます。', fold: 'reverse' }
    ]
  },
  {
    id: 'fish', title: 'さかな', category: '動物', difficulty: '初級', time: '5分',
    description: '尾びれをつまんで作る、シンプルな魚。', emoji: '🐟',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '三角形に折る', instruction: '対角線で半分に折り、三角形にします。', fold: 'valley' },
      { title: '中心線をつける', instruction: '三角形の左右の角を合わせて軽く折り、中心の目印をつけて開きます。', fold: 'valley' },
      { title: '尾びれを作る', instruction: '左右の角を中心の目印へ向けて折り、先端を少し重ねます。', fold: 'valley' },
      { title: '頭と尾を整える', instruction: '反対側の先端を少し折り返して頭を平らにし、尾びれを左右に開きます。', fold: 'mountain' }
    ]
  },
  {
    id: 'jumping-frog', title: 'ぴょんぴょんカエル', category: '動物', difficulty: '中級', time: '10分',
    description: '背中を押すと跳ねる、遊べる折り紙。', emoji: '🐸',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '折り筋をつける', instruction: '縦横の中心線と対角線を折って開き、折り筋をつけます。', fold: 'valley' },
      { title: '上半分をつぶす', instruction: '上辺を中心線へ寄せ、左右の三角部分を内側へたたんで三角形の屋根を作ります。', fold: 'valley' },
      { title: '前足を作る', instruction: '上の左右の角を斜め外側へ折り、前足を作ります。', fold: 'valley' },
      { title: '胴体を細くする', instruction: '下側の左右の辺を中心線に合わせて折り、細長い胴体にします。', fold: 'valley' },
      { title: '後ろ足とバネ', instruction: '下端を上へ折り、さらに折り返して段差を作ります。後ろ足を左右へ開きます。', fold: 'mountain' }
    ]
  },
  {
    id: 'lily', title: 'ゆりの花', category: '植物', difficulty: '中級', time: '12分',
    description: '四枚の花びらを開いて仕上げる花。', emoji: '🌸',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '基本の折り筋', instruction: '縦横と対角線を折って開き、中心に折り筋を集めます。', fold: 'valley' },
      { title: '予備折り', instruction: '四隅を中心へ折り、折り筋をつけてすべて開きます。', fold: 'valley' },
      { title: '花の基本形', instruction: '折り筋を利用して四つの角を内側へ集め、四枚のひらひらした面を持つ基本形にします。', fold: 'valley' },
      { title: '花びらの土台', instruction: '開く側を下にし、左右の下辺を中心線へ折ります。裏側も同様にします。', fold: 'valley' },
      { title: '花びらを開く', instruction: '上の三角を折って戻し、下の先端を持ち上げて折り筋に沿って細長く開きます。四面すべて繰り返します。', fold: 'reverse' },
      { title: '仕上げ', instruction: '四枚の花びらを外側へゆっくり反らせ、形を整えます。', fold: 'mountain' }
    ]
  },
  {
    id: 'heart', title: 'ハート', category: '飾り', difficulty: '初級', time: '5分',
    description: 'メッセージカードにも添えられる平面のハート。', emoji: '💗',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '半分に折る', instruction: '長方形になるように横半分に折り、開いて中心線をつけます。', fold: 'valley' },
      { title: '下辺を中心へ', instruction: '下辺を中心線に合わせて折り上げます。', fold: 'valley' },
      { title: '裏返して角を折る', instruction: '裏返し、上の左右の角を中心へ向けて斜めに折ります。', fold: 'valley' },
      { title: '丸みをつける', instruction: '上の左右の小さな角を後ろへ折り、中央のくぼみと外側の丸みを整えます。', fold: 'mountain' }
    ]
  },
  {
    id: 'masu-box', title: 'ます箱', category: '飾り', difficulty: '初級', time: '8分',
    description: '小物を入れられる、実用的な四角い箱。', emoji: '📦',
    paperSize: '20cm × 20cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '十字の折り筋', instruction: '縦横半分に折って開き、中心を作ります。', fold: 'valley' },
      { title: '四隅を中心へ', instruction: '四つの角をすべて中心に合わせて折ります。', fold: 'valley' },
      { title: '上下を折る', instruction: '上下の辺を中心に合わせて折り、開きます。', fold: 'valley' },
      { title: '左右を折る', instruction: '左右の辺も中心に合わせて折り、開きます。', fold: 'valley' },
      { title: '箱の側面を立てる', instruction: '向かい合う二つの角を開き、折り筋に沿って側面を立ち上げます。', fold: 'reverse' },
      { title: '端を内側へ', instruction: '残った三角の部分を内側へ折り込み、箱の壁を固定します。反対側も同様にします。', fold: 'reverse' }
    ]
  },
  {
    id: 'fortune-teller', title: 'パクパク（四角いくじ）', category: '飾り', difficulty: '初級', time: '6分',
    description: '指を入れて動かせる、昔ながらの遊び。', emoji: '🎲',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚', 'ペン'],
    steps: [
      { title: '四隅を中心へ', instruction: '色の面を下にし、四隅を中心に合わせて折ります。', fold: 'valley' },
      { title: '裏返してもう一度', instruction: '裏返し、四隅を再び中心に合わせて折ります。', fold: 'valley' },
      { title: '半分に折る', instruction: '長方形になるように半分に折って開き、反対方向にも折り筋をつけます。', fold: 'valley' },
      { title: '指を入れる', instruction: '四つのポケットを指で開き、内側に指を入れて動かせる形に整えます。', fold: 'reverse' }
    ]
  },
  {
    id: 'samurai-helmet', title: 'かぶれる兜', category: '飾り', difficulty: '初級', time: '6分',
    description: '新聞紙など大きな紙でも作れる、端午の節句の定番。', emoji: '⛑️',
    paperSize: '新聞紙または大きめの正方形の紙', materials: ['大きめの正方形の紙 1枚'],
    steps: [
      { title: '三角形に折る', instruction: '正方形の紙を対角線で半分に折り、大きな三角形にします。', fold: 'valley' },
      { title: '左右の角を上へ', instruction: '左右の角を頂点に合わせて折り上げ、ひし形にします。', fold: 'valley' },
      { title: '前立てを作る', instruction: '上に重なった左右の三角形を、それぞれ外側斜め下へ折り返します。', fold: 'valley' },
      { title: 'かぶとの縁', instruction: '手前に残った下の一枚を上へ折り上げます。', fold: 'valley' },
      { title: '内側を固定', instruction: 'もう一枚の下端を折り上げて差し込み、内側を開いて形を整えます。', fold: 'reverse' }
    ]
  },
  {
    id: 'paper-airplane', title: '基本の紙飛行機', category: '乗り物', difficulty: '初級', time: '4分',
    description: 'まっすぐ飛ばしやすい、基本形の紙飛行機。', emoji: '✈️',
    paperSize: 'A4用紙', materials: ['A4などの長方形の紙 1枚'],
    steps: [
      { title: '縦半分に折る', instruction: '長辺を合わせて縦半分に折り、中心線をつけて開きます。', fold: 'valley',
        geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.2,y:0.02},{x:0.8,y:0.02},{x:0.8,y:0.98},{x:0.2,y:0.98}], creases: [{id:'center',start:{x:0.5,y:0.02},end:{x:0.5,y:0.98},fold:'valley'}] } },
      { title: '先端を作る', instruction: '上の左右の角を中心線に合わせて折り、先端を三角形にします。', fold: 'valley',
        geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.02},{x:0.8,y:0.34},{x:0.8,y:0.98},{x:0.2,y:0.98},{x:0.2,y:0.34}], creases: [{id:'left-nose',start:{x:0.2,y:0.02},end:{x:0.5,y:0.34},fold:'valley'},{id:'right-nose',start:{x:0.8,y:0.02},end:{x:0.5,y:0.34},fold:'valley'},{id:'center',start:{x:0.5,y:0.02},end:{x:0.5,y:0.98},fold:'valley'}] } },
      { title: '先端を細くする', instruction: 'できた斜めの辺をもう一度中心線に合わせて折り、細長い先端にします。', fold: 'valley',
        geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.02},{x:0.65,y:0.39},{x:0.8,y:0.47},{x:0.8,y:0.98},{x:0.2,y:0.98},{x:0.2,y:0.47},{x:0.35,y:0.39}], creases: [{id:'left-narrow',start:{x:0.35,y:0.39},end:{x:0.5,y:0.47},fold:'valley'},{id:'right-narrow',start:{x:0.65,y:0.39},end:{x:0.5,y:0.47},fold:'valley'},{id:'center',start:{x:0.5,y:0.02},end:{x:0.5,y:0.98},fold:'valley'}] } },
      { title: '胴体を折る', instruction: '中心線に沿って全体を内側に半分に折ります。', fold: 'valley',
        geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.02},{x:0.65,y:0.39},{x:0.8,y:0.47},{x:0.8,y:0.98},{x:0.2,y:0.98},{x:0.2,y:0.47},{x:0.35,y:0.39}], creases: [{id:'body-fold',start:{x:0.5,y:0.02},end:{x:0.5,y:0.98},fold:'valley'}] } },
      { title: '翼を作る', instruction: '左右それぞれ上の辺を胴体の下辺に合わせて折り、翼を作ります。左右対称に整えます。', fold: 'valley',
        geometry: { schemaVersion: 1, coordinateSystem: 'normalized-0-1', paperPolygon: [{x:0.5,y:0.02},{x:0.57,y:0.42},{x:0.98,y:0.72},{x:0.83,y:0.83},{x:0.58,y:0.72},{x:0.55,y:0.98},{x:0.45,y:0.98},{x:0.42,y:0.72},{x:0.17,y:0.83},{x:0.02,y:0.72},{x:0.43,y:0.42}], creases: [{id:'left-wing',start:{x:0.5,y:0.42},end:{x:0.02,y:0.72},fold:'valley'},{id:'right-wing',start:{x:0.5,y:0.42},end:{x:0.98,y:0.72},fold:'valley'}] } }
    ]
  },
  {
    id: 'waterbomb', title: '風船（ふうせん）', category: '飾り', difficulty: '初級', time: '7分',
    description: '息を吹き込むと立体になる、伝統的な水風船形。', emoji: '🎈',
    paperSize: '15cm × 15cm', materials: ['正方形の折り紙 1枚'],
    steps: [
      { title: '十字と対角線', instruction: '縦横の中心線と二本の対角線を折って開きます。', fold: 'valley' },
      { title: '三角形にたたむ', instruction: '折り筋に沿って左右を内側へ寄せ、二重の三角形にたたみます。', fold: 'valley' },
      { title: '左右を中心へ', instruction: '手前の三角形の左右の角を上の頂点に合わせて折ります。裏側も同様にします。', fold: 'valley' },
      { title: 'ポケットを作る', instruction: '上の左右の角を中心へ折り、できたポケットに先端を差し込みます。裏側も同様にします。', fold: 'reverse' },
      { title: 'ふくらませる', instruction: '底の小さな穴からゆっくり息を吹き込み、四角い風船形に整えます。', fold: 'mountain' }
    ]
  }

  ,
  {
    id: 'cup', title: '紙コップ', category: '実用品', difficulty: '初級', time: '5分',
    description: '水を入れられる簡易カップ。短時間の使用向け。', emoji: '🥤',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚'],
    steps: [
      { title: '三角形に折る', instruction: '正方形の紙を対角線で半分に折り、三角形にします。長い辺を下に置きます。', fold: 'valley' },
      { title: '右角を折る', instruction: '右の角を反対側の斜辺に届くように左へ折ります。', fold: 'valley' },
      { title: '左角を重ねる', instruction: '左の角を反対側へ折り、先ほどの三角形に重ねます。', fold: 'valley' },
      { title: '口を開く', instruction: '上側の一枚を手前へ折り下げ、反対側も同様に折り込みます。上部を開いて底を平らに整えます。', fold: 'reverse' }
    ]
  },
  {
    id: 'envelope', title: '簡単な封筒', category: '実用品', difficulty: '初級', time: '6分',
    description: '小さなメモやカードを入れられる封筒。', emoji: '✉️',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚'],
    steps: [
      { title: 'ひし形に置く', instruction: '紙を色の面を下にして、角が上下左右を向くように置きます。', fold: 'valley' },
      { title: '左右を折る', instruction: '左右の角を中心より少し重なる位置まで折ります。', fold: 'valley' },
      { title: '下を折り上げる', instruction: '下の角を上へ折り、左右の重なりを覆います。', fold: 'valley' },
      { title: '上をふたにする', instruction: '上の角を下へ折り、封筒のふたを作ります。必要に応じて差し込んで留めます。', fold: 'mountain' }
    ]
  },
  {
    id: 'corner-bookmark', title: '三角しおり', category: '実用品', difficulty: '初級', time: '3分',
    description: '本のページの角にかぶせるシンプルなしおり。', emoji: '🔖',
    paperSize: '7.5cm × 7.5cm', materials: ['正方形の紙 1枚'],
    steps: [
      { title: '三角形に折る', instruction: '正方形を対角線で半分に折り、三角形にします。', fold: 'valley' },
      { title: '角を上へ折る', instruction: '手前の三角形の左右の角を頂点に合わせて折り上げます。', fold: 'valley' },
      { title: 'ポケットを作る', instruction: '上の一枚の頂点を下へ折り、中央にポケットを作ります。', fold: 'mountain' },
      { title: '端を差し込む', instruction: '左右の角をポケットの中へ差し込み、三角形の形を整えます。', fold: 'reverse' }
    ]
  },
  {
    id: 'pinwheel', title: 'かざぐるま', category: '飾り', difficulty: '初級', time: '6分',
    description: '風を受けて回る、懐かしい紙のかざぐるま。', emoji: '🎐',
    paperSize: '15cm × 15cm', materials: ['正方形の紙 1枚', '留め具（別途）', 'ストローまたは棒'],
    steps: [
      { title: '対角線を折る', instruction: '二本の対角線を折って開き、中心に折り筋をつけます。', fold: 'valley' },
      { title: '切り込みを入れる', instruction: '四隅から中心へ向けて、中心の手前まで切り込みを入れます。※はさみを使用します。', fold: 'valley' },
      { title: '羽を集める', instruction: '各三角形の同じ側の角を一つおきに中心へ集めます。折り筋は強くつけすぎないようにします。', fold: 'valley' },
      { title: '中心を留める', instruction: '集めた角を留め具で固定し、棒に取り付けて羽が自由に回るようにします。', fold: 'reverse' }
    ]
  },
  {
    id: 'ninja-star', title: '手裏剣', category: '飾り', difficulty: '中級', time: '10分',
    description: '同じ形のパーツを二つ組み合わせる伝統的な手裏剣。', emoji: '✴️',
    paperSize: '7.5cm × 15cm（各パーツ）', materials: ['長方形の紙 2枚'],
    steps: [
      { title: '縦半分に折る', instruction: 'それぞれの紙を縦半分に折って細長くし、さらに横半分に折って中心をつけます。', fold: 'valley' },
      { title: '反対向きの角を折る', instruction: '一枚目は上を右、下を左へ斜めに折ります。二枚目は上下を逆向きに折ります。', fold: 'valley' },
      { title: '二つのパーツを重ねる', instruction: '二つのパーツを直角に重ね、中央で交差させます。', fold: 'valley' },
      { title: '先端を差し込む', instruction: '上下の三角の先端を相手パーツのポケットへ差し込み、裏返して反対側も固定します。', fold: 'reverse' },
      { title: '形を整える', instruction: '四方向へ均等に広げ、中央を押さえて形を整えます。', fold: 'mountain' }
    ]
  }

];
import { expandedWorks } from './expandedWorks';
classicWorks.push(...expandedWorks);
