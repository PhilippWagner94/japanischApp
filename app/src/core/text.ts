import { KANA } from '../data';

/* ===== Satz-Parser: 日本人[にほんじん] | Tokens mit | ===== */
const RE_FURI = /([㐀-鿿々〆]+)\[([^\]]+)\]/g;
export const P = {
  tokens: (s: string) => s.split('|'),
  surface: (s: string) => s.replace(RE_FURI, '$1').replace(/\|/g, ''),
  reading: (s: string) => s.replace(RE_FURI, '$2').replace(/\|/g, ''),
  /** Zerlegt einen Satz in Text- und Kanji-Teile (für <ruby>) */
  parts(s: string): ({ t: string } | { k: string; r: string })[] {
    const str = s.replace(/\|/g, '');
    const out: ({ t: string } | { k: string; r: string })[] = [];
    let last = 0;
    for (const m of str.matchAll(RE_FURI)) {
      if (m.index! > last) out.push({ t: str.slice(last, m.index) });
      out.push({ k: m[1], r: m[2] });
      last = m.index! + m[0].length;
    }
    if (last < str.length) out.push({ t: str.slice(last) });
    return out;
  },
};

/* ===== Romaji → Hiragana ===== */
const R2K: Record<string, string> = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', sa: 'さ', shi: 'し', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', chi: 'ち', tsu: 'つ', te: 'て', to: 'と', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', he: 'へ', ho: 'ほ', ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  da: 'だ', de: 'で', do: 'ど', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ', hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
  jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', la: 'ら', li: 'り', lu: 'る', le: 'れ', lo: 'ろ',
  wi: 'うぃ', we: 'うぇ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', she: 'しぇ', che: 'ちぇ', je: 'じぇ',
  xtu: 'っ', ltu: 'っ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', '-': 'ー',
};
export function romajiToKana(inp: string) {
  const s = inp.toLowerCase().replace(/[\s　]+/g, '');
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[^a-z\-']/.test(c)) { out += c; i++; continue; }
    if (i + 1 < s.length && c === s[i + 1] && /[kstpcgbdzhfjrmwy]/.test(c)) { out += 'っ'; i++; continue; }
    if (c === 'n') {
      const nx = s[i + 1];
      if (nx === "'") { out += 'ん'; i += 2; continue; }
      if (nx === 'n' && !(s[i + 2] && /[aiueoy]/.test(s[i + 2]))) { out += 'ん'; i += 2; continue; }
      if (!nx || !/[aiueoy]/.test(nx)) { out += 'ん'; i++; continue; }
    }
    let hit = false;
    for (const L of [3, 2, 1]) {
      const sub = s.substr(i, L);
      if (R2K[sub]) { out += R2K[sub]; i += L; hit = true; break; }
    }
    if (!hit) { out += c; i++; }
  }
  return out;
}
export const toHira = (s: string) => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
function vowelOf(ch: string) {
  const rows: Record<string, string> = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };
  const k = KANA[ch] || KANA[ch.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))];
  if (k && k.ro && k.ro !== 'n') return rows[k.ro.slice(-1)] || '';
  const sm: Record<string, string> = { ゃ: 'あ', ゅ: 'う', ょ: 'お', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お' };
  return sm[ch] || '';
}
/** Vergleichsform: Hiragana, ー wird zum Vokal, ohne Satzzeichen */
export function norm(str: string) {
  const s = toHira(romajiToKana(String(str))).replace(/[\s　、。，．,.!?！？「」『』～~・：:（）()]/g, '');
  let out = '';
  for (const ch of s) out += ch === 'ー' ? vowelOf(out.slice(-1)) : ch;
  return out.replace(/を/g, 'お');
}
function lev(a: string, b: string) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
export const sim = (a: string, b: string) => { a = norm(a); b = norm(b); const L = Math.max(a.length, b.length); return L ? 1 - lev(a, b) / L : 1; };
export const romaOf = (s: string) => {
  let o = '', dbl = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === 'っ' || c === 'ッ') { dbl = true; continue; }
    const two = s.substr(i, 2);
    let r: string;
    if (KANA[two]) { r = KANA[two].ro; i++; } else if (KANA[c]) r = KANA[c].ro; else r = c;
    if (dbl) { r = (r.startsWith('ch') ? 't' : r[0]) + r; dbl = false; }
    o += r;
  }
  return o;
};
