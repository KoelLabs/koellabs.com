// SPDX-License-Identifier: Apache-2.0
// english.bin を読み、英語のつづりを音素 (CMUdict の記号) と片仮名の読みにする。依存ライブラリなし。
import { f16, rn } from './matmul.js';
const English = (() => {
  const CH = "_abcdefghijklmnopqrstuvwxyz'";
  const mul = (a, n, k, b, m) => { const o = new Float32Array(n * m); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const x = a[i * k + j]; if (x) for (let l = 0; l < m; l++) o[i * m + l] += x * b[j * m + l]; } return o; };
  const LET = 'エー ビー シー ディー イー エフ ジー エイチ アイ ジェー ケー エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ ダブリュー エックス ワイ ゼット'.split(' ');
  // ---- 英文 → 音素 ----
  const WEAK = new Map('a AX0|an AX0 N|the DH AX0|and AE0 N D|of AX0 V|to T UH0|in IH0 N|for F ER0|at AE0 T|as AE0 Z|is IH0 Z|was W AX0 Z|are AA0 R|were W ER0|be B IY0|been B IH0 N|that DH AE0 T|it IH0 T|he HH IY0|she SH IY0|we W IY0|you Y UW0|i AY0|they DH EY0|his HH IH0 Z|her HH ER0|him HH IH0 M|them DH AX0 M|my M AY0|your Y AO0 R|our AW0 ER0|their DH EH0 R|its IH0 T S|from F R AX0 M|with W IH0 DH|on AA0 N|by B AY0|or AO0 R|but B AX0 T|had HH AE0 D|has HH AE0 Z|have HH AE0 V|can K AE0 N|could K UH0 D|would W UH0 D|should SH UH0 D|will W IH0 L|do D UW0|does D AX0 Z|if IH0 F|than DH AE0 N|me M IY0|us AX0 S'.split('|').map(s => { const [k, ...v] = s.split(' '); return [k, v]; }));
  const NAME = 'EY1|B IY1|S IY1|D IY1|IY1|EH1 F|JH IY1|EY1 CH|AY1|JH EY1|K EY1|EH1 L|EH1 M|EH1 N|OW1|P IY1|K Y UW1|AA1 R|EH1 S|T IY1|Y UW1|V IY1|D AH1 B AX0 L Y UW0|EH1 K S|W AY1|Z IY1'.split('|').map(s => s.split(' '));
  const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const num = n => {
    if (n < 20) return [ONES[n]]; if (n < 100) return [TENS[n / 10 | 0], ...(n % 10 ? [ONES[n % 10]] : [])];
    for (const [u, k] of [[1e9, 'billion'], [1e6, 'million'], [1000, 'thousand'], [100, 'hundred']]) if (n >= u) return [...num(Math.floor(n / u)), k, ...(n % u ? num(n % u) : [])];
  };
  const digits = m => m.length < 11 ? num(+m).join(' ') : [...m].map(c => ONES[c]).join(' ');
  const year = n => n % 1000 < 10 ? digits(n) : digits(n.slice(0, 2)) + ' ' + (n[2] === '0' ? n[3] === '0' ? 'hundred' : 'oh ' + ONES[n[3]] : digits(String(+n.slice(2))));
  const SEP = ['', ',', '.', '!', '?'], ABBR = { Mr: 'mister', Mrs: 'missus', Ms: 'miss', Dr: 'doctor', St: 'saint', vs: 'versus' };
  // 1文字の単位は、5G や 3M と区別するため g、m、L だけ
  const UNIT = { 'km/h': 'キロメートルマイジ', 'm/s': 'メートルマイビョウ', km: 'キロメートル', cm: 'センチメートル', mm: 'ミリメートル', kg: 'キログラム', mg: 'ミリグラム', ml: 'ミリリットル', g: 'グラム', m: 'メートル', l: 'リットル' };
  const UNITS = /(?<=[0-9] *)(km\/h|m\/s|[kK][mM]|KG|[kK]g|cm|CM|mm|mg|m[lL]|g|m|L(?!サイズ))(?![A-Za-z0-9\/])/g;
  const ENGLISH = { 'km/h': 'kilometer per hour', km: 'kilometer', cm: 'centimeter', mm: 'millimeter', kg: 'kilogram' };
  const LONGEST = 45, spell = w => [...w].map(c => LET[c.toUpperCase().charCodeAt(0) - 65] || '').join('');
  /** 計算は語の長さに比例し、5,000字では何秒もかかるので、10個以上続く同じ字は3個に縮める */
  const squeeze = t => t.replace(/([A-Za-z])\1{9,}/g, '$1$1$1');
  /** 英文 → [語, 後ろの区切り] */
  function words(t) {
    t = squeeze(t.normalize('NFKC')).replace(/(?<![0-9.,])([0-9][0-9.,]*) *(km\/h|km|cm|mm|kg)(?![A-Za-z0-9\/])/g, (_, n, u) => `${n} ${n === '1' ? ENGLISH[u] : ENGLISH[u].replace(/^\w+/, '$&s')}`).replace(/[’‘]/g, "'").replace(/\b(Mr|Mrs|Ms|Dr|St|vs)\./g, (_, a) => ABBR[a]).replace(/\b([a-z])\.([a-z])\./gi, (_, a, b) => (a + b).toUpperCase() + ' ');
    t = t.replace(/(^|[\s("',:=~])[-−](?=\$?\d)(?!\d+-\d)/g, '$1minus ').replace(/(\d),(?=\d{3})/g, '$1').replace(/\$(\d+(?:\.\d+)?)( (?:hundred|thousand|million|billion))?/g, '$1$2 dollars').replace(/° *C\b/g, ' degrees Celsius ').replace(/° *F\b/g, ' degrees Fahrenheit ').replace(/(?<=\d *)°/g, ' degrees ').replace(/%/g, ' percent ').replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/@/g, ' at ');
    t = t.replace(/(?<![\d.])(1[1-9]\d\d|20\d\d)(?!\.?\d| (?:dollars|percent))/g, m => ' ' + year(m) + ' ').replace(/(\d+)\.(\d+)/g, (_, a, b) => ' ' + digits(a) + ' point ' + [...b].map(c => ONES[c]).join(' ') + ' ').replace(/\d+/g, m => ' ' + digits(m) + ' ');
    const o = [];
    for (const [x] of t.matchAll(/[A-Za-z]+(?:'[A-Za-z]+)*|[,;:—–.?!…()]/g)) {
      if (/[A-Za-z]/.test(x)) o.push([x, '']);
      else if (o.length) { const k = { '?': '?', '!': '!', '.': '.', '…': '.' }[x] || ',', w = o.at(-1); if (SEP.indexOf(k) > SEP.indexOf(w[1])) w[1] = k; }
    }
    return o;
  }
  const PH = 'AA AE AH AX AO AW AY EH ER EY IH IY OW OY UH UW B CH D DH F G HH JH K L M N NG P R S SH T TH V W Y Z ZH'.split(' '), PID = Object.fromEntries(PH.map((p, i) => [p, 53 + i]));   // 53 = 日本語の記号の数
  // よく使う単語のうち、モデルの片仮名が不自然なもの。読みは手で決めた。US や IT のような大文字だけの語には使わない
  const KANA = new Map('the ザ|of オブ|he ヒー|is イズ|was ワズ|it イット|she シー|his ヒズ|are アー|said セッド|at アット|we ウィー|me ミー|all オール|as アズ|no ノー|so ソー|has ハズ|if イフ|go ゴー|may メイ|two トゥー|too トゥー|who フー|why ホワイ|say セイ|us アス|such サッチ|off オフ|thought ソート|away アウェイ|asked アスクト|quite クワイト|things シングズ|took トゥック|own オウン|voice ボイス|those ゾーズ|also オールソー|yet イェット|began ビギャン|stood ストゥッド|often オフン|few フュー|says セズ|suddenly サドンリー|sudden サドン|answered アンサード|brought ブロート|certain サーテン|passed パスト|though ゾー|although オールゾー|already オールレディ|during デュアリング|themselves ゼムセルブズ|happen ハプン|happened ハプンド|walked ウォークト|having ハビング|tried トライド|tea ティー|laughed ラフト|laughing ラフィング|looks ルックス|aunt アント|nor ノア|carried キャリード|stopped ストップト|either イーザー|neither ニーザー|appeared アピアード|appears アピアーズ|least リースト|shook シュック|slowly スローリー|nearly ニアリー|die ダイ|followed フォロード|itself イットセルフ|simply シンプリー|watched ウォッチト|takes テイクス|receive レシーブ|received レシーブド|consider コンシダー|considered コンシダード|whatever ホワットエバー|placed プレイスト|places プレイシズ|absolutely アブソリュートリー|anyone エニワン|someone サムワン|everyone エブリワン|scarecrow スケアクロウ|therefore ゼアフォー|thousand サウザンド|finished フィニッシュト|immediately イミディエイトリー|leaves リーブズ|explain エクスプレイン|explained エクスプレインド|necessary ネセサリー|allow アラウ|allowed アラウド|besides ビサイズ|entirely エンタイアリー|houses ハウジズ|exactly イグザクトリー|example エグザンプル|oak オーク|piece ピース|careful ケアフル|carefully ケアフリー|buy バイ|wants ウォンツ|influence インフルエンス|lie ライ|purpose パーパス|whom フーム|whose フーズ|decided ディサイデッド|nervous ナーバス|religious リリジャス|surely シュアリー|quietly クワイエトリー|offer オファー|offered オファード|doors ドアーズ|shoulder ショルダー|shoulders ショルダーズ|bag バッグ|terrible テリブル|caused コーズド|hung ハング|teeth ティース|thoughts ソーツ|ear イヤー|ears イヤーズ|parents ペアレンツ|pulled プルド|noticed ノーティスト|showed ショウド|taught トート|seeing シーイング|various バリアス|coffee コーヒー|condition コンディション|visit ビジット|especially エスペシャリー|favourite フェイバリット|particular パティキュラー|particularly パティキュラリー|property プロパティ|situation シチュエーション|wearing ウェアリング|fault フォルト|occasion オケージョン|opposite オポジット|threw スルー|twice トゥワイス|dollars ダラーズ|somewhat サムワット|species スピーシーズ|german ジャーマン|germany ジャーマニー|highest ハイエスト|square スクエア|patient ペイシェント|chosen チョーズン|oil オイル|advantage アドバンテージ|drawing ドローイング|extremely エクストリームリー|unless アンレス|europe ヨーロッパ|failure フェイリャー|hide ハイド|picked ピックト|healthy ヘルシー|leaving リービング|huge ヒュージ|familiar ファミリア|obviously オブビアスリー|occasionally オケージョナリー|powerful パワフル|uses ユージズ|author オーサー|authority オーソリティ|bedroom ベッドルーム|based ベースト|completely コンプリートリー|create クリエイト|created クリエイテッド|disappeared ディスアピアード|exercise エクササイズ|helped ヘルプト|lying ライイング|provide プロバイド|provided プロバイデッド|comfortable コンフォタブル|uncomfortable アンカンファタブル|lawyer ロイヤー|pushed プッシュト|algorithms アルゴリズムズ|intellectual インテレクチュアル|prove プルーブ|sold ソールド|awake アウェイク|enjoyed エンジョイド|considerable コンシダラブル|describe ディスクライブ|described ディスクライブド|description ディスクリプション|figures フィギュアズ|pie パイ|imagination イマジネーション|wooden ウッドン|app アプリ|logout ログアウト|won ワン|forgive フォーギブ|oh オー|ah アー|mr ミスター|mrs ミセス|dr ドクター|don\'t ドント|can\'t キャント|won\'t ウォント|ain\'t エイント|ma\'am マム'.split('|').map(s => s.split(' ')));
  const TAIL = { ll: 'ル', ve: 'ブ', re: 'ア', d: 'ド', m: 'ム' };
  const FIX = { you: 'ユー', youtube: 'ユーチューブ', claude: 'クロード', nasa: 'ナサ', anthropic: 'アンソロピック', chatgpt: 'チャットジーピーティー' };
  class English {
    static load(bytes) { return new English(new Uint8Array(bytes)); }
    constructor(raw) {
      const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), L = dv.getUint32(0, true), td = new TextDecoder(), H = JSON.parse(td.decode(raw.subarray(4, 4 + L))); let o = 4 + L; this.c = H.cfg; this.V = [H.VC, H.VK]; const w = this.w = {};
      for (const [n, sh, b, ax] of H.t) {
        const size = sh.reduce((a, x) => a * x, 1); if (b === 16) { w[n] = f16(dv, o, size); o += size * 2; continue; }
        const ns = size / sh[ax], s = f16(dv, o, ns), m = 2 ** b - 1, per = size / ns; o += ns * 2;
        w[n] = Float32Array.from({ length: size }, (_, i) => ((raw[o + (i * b >> 3)] >> (i * b & 7) & m) - m / 2) * s[ax ? Math.floor(i / per) : i % ns]); o += Math.ceil(size * b / 8);
      }
      this.x = H.x.map(l => { const [pre, rest, cnt, pos, cl] = l.map(n => raw.subarray(o, o += n)), M = new Map(); let last = '', p = 0; td.decode(rest).split('\n').slice(0, -1).forEach((r, i) => { last = last.slice(0, pre[i]) + r; M.set(last, [pos.subarray(p, p + cnt[i]), cl.subarray(p, p += cnt[i])]); }); return M; });
    }
    /** 1語 (小文字) → kana=0: 音素の配列、kana=1: 片仮名 */
    word(t, kana) {
      const { w, c: { d, ex, blocks, loops } } = this, X = d * ex, n = t.length + 2, e = new Float32Array(n * d);
      ['_', ...t, '_'].forEach((c, i) => { const k = CH.indexOf(c) * d; e.set(w.emb.subarray(k, k + d), i * d); });
      let h = rn(e, d), s = 0;
      for (let l = 0; l < loops; l++) for (let b = 0; b < blocks; b++, s++) {
        const r = rn(h, d), y = new Float32Array(n * d), dl = 2 ** (l % 3), dw = w['st.dw.' + b];
        for (let i = 0; i < n * d; i++) r[i] = r[i] * w['st.g'][s * d + i % d] + w['st.b'][s * d + i % d];
        for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const q = i + (k - 3) * dl; if (q >= 0 && q < n) for (let j = 0; j < d; j++) y[i * d + j] += r[q * d + j] * dw[j * 7 + k]; }
        const z = mul(mul(y, n, d, w['st.w1.' + b], X).map(v => v > 0 ? v : 0), n, X, w['st.w2.' + b], d); for (let i = 0; i < h.length; i++) h[i] += z[i];
      }
      h = rn(h, d); const V = this.V[kana], m = V.length, z = mul(h, n, d, w[kana ? 'o2' : 'o1'], m), bias = w[kana ? 'b2' : 'b1'], C = [];
      for (let i = 1; i < n - 1; i++) { let a = 0; for (let k = 1; k < m; k++) if (z[i * m + k] + bias[k] > z[i * m + a] + bias[a]) a = k; C.push(a); }
      const x = this.x[kana].get(t); if (x) x[0].forEach((p, i) => C[p] = x[1][i]);
      const o = C.flatMap(a => V[a] ? V[a].split(' ') : []); return kana ? o.join('') : o;
    }
    /** 単独で読むときの音素 */
    phones(w) {
      const l = w.toLowerCase(), caps = w.length > 1 && w === w.toUpperCase() && !this.x[0].has(l);
      if (w.length > LONGEST) return [...l.replace(/'/g, '')].flatMap(c => NAME[c.charCodeAt(0) - 97]);
      if (w.length === 1) return NAME[l.charCodeAt(0) - 97];
      if (caps && (w.length < 4 || !/[AEIOU]/.test(w)) && !WEAK.has(l)) return [...w.replace(/'.*/, '')].flatMap((c, i, a) => NAME[c.charCodeAt(0) - 65].map(p => i < a.length - 1 ? p.replace('1', '2') : p));
      const p = this.word(l, 0).map(p => p === 'AH0' ? 'AX0' : p);
      return p.length ? p : [...l.replace(/'/g, '')].flatMap(c => NAME[c.charCodeAt(0) - 97]);   // 音素が1つも出ない語は、文字の名前で読む
    }
    /** 英文 (1文) → 声のモデルへの入力 {ids, pitch} */
    symbols(text, get = w => this.phones(w)) {
      const W = words(text).flatMap(([w, s]) => { const p = /[a-z][A-Z]/.test(w) && w.match(/[A-Z]{2,}(?=[A-Z][a-z])|[A-Z]?[a-z']+|[A-Z][A-Z']*/g); return p ? p.map((x, i) => [x, i < p.length - 1 ? '' : s]) : [[w, s]]; });
      if (!W.length) return null;
      if (W.at(-1)[1] === '' || W.at(-1)[1] === ',') W.at(-1)[1] = '.';
      const ids = [1], pitch = [0], put = (i, p) => { ids.push(i); pitch.push(p); };
      W.forEach(([w, sep], i) => {
        const last = i === W.length - 1, caps = w.length > 1 && w === w.toUpperCase();
        for (const x of (!sep && !last && !caps && WEAK.get(w.toLowerCase())) || get(w)) { const v = /\d$/.test(x); put(PID[v ? x.slice(0, -1) : x], v ? [1, 3, 2][x.at(-1)] : 1); }
        put(last ? { '?': 6, '!': 7 }[sep] || 5 : sep ? 5 : 3, 0);
      });
      put(2, 0); return { ids, pitch };
    }
    /** 日本語の文の中の英単語を片仮名に置きかえる。略語 (USB) と1文字はそのまま残す */
    mix(text) {
      const read = w => w.length > LONGEST ? spell(w) : KANA.get(w) ?? this.word(w, 1);
      return squeeze(text.normalize('NFKC')).replace(UNITS, u => UNIT[u.toLowerCase()]).replace(/(?<=[A-Za-z])’(?=[a-z])/g, "'").replace(/\b(Mrs?|Dr)\./g, '$1').replace(/[A-Za-z]+(?:'[a-z]+)?/g, t => {
        const caps = t === t.toUpperCase(), l = t.toLowerCase().replace(/'/g, '');
        if (Object.hasOwn(FIX, l)) return FIX[l];
        const fixed = !caps && KANA.get(t.toLowerCase()); if (fixed) return fixed;
        const [, stem, nt, tail] = t.match(/^(.+?)(?:(n't)|'(s|ll|ve|re|d|m))$/) ?? [];
        if (stem) {
          const k = stem.length < 2 ? LET[stem.toLowerCase().charCodeAt(0) - 97] : this.mix(stem);
          if (nt) return k + 'ント';
          return tail !== 's' ? k + TAIL[tail] : /[トド]$/.test(k) ? k.slice(0, -1) + (k.endsWith('ト') ? 'ツ' : 'ズ') : k + (/[クプフ]$/.test(k) ? 'ス' : 'ズ');
        }
        if (t.length < 2 || (caps && !this.x[1].has(l) && (t.length < 5 || !/[AEIOU]/.test(t))) || !/[aeiouy]/i.test(t)) return t.toUpperCase();
        return t.replace(/[A-Z]{2,}(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+/g, p => p.length < 2 || (p.length > 1 && p === p.toUpperCase() && !caps) ? [...p.toUpperCase()].map(c => LET[c.charCodeAt(0) - 65] || '').join('') : read(p.toLowerCase())).replace(/'/g, ''); });
    }
  }
  English.words = words; English.SYM = PH.map(p => 'en_' + p); English.isEnglish = t => { t = t.normalize('NFKC'); return !/[ぁ-ヿ々]|\p{Script=Han}/u.test(t) && /[A-Za-z]{2}|\b[AI]\b/.test(t); };
  return English;
})();
export default English;
