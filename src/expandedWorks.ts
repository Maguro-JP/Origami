import type { OrigamiWork } from './origamiTypes';

export const expandedWorks: OrigamiWork[] = [
  { id:'tadpole-fish', title:'金魚', category:'動物', difficulty:'初級', time:'7分', description:'尾びれを広げて仕上げる、夏の飾りにもぴったりの金魚。', emoji:'🐠', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚','ペン（任意）'], steps:[
    {title:'三角に折る',instruction:'色の面を下にして対角線で半分に折り、三角形にします。',fold:'valley'},
    {title:'中心線をつける',instruction:'左右の角を軽く合わせて中心に印をつけ、開きます。',fold:'valley'},
    {title:'尾びれを作る',instruction:'右側の角を中心の印へ向けて折り、反対側も同じ幅で折ります。',fold:'valley'},
    {title:'尾を広げる',instruction:'後端の重なった部分を左右へ開き、尾びれの形を整えます。',fold:'reverse'},
    {title:'顔を仕上げる',instruction:'先端を少し内側へ折って丸みをつけ、目を描きます。',fold:'mountain'}
  ]},
  { id:'sakura', title:'桜の花', category:'植物', difficulty:'中級', time:'12分', description:'五つの花びらを折り出す、春らしい平面の花。', emoji:'🌸', paperSize:'7.5cm × 7.5cm', materials:['正方形の折り紙 1枚','はさみ'], steps:[
    {title:'三角形に折る',instruction:'対角線で半分に折り、三角形にします。',fold:'valley'},
    {title:'五等分の目安を作る',instruction:'三角形の底辺をおよそ三等分する位置を目安に、左右の角を中央寄りへ折ります。左右対称にします。',fold:'valley'},
    {title:'重ねて折る',instruction:'左右の辺を重ねるように折り、細い扇形に整えます。',fold:'valley'},
    {title:'花びらの輪郭を切る',instruction:'開く側の上端を丸く切ります。切る前に折り重なりがずれないよう押さえます。',fold:'mountain'},
    {title:'開いて整える',instruction:'破れないようにゆっくり開き、五枚の花びらを平らに整えます。',fold:'reverse'}
  ]},
  { id:'iris', title:'あやめ', category:'植物', difficulty:'中級', time:'15分', description:'細長い花びらが特徴の伝統的な折り花。', emoji:'🪻', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚'], steps:[
    {title:'基本の折り筋',instruction:'縦横と対角線を折って開き、中心に折り筋を集めます。',fold:'valley'},
    {title:'鶴の基本形',instruction:'折り筋に沿って四隅を中心へ集め、二重の正方形にたたみます。',fold:'valley'},
    {title:'細いひし形にする',instruction:'開く側を下にし、左右の辺を中心線へ合わせて折ります。裏側も同様にします。',fold:'valley'},
    {title:'花びらを引き出す',instruction:'上の三角を折って戻し、下の先端を持ち上げて細長く開きます。四面すべて繰り返します。',fold:'reverse'},
    {title:'花びらを開く',instruction:'四本の先端を外側へゆるやかに折り返し、花の形に整えます。',fold:'mountain'}
  ]},
  { id:'tulip-bloom', title:'立体チューリップ', category:'植物', difficulty:'初級', time:'8分', description:'息を吹き込んで花びらをふくらませる立体の花。', emoji:'🌷', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚'], steps:[
    {title:'対角線を折る',instruction:'対角線で二度折って開き、折り筋をつけます。',fold:'valley'},
    {title:'三角形にたたむ',instruction:'折り筋を使って左右を内側へ寄せ、二重三角形にします。',fold:'valley'},
    {title:'左右を中心へ',instruction:'手前の左右の角を上の頂点へ合わせます。裏側も同様にします。',fold:'valley'},
    {title:'花びらを差し込む',instruction:'左右の角を中心へ折り、片側の先端を反対側のポケットへ差し込みます。裏側も同様にします。',fold:'reverse'},
    {title:'ふくらませる',instruction:'底の穴から少しずつ息を吹き込み、四枚の花びらを外へ開いて整えます。',fold:'mountain'}
  ]},
  { id:'sailboat', title:'ヨット', category:'乗り物', difficulty:'初級', time:'6分', description:'帆を立てたシンプルなヨット。', emoji:'⛵', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚'], steps:[
    {title:'三角形に折る',instruction:'対角線で半分に折り、三角形にします。',fold:'valley'},
    {title:'帆を作る',instruction:'上の一枚の角を斜め上へ折り上げ、帆の形を作ります。',fold:'valley'},
    {title:'船体を作る',instruction:'下側の角を反対方向へ折り返し、船体の輪郭を作ります。',fold:'valley'},
    {title:'形を整える',instruction:'裏返して折り端をそろえ、帆と船体の角度を調整します。',fold:'mountain'}
  ]},
  { id:'simple-house', title:'家', category:'建物', difficulty:'初級', time:'5分', description:'三角屋根と四角い壁を一枚で作る簡単な家。', emoji:'🏠', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚','ペン（任意）'], steps:[
    {title:'半分に折る',instruction:'正方形を横半分に折り、長方形にします。',fold:'valley'},
    {title:'屋根を作る',instruction:'上側の左右の角を中央へ斜めに折り、屋根の頂点を作ります。',fold:'valley'},
    {title:'壁を整える',instruction:'下側の端を少し後ろへ折り、家の底辺をまっすぐにします。',fold:'mountain'},
    {title:'仕上げる',instruction:'窓やドアを描き、屋根と壁の境目を整えます。',fold:'mountain'}
  ]},
  { id:'pocket-book', title:'ポケット', category:'実用品', difficulty:'初級', time:'5分', description:'メモや小さなカードを入れられる紙のポケット。', emoji:'📩', paperSize:'15cm × 15cm', materials:['正方形の紙 1枚'], steps:[
    {title:'三角形に折る',instruction:'対角線で半分に折り、三角形にします。長い辺を下に置きます。',fold:'valley'},
    {title:'片側を折る',instruction:'右の角を上の頂点より少し下へ折り上げます。',fold:'valley'},
    {title:'反対側を重ねる',instruction:'左の角を反対側へ折り、重なりをそろえます。',fold:'valley'},
    {title:'口を作る',instruction:'上に出た三角の先端を手前へ折り下げ、ポケットの口を整えます。',fold:'mountain'}
  ]},
  { id:'coaster', title:'四角いコースター', category:'実用品', difficulty:'初級', time:'4分', description:'折り重ねて厚みを出す、簡単な紙コースター。', emoji:'🟫', paperSize:'15cm × 15cm', materials:['正方形の紙 1枚'], steps:[
    {title:'四角に折る',instruction:'縦横半分に折って開き、中心の折り筋をつけます。',fold:'valley'},
    {title:'四隅を折る',instruction:'四つの角を中心へ合わせて折ります。',fold:'valley'},
    {title:'裏返す',instruction:'裏返して、四つの角をもう一度中心へ合わせます。',fold:'valley'},
    {title:'厚みを整える',instruction:'角と辺をそろえて軽く押さえ、平らな正方形に整えます。',fold:'mountain'}
  ]},
  { id:'bow', title:'リボン', category:'飾り', difficulty:'中級', time:'10分', description:'プレゼントやカードに添えられる平面のリボン。', emoji:'🎀', paperSize:'15cm × 15cm', materials:['正方形の折り紙 1枚'], steps:[
    {title:'十字の折り筋',instruction:'縦横半分に折って開き、中心線をつけます。',fold:'valley'},
    {title:'四隅を中心へ',instruction:'四つの角を中心へ折り、折り筋をつけて開きます。',fold:'valley'},
    {title:'上下を折る',instruction:'上辺と下辺を中心線へ合わせて折り、左右も同様に折ります。',fold:'valley'},
    {title:'中央をつまむ',instruction:'左右の端を中央へ寄せ、上下の面を広げて蝶結びの輪郭に整えます。',fold:'reverse'},
    {title:'形を固定する',instruction:'中央の帯になる部分を後ろへ折り込み、左右の輪と垂れを整えます。',fold:'mountain'}
  ]},
  { id:'modular-cube', title:'ユニットキューブ', category:'飾り', difficulty:'中級', time:'20分', description:'同じパーツを組み合わせて作る立方体。', emoji:'🧊', paperSize:'7.5cm × 7.5cm（各パーツ）', materials:['正方形の紙 6枚'], steps:[
    {title:'一枚目を半分に',instruction:'正方形を長方形になるよう半分に折って開きます。',fold:'valley'},
    {title:'角を中心へ',instruction:'四隅を中心線へ向けて折り、上下に三角の先端を作ります。',fold:'valley'},
    {title:'帯状に折る',instruction:'上下の辺を中心線へ合わせ、細長いパーツに整えます。',fold:'valley'},
    {title:'六個作る',instruction:'同じパーツを合計六個作ります。向きと折り幅をそろえます。',fold:'valley'},
    {title:'組み立てる',instruction:'パーツのポケットへ隣の先端を差し込み、三つの面を一組にして立方体を組み上げます。',fold:'reverse'}
  ]}
];
