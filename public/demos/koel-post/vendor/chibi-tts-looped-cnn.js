// SPDX-License-Identifier: Apache-2.0
// 音素への変換、無声化、波形の生成は chibi-tts (Copyright 2026 Sakasegawa, Apache-2.0) の方式を
// JavaScript へ書き直したもの。波形生成の方式は tiny-voca (Muhammed Nazeem, Apache-2.0) に由来する。
// 声のモデルの構造とファイル形式は chibi-tts と異なる。詳細は NOTICE を参照。
import { f16, matmul, multiplier, rn } from './matmul.js';
const Voice = (() => {
  const SR = 24000, HOP = 256, OUT = 135, MID = [-.24, .778, -.12, -.653];   // MID は声ごとの高さの中心 (log(Hz / 200))
  // ---- 読み → 音素 (chibi-tts の入力形式) ----
  const SYM = '<pad> <bos> <eos> <sp> <unk> _ ? ! a i u e o A I U E O k g s z t d n h b p m y r w f j v N cl sh ch ts ky gy hy by py my ny ry fy ty dy kw gw'.split(' ');
  const ID = Object.fromEntries(SYM.map((s, i) => [s, i])), ONE = {}, TWO = {};
  for (const [k, c] of [['アイウエオ', ''], ['カキクケコ', 'k'], ['ガギグゲゴ', 'g'], ['サ_スセソ', 's'], ['ザ_ズゼゾ', 'z'], ['タ__テト', 't'], ['ダ__デド', 'd'], ['ナニヌネノ', 'n'], ['ハヒ_ヘホ', 'h'], ['バビブベボ', 'b'], ['パピプペポ', 'p'], ['マミムメモ', 'm'], ['ヤ_ユ_ヨ', 'y'], ['ラリルレロ', 'r'], ['ワ', 'w'], ['ヷヸヴヹヺ', 'v'], ['ァィゥェォ', ''], ['ャ_ュ_ョ', 'y'], ['ヮ', 'w'], ['_シ', 'sh'], ['_ジ', 'j'], ['_ヂ', 'j'], ['_チ', 'ch'], ['__ツ', 'ts'], ['__ヅ', 'z'], ['__フ', 'f'], ['_ヰ_ヱヲ', '']])
    [...k].forEach((x, i) => { if (x !== '_') ONE[x] = c ? [c, 'aiueo'[i]] : ['aiueo'[i]]; });
  ONE['ン'] = ['N']; ONE['ッ'] = ['cl'];
  const two = (h, c, s) => s.split(' ').forEach(p => TWO[h + p[0]] = [c, p[1]]);
  for (const [h, c] of [['キ', 'ky'], ['ギ', 'gy'], ['シ', 'sh'], ['ジ', 'j'], ['チ', 'ch'], ['ニ', 'ny'], ['ヒ', 'hy'], ['ビ', 'by'], ['ピ', 'py'], ['ミ', 'my'], ['リ', 'ry'], ['ヂ', 'j']]) two(h, c, 'ャa ュu ョo ェe');
  for (const [h, c, s] of [['フ', 'f', 'ァa ィi ェe ォo'], ['フ', 'fy', 'ュu ャa ョo'], ['テ', 't', 'ィi'], ['デ', 'd', 'ィi'], ['ト', 't', 'ゥu'], ['ド', 'd', 'ゥu'], ['テ', 'ty', 'ュu ャa ョo'], ['デ', 'dy', 'ュu ャa ョo'], ['ウ', 'w', 'ィi ェe ォo'], ['ヴ', 'v', 'ァa ィi ェe ォo'], ['ツ', 'ts', 'ァa ィi ェe ォo'], ['ス', 's', 'ィi'], ['ズ', 'z', 'ィi'], ['イ', 'y', 'ェe'], ['ク', 'kw', 'ァa ィi ェe ォo ヮa'], ['グ', 'gw', 'ァa ィi ェe ォo ヮa']]) two(h, c, s);
  const vow = m => m && m.findLast(p => 'aiueo'.includes(p)), isH = e => /[ぁ-ヺー]/.test(e.c);
  // おう・えい を伸ばすのは、同じ字の読みの中か、かな同士の「おう」だけ (思う・子牛・している は伸ばさない)
  const joins = (a, b, v) => a === b || (v === 'o' && ((isH(a) && isH(b) && a.c !== 'の') || b.c === '日' || b.c === '除'));

  /** 片仮名 → 拍の列。src は字ごとの元の情報で、あれば「おう」「えい」を伸ばす。before は前の句までの拍 */
  function moras(kana, src, before = []) {
    const M = [...before], from = M.length;
    for (let i = 0; i < kana.length;) {
      const t = TWO[kana.slice(i, i + 2)], w = t ? 2 : 1, prev = M.at(-1); let m = t || ONE[kana[i]], text = kana.slice(i, i + w);
      if (kana[i] === 'ー') m = prev ? prev.phonemes.length === 1 && prev.phonemes[0] === 'N' ? ['N'] : [M.map(z => vow(z.phonemes)).findLast(z => z) || 'a'] : null;
      else if (src && m && m.length === 1 && prev) { const b = vow(prev.phonemes); if (((b === 'o' && m[0] === 'u') || (b === 'e' && m[0] === 'i')) && joins(prev.e, src[i], b)) { m = [b]; text = 'ー'; } }
      i += w; if (m) M.push({ text, phonemes: m, e: src?.[i - 1], end: i }); else if (M.length > from) M.at(-1).end = i;
    }
    return M.slice(from);
  }
  const mora = (text, phonemes) => ({ text, phonemes: [...phonemes], pitch: 0, lengths: phonemes.map(() => 1), devoiced: null });
  /** 1文の Yomi.phrases() → 編集できる形。end は文末の記号 ('_' '?' '!'、なければ '') */
  function plan(P, end) {
    const phrases = [], M = [];
    for (const q of P) {
      if (phrases.length) phrases.at(-1).pause = !!q.pause;
      const m = moras(q.kana, q.src, M); if (!m.length) continue;
      M.push(...m); phrases.push({ accent: q.fall > 0 ? m.findIndex(z => z.end >= q.fall) + 1 : 0, pause: false, pauseLength: 1, moras: m.map(z => mora(z.text, z.phonemes)) });
    }
    return phrases.length ? { end, phrases } : null;
  }
  const ok = (x, what, test) => { if (typeof x !== 'number' || !Number.isFinite(x) || !test(x)) throw new Error(`${what} の値 ${x} は使えません`); return x; };
  const LEN = 50, PAUSE = 120;   // 倍率の上限。demo の「調声」で作れる最大 (音 約36倍、間 約109倍) を通す
  const ratio = (x, what, most) => ok(x, what, x => x >= .001 && x <= most);
  /** 英語の文は ids と pitch をそのまま声のモデルに渡すので、phrases と食い違っていないかを確かめる */
  function checkEnglish({ ids, pitch, phrases }) {
    const bad = why => { throw new Error(`英語の文の編集データが正しくありません（${why}）。plan() の結果の ids と pitch は残し、語や音素の数は変えないでください`); };
    if (!Array.isArray(ids) || !Array.isArray(pitch) || ids.length !== pitch.length) bad('ids と pitch が必要です');
    if (!ids.every(x => Number.isInteger(x) && x >= 0 && x < 93) || !pitch.every(x => Number.isInteger(x) && x >= 0 && x < 4)) bad('ids か pitch に使えない値があります');
    const counts = []; let n = 0; for (const id of ids) if (id >= 53) n++; else if (id > 2) { counts.push(n); n = 0; }
    if (n || counts.join() !== phrases.map(q => q.moras.length).join()) bad('ids と phrases の数が合いません');
  }
  /** 編集できる形 → 声のモデルへの入力 {ids, pitch, len: 長さの倍率, bend: 高さのずれ, units: 拍ごとの位置}。len と bend は、編集がなければ付けない */
  function encode(s) {
    const units = [], len = [], seps = []; let ids = [1], pitch = [0];
    if (!s.phrases.length || s.phrases.some(q => !q.moras.length || q.moras.some(m => !m.phonemes.length))) throw new Error('編集データに、空の phrases、moras、phonemes は使えません');
    if (!s.en && !['', '_', '?', '!'].includes(s.end ?? '')) throw new Error(`end の値 ${s.end} は使えません。"_"、"?"、"!"、"" のどれかにしてください`);
    for (const q of s.phrases) for (const m of q.moras) if (m.lengths.length !== m.phonemes.length) throw new Error(`${m.text} の lengths は phonemes と同じ数にしてください`);
    if (s.en) {   // 英語は語が句、音素が拍。53 から先が英語の音素
      checkEnglish(s);
      ({ ids, pitch } = s); const all = s.phrases.flatMap(q => q.moras); let n = 0, w = 0;
      ids.forEach((id, i) => { if (id >= 53) units.push({ i, m: all[n++], voiced: id < 69 }); else if (id > 2) seps.push([i, s.phrases[w++], units.length]); });
    } else {
      const M = flat(s); devoice(M);
      for (const m of M) {
        units.push({ i: ids.length, m: m.m, voiced: !/^(cl|.+ [IU])$/.test(m.p.join(' ')), whisper: /[IU]/.test(m.p[1]), can: m.can });
        for (const p of m.p) { if (!(ID[p] >= 8)) throw new Error(`音素 ${p} は使えません`); ids.push(ID[p]); pitch.push(m.v); }
        if (m.sep) { seps.push([ids.length, m.q, units.length]); ids.push(ID[m.sep]); pitch.push(0); }
      }
      ids.push(2); pitch.push(0);
    }
    const out = { ids, pitch, units, seps: seps.map(x => x[0]) };
    for (const { i, m } of units) m.lengths.forEach((x, k) => len[i + k] = ratio(x, 'lengths', LEN));
    for (const [i, q] of seps) len[i] = ratio(q.pauseLength, 'pauseLength', PAUSE);
    if (len.some(x => x !== 1)) out.len = Array.from(ids, (_, i) => len[i] ?? 1);
    // 高さのずれ (log)。母音の中ほどは指定どおりにし、隣の拍とは音素の境目をまたいでつなぐ
    const V = units.filter(u => u.voiced), d = units.map(u => ok(u.m.pitch, 'pitch', () => true) * Math.LN2 / 12);
    if (V.some(u => u.m.pitch)) {
      const near = (n, st) => { while (units[n] && !units[n].voiced) n += st; return units[n] && d[n]; };
      const D = units.map((u, n) => { if (u.voiced) return d[n]; const a = near(n, -1), b = near(n, 1); return ((a ?? b) + (b ?? a)) / 2; });
      const cut = new Set(seps.filter(([i]) => ids[i] !== 3).map(x => x[2])), B = out.bend = ids.map(() => [0, 0, 0]), at = (a, b, x) => a + (b - a) * x;
      units.forEach((u, n) => {
        const two = u.m.phonemes.length > 1, a = cut.has(n) || !n ? D[n] : D[n - 1], next = units[n + 1] && !cut.has(n + 1) ? D[n + 1] : D[n], z = at(D[n], next, units[n + 1]?.m.phonemes.length > 1 ? .4 : .5);
        const i = u.i + two; B[i] = [at(a, D[n], two ? .6 : .5), D[n], z]; if (two) B[u.i] = [at(a, D[n], .4), at(a, D[n], .5), at(a, D[n], .6)];
      });
      for (const [i, , n] of seps) { const a = D[n - 1], b = D[n] ?? a; B[i] = [a, (a + b) / 2, b]; }
    }
    return out;
  }
  const bent = ([a, m, b], r) => r < .25 ? a + (m - a) * r * 4 : r > .75 ? m + (b - m) * (r - .75) * 4 : m;
  /** 句 → 無声化する前の拍 {p: 音素, v: 高さの記号, sep} の列 */
  const flat = ({ phrases, end }) => phrases.flatMap((q, n) => {
    const len = q.moras.length, nuc = ok(q.accent, 'accent', x => Number.isInteger(x) && x >= 0 && x <= len), high = j => nuc === 1 && len > 1 ? j === 0 : j > 0 && (!nuc || j < nuc || nuc === len);
    return q.moras.map((m, j) => ({ m, q, p: m.phonemes, devoiced: m.devoiced, v: j + 1 === len && nuc === len ? 3 : !high(j) ? 1 : j + 1 < len && !high(j + 1) ? 3 : 2, sep: j + 1 < len ? '' : n + 1 === phrases.length ? end : q.pause ? '_' : '<sp>' }));
  });
  /** 無声化する前の {symbols, pitch}。chibi-tts の ja-l1-1 形式で、無声化は受け取る側がする */
  function layer1(P, end) {
    const s = plan(P, end), symbols = ['<bos>'], pitch = [0]; if (!s) return { symbols: [], pitch: [] };
    for (const m of flat(s)) { for (const p of m.p) { symbols.push(p); pitch.push(m.v); } if (m.sep) { symbols.push(m.sep); pitch.push(0); } }
    symbols.push('<eos>'); pitch.push(0);
    return { symbols, pitch };
  }
  const VL = new Set('k s t h p f sh ch ts ky hy py fy ty kw'.split(' ')), FR = new Set('s sh h f hy fy'.split(' '));
  function devoice(M) {   // 無声化 (devoice-v2)
    const done = [], fin = m => m.sep && m.sep !== '<sp>';
    const cand = m => m.p.length > 1 && 'iu'.includes(m.p[1]) && VL.has(m.p[0]);
    const can = k => { const m = M[k], n = M[k + 1]; if (fin(m) || !n) return m.p[0] === 's' && m.p[1] === 'u'; return m.v !== 3 && n.p.length > 1 && VL.has(n.p[0]); };
    for (let k = 0; k < M.length; k++) {
      if (!cand(M[k]) || done[k - 1] || !can(k)) continue;
      const n = M[k + 1]; if (n && !fin(M[k]) && FR.has(n.p[0]) && cand(n) && can(k + 1)) { done[++k] = true; } else done[k] = true;
    }
    M.forEach((m, k) => { m.can = cand(m); if (m.can && (m.devoiced ?? done[k])) m.p = [m.p[0], m.p[1].toUpperCase()]; });
  }

  // ---- 数値計算の部品 ----
  /** 後ろに足し、使い終えた前の方を捨てられる列。at(i) は通し番号 i の置き場所 */
  class Tape {
    constructor(d) { this.d = d; this.a = new Float32Array(d * 64); this.from = this.end = 0; }
    at(i) { return (i - this.from) * this.d; }
    push(x) {
      const { d } = this, used = this.at(this.end), n = x.length / d;
      if (used + x.length > this.a.length) { const b = new Float32Array((used + x.length) * 2); b.set(this.a.subarray(0, used)); this.a = b; }
      this.a.set(x, used); this.end += n;
    }
    drop(i) { i = Math.min(i, this.end); if ((i - this.from) * 2 < this.end - this.from) return; if (i > this.from) { this.a.copyWithin(0, this.at(i), this.at(this.end)); this.from = i; } }
    cut(i, j) { return this.a.slice(this.at(i), this.at(j)); }
  }
  const hann = n => Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / n));
  function FFT(n) {
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2), rev = new Uint16Array(n), lg = Math.log2(n);
    for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = -Math.sin(2 * Math.PI * i / n); }
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < lg; b++) r |= (i >> b & 1) << (lg - 1 - b); rev[i] = r; }
    return (re, im) => {
      for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let h = 1, st = n / 2; h < n; h *= 2, st /= 2) for (let i = 0; i < n; i += 2 * h) for (let j = 0, w = 0; j < h; j++, w += st) {
        const a = i + j, b = a + h, x = re[b] * c[w] - im[b] * s[w], y = re[b] * s[w] + im[b] * c[w];
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; }
    };
  }
  const gauss = n => { const o = new Float32Array(n); for (let i = 0; i < n; i += 2) { const r = Math.sqrt(-2 * Math.log(1 - Math.random())), a = 2 * Math.PI * Math.random(); o[i] = r * Math.cos(a); if (i + 1 < n) o[i + 1] = r * Math.sin(a); } return o; };
  /** 音量を0.8倍にし、0.8を超えた所をなめらかに0.99以内へ収める。1サンプルずつ決まるので、音を分けて渡しても継ぎ目が出ない */
  const soft = x => x.map(v => { const y = .8 * v, a = Math.abs(y); return a > .8 ? Math.sign(y) * (.8 + .19 * Math.tanh((a - .8) / .19)) : y; });
  const lifter = (n, first) => Float64Array.from({ length: n }, (_, i) => i + first ? 1 / (1 + (i + first) / 4) : 2);
  const LC = lifter(80, 0), LA = lifter(16, 1), LN = lifter(32, 0), fft512 = FFT(512), fft256 = FFT(256);

  /** 帯域を制限したパルス列を1フレーム分書く。a, b は両端の log F0、c は位相。次の位相を返す */
  function pulse(o, at, a, b, c) {
    for (let i = 0; i < HOP; i++) { const f = Math.exp(a + (b - a) * i / HOP); c += f / SR; c -= Math.floor(c); const th = 2 * Math.PI * c, h = Math.max(1, .47 * SR / f), n = Math.floor(h), d = 2 * Math.sin(th / 2);
      o[at + i] = ((Math.abs(d) < 1e-6 ? n : Math.sin((n + .5) * th) / d - .5) + (h - n) * Math.cos((n + 1) * th)) * Math.sqrt(2 / h); }
    return c;
  }
  /** 畳み込みの層の列。行を少しずつ渡すと、先の行がそろった分だけ結果を返す。まとめて渡しても結果は同じ */
  class Flow {
    constructor(net, n, blocks, loops) { this.net = net; this.d = net.c.d; this.g = net.w[n + '.g']; this.c = net.w[n + '.b'];
      this.L = Array.from({ length: loops * blocks }, (_, t) => ({ dl: 2 ** (Math.floor(t / blocks) % 3), k: net.ff[n][t % blocks], h: new Tape(this.d), r: new Tape(this.d), done: 0 })); }
    push(h, end) {
      const { d } = this;
      this.L.forEach((L, t) => {
        const r = rn(h, d), g = t * d; for (let i = 0; i < r.length; i += d) for (let j = 0; j < d; j++) r[i + j] = r[i + j] * this.g[g + j] + this.c[g + j];
        L.h.push(h); L.r.push(r);
        const T = L.r.end, from = L.done, to = L.done = Math.max(from, end ? T : T - 3 * L.dl), n = to - from, y = new Float32Array(n * d), R = L.r.a, { dw } = L.k;
        for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const s = from + i + (k - 3) * L.dl; if (s < 0 || s >= T) continue; for (let j = 0, p = L.r.at(s), q = i * d, w = k * d; j < d; j++) y[q + j] += R[p + j] * dw[w + j]; }
        const a = L.k.w1(y, n); for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0;
        const z = L.k.w2(a, n); h = L.h.cut(from, to); for (let i = 0; i < h.length; i++) h[i] += z[i];
        L.h.drop(to); L.r.drop(to - 3 * L.dl);
      });
      return rn(h, d);
    }
  }
  /** shape() を少しずつ行う。need(j) は区間 j の計算に要るフレーム番号 */
  class Shaper {
    constructor(N, hop, fft, cep, turn) { Object.assign(this, { N, hop, fft, cep, turn, j: 0, out: 0, src: new Tape(1), w: hann(N), acc: new Float64Array(2 * N), sum: new Float64Array(2 * N) }); this.buf = [0, 1, 2, 3].map(() => new Float64Array(N)); }
    /** ready(j): 区間 j の設定値がそろったか。end: 音源の全体の長さ (分かっていれば) */
    run(ready, end) {
      const { N, hop, fft, w, acc, sum, src } = this, [a, b, x, y] = this.buf, H = N / 2, got = [];
      const J = end === undefined ? Infinity : end / hop + 3;
      for (; this.j < J && (end !== undefined || (this.j * hop + H <= src.end && ready(this.j))); this.j++) {
        const j = this.j, at = j * hop - H;
        a.fill(0); b.fill(0); this.cep(j, a); fft(a, b);
        for (let i = 0; i < N; i++) { const s = at + i; x[i] = s >= 0 && s < src.end ? src.a[s - src.from] * w[i] : 0; y[i] = 0; }
        fft(x, y);
        for (let i = 0; i <= H; i++) {
          const g = Math.exp(Math.min(6, Math.max(-14, a[i]))), t = b[i] + (this.turn ? this.turn(j, i) : 0), c = g * Math.cos(t), s = g * Math.sin(t), r = x[i] * c - y[i] * s, m = i && i < H ? x[i] * s + y[i] * c : 0;
          x[i] = r; y[i] = -m; if (i && i < H) { x[N - i] = r; y[N - i] = m; }
        }
        fft(x, y);
        for (let i = 0; i < N; i++) { acc[i] += x[i] / N * w[i]; sum[i] += w[i] * w[i]; }
        // 次の区間が触れない先頭の hop 個が確定する
        const o = new Float32Array(hop); for (let i = 0; i < hop; i++) o[i] = acc[i] / sum[i];
        const lo = Math.max(0, -at), hi = Math.min(hop, (end ?? Infinity) - at); if (hi > lo) got.push(o.subarray(lo, hi));
        acc.copyWithin(0, hop); sum.copyWithin(0, hop); acc.fill(0, N - hop); sum.fill(0, N - hop);
        src.drop(at + hop);
      }
      const r = new Float32Array(got.reduce((n, g) => n + g.length, 0)); let p = 0; for (const g of got) { r.set(g, p); p += g.length; } return r;
    }
  }
  /** vocode() を少しずつ行う。設定値を push すると、確定した分の音を返す */
  class Vocoder {
    constructor(rough, rnd = {}) {
      const V = this.v = new Tape(OUT), g = (t, k) => V.a[V.at(t) + k]; this.T = Infinity; this.c = 0; this.t = 0; this.rnd = rnd; let turn = null;
      if (rough) {
        const K = [1, 2, 3, 4, 5].map(i => .5 - .5 * Math.cos(2 * Math.PI * i / 7)), n = Math.hypot(...K), W = new Map(), row = j => { let r = W.get(j); if (!r) { W.set(j, r = rnd.phase ? rnd.phase.subarray(j * 257, j * 257 + 257) : gauss(257)); W.delete(j - 8); } return r; };
        const ramp = Float64Array.from({ length: 257 }, (_, i) => Math.min(1, Math.max(0, (i * SR / 512 - 500) / 1500)) * rough / n); let at = -1, R;
        turn = (j, i) => { if (!ramp[i]) return 0; if (at !== j) { at = j; R = K.map((_, k) => row(j + k)); } let s = 0; for (let k = 0; k < 5; k++) s += K[k] * R[k][i]; return s * ramp[i]; };
      }
      const sub = (j, n) => Math.min(j, n * this.T - 1);
      this.h = new Shaper(512, 128, fft512, (j, a) => { const s = sub(j, 2), p = s >> 1, q = Math.min((s + 1) >> 1, this.T - 1);
        for (let i = 0; i < 80; i++) a[i] = .5 * (g(p, 1 + i) + g(q, 1 + i)) * LC[i];
        for (let i = 0; i < 16; i++) a[511 - i] = .5 * (g(p, 81 + i) + g(q, 81 + i)) * LA[i];
        a[0] += g(p, 97 + s % 2); }, turn);
      this.z = new Shaper(256, 64, fft256, (j, a) => { const s = sub(j, 4), p = s >> 2; for (let i = 0; i < 32; i++) a[i] = g(p, 99 + i) * LN[i]; a[0] += g(p, 131 + s % 4); });
      this.over = new Tape(1);   // 雑音側は先に確定するので、声の側がそろうまで置いておく
      this.f0 = t => Math.log(Math.min(1100, Math.max(50, 200 * Math.exp(g(t, 0)))));
    }
    push(v, end) {
      const { v: V, h, z } = this; V.push(v); if (end) this.T = V.end;
      const T = V.end, to = end ? T : Math.max(this.t, T - 1), n = to - this.t, p = new Float32Array(n * HOP);
      for (let k = 0; k < n; k++) { const t = this.t + k, a = this.f0(t), b = this.f0(Math.min(t + 1, T - 1)); this.c = pulse(p, k * HOP, a, b, this.c); }
      const noise = this.rnd.noise ? this.rnd.noise.slice(this.t * HOP, to * HOP) : gauss(n * HOP); this.t = to;
      h.src.push(p); z.src.push(noise); const S = end ? T * HOP : undefined;
      const x = h.run(j => ((j + 1) >> 1) < T, S); this.over.push(z.run(j => (j >> 2) < T, S));
      const O = this.over, m = O.at(O.from + x.length); for (let i = 0; i < m; i++) x[i] += O.a[i];
      O.a.copyWithin(0, m, O.at(O.end)); O.end -= m;
      V.drop(Math.min(h.j >> 1, z.j >> 2, this.t)); return x;
    }
  }

  class Voice {
    static load(bytes) { return new Voice(new Uint8Array(bytes)); }
    constructor(raw) {
      const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), L = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + L))); let o = 4 + L; this.c = H.cfg; this.name = H.name; this.w = {};
      for (const [n, sh, b, ax] of H.t) {
        const size = sh.reduce((a, x) => a * x, 1);
        if (b === 16) { this.w[n] = f16(dv, o, size); o += size * 2; continue; }
        const ns = size / sh[ax], s = f16(dv, o, ns), r = this.w[n] = new Float32Array(size), m = 2 ** b - 1, half = m / 2, per = ax ? sh.slice(1).reduce((a, x) => a * x, 1) : 0; o += ns * 2;
        for (let i = 0; i < size; i++) { const p = i * b; r[i] = ((raw[o + (p >> 3)] >> (p & 7) & m) - half) * s[ax ? Math.floor(i / per) : i % ns]; }
        o += Math.ceil(size * b / 8);
      }
      const { d, ex, eb, db, dl } = this.c, w = this.w, Mul = multiplier(); this.ff = {};
      for (const [n, blocks] of [['enc', eb], ['dec', db]]) this.ff[n] = Array.from({ length: blocks }, (_, b) => { const q = w[`${n}.dw.${b}`]; return { dw: Float32Array.from(q, (_, i) => q[i % d * 7 + Math.floor(i / d)]), w1: Mul(w[`${n}.w1.${b}`], d, d * ex), w2: Mul(w[`${n}.w2.${b}`], d * ex, d) }; });
      this.ahead = Array.from({ length: dl }, (_, l) => 3 * db * 2 ** (l % 3)).reduce((a, b) => a + b, 0);   // 1フレームを決めるのに先を何フレーム見るか
      const last = Mul(w.out, d, OUT), { outb, std, mean } = w; this.out = h => { const v = last(h, h.length / d); for (let i = 0; i < v.length; i++) { const k = i % OUT; v[i] = (v[i] + outb[k]) * std[k] + mean[k]; } return v; };
    }
    /**
     * {ids, pitch} → 24kHz の音を、できた分から順に返す。つなげると synth() と同じ音になる。
     * first は最初に出す長さ (フレーム、1つ約0.011秒)。その後は倍ずつ、most まで延ばす。
     * lead を渡すと、文の頭の無音 (ふつう14フレームほど) をその長さまで詰める。
     * trace に {base, frames, f0} (空の配列) を渡すと、音素ごとの編集前の長さ、使った長さ、ずらす前の高さを書きこむ
     */
    *stream({ ids, pitch, len, bend }, { voice = 0, speed = 1, shift = 0, range = 1, rnd, first = 6, most = 48, lead, trace } = {}) {
      const { w, c } = this, d = c.d, N = ids.length, enc = new Flow(this, 'enc', c.eb, c.el), dec = new Flow(this, 'dec', c.db, c.dl), voc = new Vocoder([1.2, 0, 0, 0][voice], rnd), X = new Tape(d), F = new Tape(1);
      let sent2 = 0, fed = 0, seen = 0, used = 0, sent = 0, skip = 0, a = 0, b = 0, step = first, all = false;
      const more = () => {   // 音素を少し読み進め、長さの分だけ行を並べる
        const n = Math.min(N - fed, fed ? 12 : 24), h = new Float32Array(n * d);
        for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) h[i * d + j] = w.tok[ids[fed + i] * d + j] + w.pit[pitch[fed + i] * d + j] + w.v1[voice * d + j];
        fed += n; const e = enc.push(rn(h, d), fed === N), m = e.length / d, u = matmul(e, m, d, w.dur, 2);
        for (let i = 0; i < m; i++, seen++) {
          const id = ids[seen], on = id === 4 || id >= 8 || id === 1 || id === 2 || u[i * 2 + 1] + w.durb[1] > 0, L = on ? Math.expm1(Math.min(6, Math.max(0, u[i * 2] + w.durb[0]))) : 0, T = on ? Math.max(1, Math.round(L * (len?.[seen] ?? 1) / speed)) : 0, x = new Float32Array(T * d);
          trace?.base.push(L); trace?.frames.push(T);
          for (let k = 0; k < T; k++) { const r = (k + .5) / T, f = [r, 1 - r, Math.log1p(T) / 4, Math.min(k, T - 1 - k, 8) / 8];
            for (let j = 0; j < d; j++) { let s = e[i * d + j] + w.v2[voice * d + j]; for (let q = 0; q < 4; q++) s += f[q] * w.pos[q * d + j]; x[k * d + j] = s; } }
          X.push(rn(x, d)); F.push(Float32Array.from({ length: T }, (_, k) => bend ? bent(bend[seen], (k + .5) / T) : 0)); if (!seen) { a = T * HOP / 4; if (lead < T) { skip = (T - lead) * HOP; } } b = T * HOP / 4;
        }
        all = fed === N;
      };
      const f = z => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, z)));
      more(); const start = this.ahead + 3 + first + skip / HOP;
      for (let goal = start; ; goal += step) {
        while (!all && X.end < goal + 1) more();
        const to = Math.min(goal, X.end), end = all && to === X.end, v = this.out(dec.push(X.cut(used, to), end)); X.drop(used = to);
        if (trace) for (let i = 0; i < v.length; i += OUT) trace.f0.push(v[i]);
        if (shift || bend || range !== 1) for (let i = 0; i < v.length; i += OUT) v[i] = MID[voice] + (v[i] - MID[voice]) * range + shift + F.a[F.at(sent2++)];
        F.drop(sent2);
        const y = voc.push(v, end), S = all ? X.end * HOP : Infinity;
        for (let i = 0; i < y.length; i++, sent++) y[i] *= (skip ? f((sent - skip) / (2 * HOP)) : f((sent - a) / a)) * (S === Infinity ? 1 : f((S - b - sent) / b));
        const from = Math.max(0, skip - sent + y.length); if (from < y.length) yield y.subarray(from); if (end) return; if (goal > start) step = Math.min(step * 2, most);
      }
    }
    /** 文の列を順に読み、{s: 文, audio} をできた分から返す。後から全体の音量は下げられないので、soft() で大きさを抑える */
    *read(list, options) {
      let first = true;
      for (const s of list) { for (const x of this.stream(encode(s), { ...options, lead: first ? s.en ? 7 : 5 : undefined })) yield { s, audio: soft(x) }; first = false; }
    }
    /** {ids, pitch} → 1文まとめた音 (24kHz) */
    synth(s, options) {
      const p = [...this.stream(s, { ...options, first: 64, most: 64 })], o = new Float32Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { o.set(x, at); at += x.length; } return o;
    }
  }
  /** 英語の音素列 → 語ごとの編集できる形 */
  function words(ids, names) {
    const W = []; let w;
    for (const id of ids) if (id >= 53) { if (!w) W.push(w = { accent: null, pause: false, pauseLength: 1, moras: [] }); w.moras.push(mora(names[id - 53].replace('en_', ''), [names[id - 53]])); } else if (w) { w.pause = id > 4; w = null; }
    return W;
  }
  /** 文章 → 文ごとの編集できる形 {text, en: 英語の文か, phrases}。Y は mame-yomi、E は英語の発音 */
  Voice.plan = (Y, text, E) => [...Voice.each(Y, text, E)];
  /** 文章 → 文ごとの {text, ids, pitch, en: 英語の文か} */
  Voice.sentences = (Y, text, E) => Voice.plan(Y, text, E).map(s => ({ text: s.text, en: s.en, ...encode(s) }));
  const LONG = 300, DIGIT = /[0-9０-９]/;
  const JA = /[ぁ-ヿ々]|\p{Script=Han}/u, ABBR = /(?:^|[^A-Za-z])(?:[A-Za-z]|mrs?|ms|drs?|prof|st|vs|no|nos|vol|fig|figs|ver|ch|sec|pp?|ed|eds|etc|al|cf|ca|approx|inc|co|corp|ltd|dept|est|jr|sr|gen|sen|rep|rev|gov|capt|col|lt|sgt|ave|blvd|rd|mt|ft|tel|ext|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)$/i;
  /** 英語だけの文の「.」のすぐ後に日本語が続く所を、改行で分ける。略語の「.」では分けない */
  const splitEnglish = text => text.replace(/(?<=[A-Za-z0-9]['"”)]*)\.['"”)]*(?=\s*[「『（(【〈《"“]*(?:[ぁ-ヿ々]|\p{Script=Han}))/gu, (dot, i) => {
    const s = text.slice(0, i).split(/[。．！？!?\n]/).at(-1);
    return !JA.test(s) && /[A-Za-z]{2}/.test(s) && !ABBR.test(s) ? dot + '\n' : dot;
  });
  /** 同じことを1文 (長い文は読点で分けた1片) ずつ行う。最初の分だけ先に読めるので、長い文章でも待たせない */
  Voice.each = function* (Y, text, E) {
    const middle = t => [...t.matchAll(/[、,，]/g)].map(m => m.index + 1).filter(i => i < t.length && !(DIGIT.test(t[i - 2]) && DIGIT.test(t[i]))).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
    const add = function* (t, end) {
      // この長さなら必ず分けることになるので、全体を読む前に分けて、先頭の片を早く返す
      const early = t.length > LONG && middle(t); if (early) { yield* add(t.slice(0, early), '_'); yield* add(t.slice(early), end); return; }
      if (E.constructor.isEnglish(t)) { const s = E.symbols(t); if (s) yield { text: t, en: true, ...s, phrases: words(s.ids, E.constructor.SYM) }; return; }
      const P = Y.constructor.phrases(Y.read(E.mix(t))), s = plan(P, end); if (!s) return;
      const cut = encode(s).ids.length > 220 && middle(t);
      if (cut) { yield* add(t.slice(0, cut), '_'); yield* add(t.slice(cut), end); } else yield { text: t, ...s }; };
    for (const m of splitEnglish(text.replace(/([a-z0-9]['"”)]*\.)(?<!\b(?:Mr|Mrs|Ms|Dr|St|vs|Prof)\.)\s+(?=["“'(]*[A-Z])/g, '$1\n')).matchAll(/(?:[^。．！？!?\n]|(?<=[0-9０-９])．(?=[0-9０-９]))+(?:[。．！？!?]+[」』）)】〉》"”]*)?/g)) { const t = m[0].trim(); if (/[\p{L}\p{N}]/u.test(t)) yield* add(t, /[?？]/.test(t) ? '?' : /[!！]/.test(t) ? '!' : '_'); }
  };
  Object.assign(Voice, { SR, HOP, MID, SYM, moras: k => moras(k).map(m => mora(m.text, m.phonemes)), encode, layer1,
    parts: { OUT, ID, Flow, Tape, Vocoder, rn, soft, plan, flat, devoice, moras } });   // demo/talk.js が使う内部の部品
  return Voice;
})();
export default Voice;
