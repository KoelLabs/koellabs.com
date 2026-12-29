// SPDX-License-Identifier: Apache-2.0
// mame-yomi.bin を読み、日本語の文を片仮名の読みにする。依存ライブラリなし。
import { f16, matmul, multiplier, rn } from './matmul.js';
const Yomi = (() => {
  const KANA = [''];
  for (let c = 0x30a1; c <= 0x30fa; c++) KANA.push(String.fromCharCode(c));
  KANA.push('ー');
  const TPL = [[0,1],[1,0],[1,1],[0,2],[2,0],[1,2],[2,1],[0,3],[3,0],[2,2],[1,3],[3,1]];
  const LET = 'エー ビー シー ディー イー エフ ジー エイチ アイ ジェー ケー エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ ダブリュー エックス ワイ ゼット'.split(' ');
  const PUN = /[^\p{L}\p{N}_ー々%\ue001]+/gu, isKanji = c => c >= '一' && c <= '鿿';

  // ---- 前処理: 数字を漢数字へ、々を直前の漢字へ ----
  const D = '〇一二三四五六七八九', DZ = '零一二三四五六七八九', B = BigInt;
  const four = n => { let o = ''; for (const [u, k] of [[1000,'千'],[100,'百'],[10,'十'],[1,'']]) { const d = Math.floor(n / u); n %= u; if (d) o += (d === 1 && k ? '' : D[d]) + k; } return o; };
  const each = s => [...s].map(c => DZ[+c]).join('');
  function num(s) {
    if (s.length > 16 || (s.length > 1 && s[0] === '0')) return each(s);
    let n = B(s); if (n === 0n) return DZ[0];
    const ps = []; while (n) { ps.push(Number(n % 10000n)); n /= 10000n; }
    let o = ''; for (let k = ps.length - 1; k >= 0; k--) if (ps[k]) o += (k && ps[k] === 1000 ? '一千' : four(ps[k])) + ['', '万', '億', '兆'][k];
    return o;
  }
  const VARIANT = { '𠮷': '吉', '髙': '高', '﨑': '崎' };
  // 数字の前の - と − のうち、負の数と分かるものだけ。範囲 (10-20) や、日付や番号のように続くものは除く。
  // 英単語は先に片仮名になるので (COVID-19)、片仮名と漢字の後も負の数とみなさない
  const NEGATIVE = /(^|[\s(「『【〈《、。,:=〜~ぁ-ゖ])[-−](?=[0-9])(?![0-9]+-[0-9])/gu;
  const SIGN = { '+': 'プラス', '×': 'カケル', '÷': 'ワル' };
  /** 1/3 は日付とも読めるので、10までの真分数で、日付らしい語が続かないものだけを分数にする */
  const formula = t => t.replace(/(?<![0-9./⁄-])([1-9])[/⁄]([2-9]|10)(?![0-9/⁄-]|\.[0-9]| *\(|から|まで|発売|締)/g, (m, a, b) => +a < +b ? `${b}分の${a}` : m)
    .replace(/(?<=[0-9]) *= *([-−]?)(?=[0-9])/g, (_, minus) => 'イコール' + (minus && 'マイナス')).replace(/(?<=[0-9]) *([+×÷]) *(?=[0-9])/g, (_, c) => SIGN[c]).replace(/(?<=[0-9]) *[-−] *(?=[0-9.]+イコール)/g, 'マイナス');
  /** 算用数字に続く「分」には、漢数字の「十分」と区別する印 \ue001 を付ける */
  function norm(t) {
    t = formula(t.normalize('NFKC').replace(/[\ue000\ue001]/g, ' ').replace(/[𠮷髙﨑]/gu, c => VARIANT[c]));
    t = t.replace(NEGATIVE, '$1マイナス').replace(/(?:マイナス)?[0-9][0-9.,]* *° *F(?![A-Za-z])/g, '華氏$&').replace(/° *[CF](?![A-Za-z])|(?<=[0-9] *)°/g, '度').replace(/(?<=\d) +(?=\D)|(?<=\D) +(?=\d)/g, '');
    t = t.replace(/(?<![0-9])0[0-9]*(?:-[0-9]+)+/g, m => each(m.replace(/-/g, '')));
    t = t.replace(/(?<=[0-9])\.(?=[0-9])/g, '\ue000');   // 小数点
    t = t.replace(/[0-9]{1,3}(?:,[0-9]{3})+(?![0-9])|[0-9]+/g, (m, i) => {
      const s = m.replace(/,/g, ''); return (t[i - 1] === '\ue000' ? each(s) : num(s)) + (t[i + m.length] === '分' ? '\ue001' : ''); });
    return t.replace(/\ue000/g, '点').replace(/[ \u3000]/g, '').replace(/([一-鿿])々+/g, m => m[0].repeat(m.length));
  }

  // ---- 日付と時間の読み。モデルがよく間違えるので、表で決める ----
  const NUM = { 一: 'イチ', 二: 'ニ', 三: 'サン', 四: 'ヨン', 五: 'ゴ', 六: 'ロク', 七: 'ナナ', 八: 'ハチ', 九: 'キュウ', 十: 'ジュウ' };
  const DAY = { 二: 'フツ', 三: 'ミッ', 四: 'ヨッ', 五: 'イツ', 六: 'ムイ', 七: 'ナノ', 八: 'ヨウ', 九: 'ココノ', 十: 'トオ' }, FUN = { 一: 'イッ', 六: 'ロッ', 八: 'ハッ', 十: 'ジュッ', 百: 'ヒャッ' };
  const K = '一二三四五六七八九', R = r => new RegExp(r.source.replaceAll('#', K), r.flags);
  const DATE = R(/(?<![〇零#十百千万点第])([二三]?十)?([#])?日(?!本|月(?!曜))/g);
  const MINUTE = R(/(?<![〇零#十百千万])((?:[#]?千)?(?:[#]?百)?(?:[#]?十)?[#]?)分/g);
  // 時間ではない「分」: 三割五分、36度5分、三分咲き、四分音符など
  const RATIO = R(/(?:[割寸腹村][#]分|度.分|五分五分)$/), OTHER = /^(?:[割咲刈粥丈袖目裂母類野岐散析担布位冊隊厘通]|子(?!供)|音符|休符|どおり|五分(?!間|後|前))/;
  const IDIOM = R(/^(?:の[計魂星理]|し(?!か)|する|すれ|され|[#十](?![#十]*秒))/), TEN = /^(?:間|後|前|以内|毎|ごと|おき(?!を)|遅れ)/;
  const WORDS = /(?<=新)入(?=社員)|(?<=飲み)会(?![うっわいえお])|(?<=歩道)橋/g, WORD = { 入: 'ニュウ', 会: 'カイ', 橋: 'キョウ' };
  /** arabic は、算用数字に続く「分」の位置 */
  function calendar(out, arabic) {
    const s = out.map(e => e.c.length === 1 ? e.c : '□').join('');
    for (const { 0: c, index: i } of s.matchAll(WORDS)) out[i].r = WORD[c];
    const set = (i, r, fall) => { const e = out[i]; if (e.r === r) return; e.r = r; if ('fall' in e) { e.fall = fall; if (!NUM[e.c]) e.head = 0; } };
    const plain = (i, n) => { for (let k = 0; k < n; k++) if (NUM[s[i + k]]) set(i + k, NUM[s[i + k]], 0); };
    for (const { 0: m, 1: ten = '', 2: one = '', index: i } of s.matchAll(DATE)) {
      const day = i + m.length - 1; if (s[day + 1] === '間' && !/^に[合あ]/.test(s.slice(day + 2))) set(day + 1, 'カン', 0);
      if (m === '日' || m === '一日') continue;
      if (m === '二十日') { set(i, 'ハツ', 0); set(i + 1, '', 0); set(day, 'カ', 0); continue; }
      if (one === '四' || !ten || m === '十日') { plain(i, m.length - 2); set(day - 1, DAY[s[day - 1]], 0); set(day, 'カ', 0); continue; }
      plain(i, m.length - 1); if (one === '七') set(day - 1, 'シチ', 2); if (one === '九') set(day - 1, 'ク', 1); set(day, 'ニチ', 0);
    }
    for (const { 0: m, index: i } of s.matchAll(R(/[零〇#]{4,}/g))) for (let k = 0; k < m.length; k++) if ('一四七九'.includes(m[k])) set(i + k, NUM[m[k]], 0);   // 電話番号のように1桁ずつ読む数字
    for (const { index: i } of s.matchAll(R(/(?<!十)五(?=月[#十]+日)/g))) set(i, 'ゴ', 1);
    for (const { index: i } of s.matchAll(/(?<=[二三四五六七八九十]|十一)時/g)) { if (out[i].r === 'トキ') set(i, 'ジ', 1); if (s[i - 1] === '七') set(i - 1, 'シチ', 2); if (s[i - 1] === '九') set(i - 1, 'ク', 1); if (s[i - 1] === '四') set(i - 1, 'ヨ', 1); }
    for (const { index: i } of s.matchAll(R(/(?<=点[#])日/g))) { plain(i - 1, 1); set(i, 'ニチ', 0); }
    for (const { 0: m, 1: n, index: i } of s.matchAll(MINUTE)) {
      if (!n) continue;
      const at = i + n.length, last = n.at(-1), before = s.slice(Math.max(0, i - 3), i), after = s.slice(at + 1), clock = before.endsWith('時');
      if (!clock && R(/^の[#十百千万]/).test(after)) { plain(i, n.length); set(at, 'ブン', 0); continue; }
      if (!clock && RATIO.test(before + m)) { plain(i, n.length); set(at, 'ブ', 0); continue; }
      if (!clock && m === '五分' && after.startsWith('五分') && !/^五分[間後前]/.test(after)) { set(at, 'ブ', 0); continue; }
      if (!clock && OTHER.test(after)) continue;
      // 漢数字だけでは決められないもの: 十分、一分の隙、五分の勝負、二分する
      if (!clock && !arabic.has(at) && (IDIOM.test(after) || '一五十'.includes(n) && !TEN.test(after) && !/(?:あと|約|数|わずか)$/.test(before) && (n === '十' || before + after))) continue;
      plain(i, n.length - 1); set(at - 1, FUN[last] ?? NUM[last] ?? out[at - 1].r, last === '七' ? 2 : 1);
      set(at, '二五七九'.includes(last) ? 'フン' : 'プン', 0); if (after[0] === '間') set(at + 1, 'カン', 0);
    }
  }

  // ---- 64bit ハッシュ (学習側と同じ) ----
  const W64 = x => BigInt.asUintN(64, x), M = 0x9E3779B97F4A7C15n;
  const mix = h => { h ^= h >> 29n; h = W64(h * 0xBF58476D1CE4E5B9n); return h ^ (h >> 32n); };

  const unpack = (b, n, k) => { const o = new Uint32Array(n), m = (1 << k) - 1; for (let i = 0; i < n; i++) { const p = i * k, q = p >> 3; o[i] = ((b[q] | b[q + 1] << 8 | b[q + 2] << 16 | b[q + 3] << 24) >>> (p & 7)) & m; } return o; };
  const half = b => f16(new DataView(b.buffer, b.byteOffset), 0, b.length / 2);

  class Yomi {
    static load(bytes) { return new Yomi(new Uint8Array(bytes)); }
    constructor(raw) {
      const S = {}, dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), td = new TextDecoder();
      for (let i = 0; i < raw.length;) { const n = raw[i], k = td.decode(raw.subarray(i + 1, i + 1 + n)), L = dv.getUint32(i + 1 + n, true); const b = new Uint8Array(L + 4); b.set(raw.subarray(i + 5 + n, i + 5 + n + L)); S[k] = b; b.n = L; i += 5 + n + L; }
      const cut = k => S[k].subarray(0, S[k].n), h = this.h = JSON.parse(td.decode(cut('hdr')));
      const cps = []; let x = 0, sh = 0, acc = 0;
      for (const b of cut('cp')) { x |= (b & 127) << sh; sh += 7; if (b < 128) { acc += x; cps.push(String.fromCodePoint(acc)); x = sh = 0; } }
      const rs = ['']; for (const b of cut('rs')) b ? rs[rs.length - 1] += KANA[b] : rs.push('');
      this.chars = new Map(); let j = 0, p = 0, v = 4;
      cps.forEach((c, i) => { const f = S.nc[i], n = f & 15, r = []; for (let k = 0; k < n; k++, j++) r.push(rs[S.ri[j] | S.rh[j] << 8]); this.chars.set(c, { id: f & 16 ? v++ : 0, r, p }); p += n - 1; });
      const W = (n, ax, bits = 2) => {
        const sp = h[n][0], row = sp.slice(1).reduce((a, b) => a * b, 1), q = unpack(S[n], sp[0] * row, bits), c = 2 ** (bits - 1) - .5, o = new Float32Array(q.length);
        const sc = h[n].length > 1 ? Float32Array.from(unpack(S[n + 's'], sp[0], 4), z => 2 ** (h[n][1] + h[n][2] * z)) : half(cut(n + 's'));
        for (let i = 0; i < q.length; i++) o[i] = (q[i] - c) * sc[ax ? Math.floor(i / row) : i % row];
        return o; };
      this.de = h.emb[0][1]; this.d = h.up[0][1]; this.do = h.out[0][1]; this.dx = h['w1.0'][0][1];
      this.emb = W('emb', 1); this.up = W('up', 0); this.pe = W('pe', 1); this.out = W('out', 0); if (h.acc) this.acc = W('acc', 0);
      this.w = [0, 1].map(b => [W('dw.' + b, 1, 4), W('w1.' + b, 0), W('w2.' + b, 0)]);
      [this.g, this.b] = ['g', 'b'].map(n => h[n].length > 1 ? Float32Array.from(new Int8Array(S[n].buffer, 0, S[n].n), z => z * h[n][1]) : half(cut(n)));
      const { d, de, dx } = this, Mul = multiplier(); this.up = Mul(this.up, de, d); this.w = this.w.map(([k, a, b]) => [k, Mul(a, d, dx), Mul(b, dx, d)]);
      this.bias = Float32Array.from(unpack(S.bias, h.pe[0][0], 6), z => z / 4 - 10);
      if (h.mem) this.mem = unpack(S.mem, h.mem[3], h.mem[4] + 4);
    }
    context(x) {
      const { d, de, dx } = this, n = x.length, e = new Float32Array(n * de);
      x.forEach((v, i) => e.set(this.emb.subarray(v * de, v * de + de), i * de));
      let h = rn(this.up(e, n), d), t = 0;
      for (let l = 0; l < this.h.loops; l++) for (const [dw, w1, w2] of this.w) {
        const r = rn(h, d), y = new Float32Array(n * d);
        for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) r[i * d + j] = r[i * d + j] * this.g[t * d + j] + this.b[t * d + j];
        for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const s = i + k - 3; if (s >= 0 && s < n) for (let j = 0; j < d; j++) y[i * d + j] += r[s * d + j] * dw[j * 7 + k]; }
        const a = w1(y, n); for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0;
        const z = w2(a, n); for (let i = 0; i < h.length; i++) h[i] += z[i];
        t++;
      }
      h = rn(h, d); return [matmul(h, n, d, this.out, this.do), this.acc && matmul(h, n, d, this.acc, 9)];
    }
    recall(x, p) {   // 長い文脈から順に例外表を引く
      const [seed, seg, cnt, , fp] = this.h.mem;
      for (let t = TPL.length - 1; t >= 0; t--) {
        const [a, b] = TPL[t]; if (p - a < 0 || p + b >= x.length) continue;
        let h = B(t + 1); for (let o = -a; o <= b; o++) h = mix(W64((h + B(x[p + o]) + 1n) * M));
        h = mix(W64(h + W64(B(seed) * M)));
        const st = Number(((h >> 32n) * B(cnt * seg)) >> 32n), g = mix(h ^ M); let r = this.mem[st];
        for (let k = 1; k < 4; k++) r ^= this.mem[(st + k * seg) ^ Number((g >> B(16 * (k - 1))) & B(seg - 1))];
        if ((r >>> 4) === Number((mix(W64(g + M)) >> 20n) & B((1 << fp) - 1))) return r & 15;
      }
      return -1;
    }
    /** -> [{c: 文字, r: 読み, from: 'only'|'net'|'mem'|'kana', alt: 候補}] */
    read(text) {
      const t = [], arabic = new Set(), out = [], amb = []; for (const c of norm(text).replace(PUN, '、')) if (c === '\ue001') arabic.add(t.length); else t.push(c);
      t.forEach((c, i) => {
        const e = this.chars.get(c), u = c.toUpperCase().charCodeAt(0) - 65;
        if (u >= 0 && u < 26) out.push({ c, r: LET[u], from: 'kana' });
        else if (e) { out.push({ c, r: e.r[0], from: 'only', alt: e.r }); if (e.r.length > 1) amb.push(i); }
        else { const k = c >= 'ぁ' && c <= 'ゖ' ? String.fromCharCode(c.charCodeAt(0) + 96) : c; out.push({ c, r: (k >= 'ァ' && k <= 'ヺ') || k === 'ー' ? k : '', from: 'kana' }); }
      });
      if (!t.length) return out;
      const x = [0, ...t.map(c => c === '、' ? 1 : this.chars.get(c)?.id || (isKanji(c) ? 2 : 3)), 0], [z, ac] = this.context(x), n = this.do;
      for (const i of amb) {
        const e = this.chars.get(t[i]), l = e.r.map((_, k) => { if (!k) return 0; let s = this.bias[e.p + k - 1]; for (let j = 0; j < n; j++) s += this.pe[(e.p + k - 1) * n + j] * z[(i + 1) * n + j]; return s; });
        let a = 0, b = -1; for (let k = 1; k < l.length; k++) if (l[k] > l[a]) { b = a; a = k; } else if (b < 0 || l[k] > l[b]) b = k;
        out[i].r = e.r[a]; out[i].from = 'net';
        if (this.mem && l[a] - l[b] <= this.h.th) { const v = this.recall(x, i + 1); if (v >= 0 && v < e.r.length && v !== a) { out[i].was = e.r[a]; out[i].r = e.r[v]; out[i].from = 'mem'; } }
      }
      if (ac) {   // アクセント: 句の始まりか(2択)、この字の読みの何文字目の後で下がるか(0=下がらない)
        const top = (o, a, b) => { let m = a; for (let k = a + 1; k < b; k++) if (ac[o + k] + this.h.ab[k] > ac[o + m] + this.h.ab[m]) m = k; return m - a; };
        out.forEach((e, i) => { const o = (i + 1) * 9; e.head = top(o, 0, 2); e.fall = top(o, 2, 9); });
      }
      calendar(out, arabic);
      return out;
    }
    /** read() の結果 -> 句ごとの [{kana, fall: 下がる位置(仮名の文字数、-1=なし), pause: 前に読点}] */
    static phrases(out) {
      const P = []; let sep = false, p = null;
      for (const e of out) {
        if (e.c === '、') { sep = !!p; continue; }
        if (!e.r) continue;
        if (!p || sep || e.head) P.push(p = { kana: '', fall: -1, pause: sep });
        sep = false;
        if (e.fall && p.fall < 0) { let k = Math.min(e.fall, e.r.length); if ('ァィゥェォャュョヮ'.includes(e.r[k] || '-')) k++; p.fall = p.kana.length + k; }
        for (const _ of e.r) (p.src ??= []).push(e);
        p.kana += e.r;
      }
      return P;
    }
    static mark(out) { return this.phrases(out).map((p, i) => (i ? p.pause ? '_' : '/' : '') + (p.fall < 0 ? p.kana : p.kana.slice(0, p.fall) + "'" + p.kana.slice(p.fall))).join(''); }
  }
  return Yomi;
})();
export default Yomi;
