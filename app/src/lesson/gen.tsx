/* ===== Fragengeneratoren: aus Wörtern, Kana, Kanji und Sätzen werden Fragen ===== */
import { ALL_GROUPS, KANA_SIM, KANJI, KWORDS, LESSONS, PAIRS, RO_ALT, type KanaLesson, type Sent } from '../data';
import { Items, type KanaItem, type KanjiItem, type WordItem } from '../core/items';
import { MODES_BY_KIND, type Mode } from '../core/srs';
import { S } from '../core/store';
import { P, romaOf, romajiToKana } from '../core/text';
import { rnd, shuffle, uniq } from '../core/util';
import { Furi, JpS, PlayBtn, WordJp } from '../quiz/jp';
import { choiceQ, speakQ, typeQ } from '../quiz/questions';
import type { Question } from '../quiz/types';

export const PARTICLES = ['は', 'が', 'を', 'に', 'で', 'の', 'も', 'か', 'と'];

/* --- Distraktoren --- */
export function wordDists(it: WordItem, n = 3) {
  const all = Object.values(Items).filter((x): x is WordItem => x.kind === 'word' && x.id !== it.id && x.de !== it.de && x.kana !== it.kana && x.kana.length > 1);
  const seen = (x: WordItem) => (S.items[x.id] && !S.items[x.id].pending) || x.lesson === it.lesson;
  const pools = [shuffle(all.filter(x => x.lesson === it.lesson)), shuffle(all.filter(x => x.deck === it.deck && seen(x))), shuffle(all.filter(seen)), shuffle(all)];
  const out: WordItem[] = []; const seenDe = new Set([it.de]);
  for (const p of pools) for (const x of p) { if (out.length >= n) break; if (!seenDe.has(x.de) && !out.includes(x)) { out.push(x); seenDe.add(x.de); } }
  return out;
}
function kanaPoolDefault(it: KanaItem) {
  const kana = Object.values(Items).filter((x): x is KanaItem => x.kind === 'kana' && x.script === it.script);
  let p = kana.filter(x => S.items[x.id] || x.group === it.group);
  if (p.length < 8) p = kana.filter(x => !/^(h|k)-c/.test(x.group) && x.group !== 'k-x');
  return p.map(x => x.ch);
}
export function kanaDists(ch: string, n = 3, pool?: string[]) {
  const it = Items['ka:' + ch] as KanaItem;
  const pl = (pool || kanaPoolDefault(it)).filter(c => c !== ch && Items['ka:' + c]);
  const simG = (KANA_SIM.find(g => g.includes(ch)) || []).filter(c => pl.includes(c));
  const same = shuffle(pl.filter(c => (Items['ka:' + c] as KanaItem).group === it.group && !simG.includes(c)));
  const rest = shuffle(pl.filter(c => !simG.includes(c) && !same.includes(c)));
  const out: string[] = []; const roS = new Set([it.ro]);
  for (const c of [...shuffle(simG), ...same, ...rest]) {
    if (out.length >= n) break;
    const r = (Items['ka:' + c] as KanaItem).ro;
    if (!roS.has(r)) { out.push(c); roS.add(r); }
  }
  return out;
}

/* --- Frage zu einem Item in einem bestimmten Modus --- */
export function nextMode(id: string): Mode {
  const it = Items[id]; const s = S.items[id] || { ok: {} as Record<string, number> };
  let best: Mode = MODES_BY_KIND[it.kind][0], bc = 1e9;
  shuffle(MODES_BY_KIND[it.kind]).forEach(m => { const c = (s.ok && s.ok[m]) || 0; if (c < bc) { bc = c; best = m; } });
  return best;
}
const kanaTypeAnswers = (it: KanaItem) => [it.ro, ...(RO_ALT[it.ro] || [])].map(romajiToKana).concat([it.ch]);
const kanaAccept = (it: KanaItem) => (v: string) => v.toLowerCase() === it.ro || (RO_ALT[it.ro] || []).includes(v.toLowerCase());
const BigJp = ({ t }: { t: string }) => <span className="jp big">{t}</span>;

export function itemQ(id: string, mode?: Mode, pool?: string[]): Question {
  const it = Items[id]; const m = mode || nextMode(id);
  if (it.kind === 'kana') {
    const ds = kanaDists(it.ch, 3, pool).map(c => Items['ka:' + c] as KanaItem);
    if (m === 'read') return choiceQ({ id, mode: m, err: 'kana', title: 'Lesen', audio: it.ch, autoplay: false,
      prompt: <><div className="big-jp">{it.ch}</div><div className="muted center">Wie liest man dieses Zeichen?</div></>,
      options: [it, ...ds].map(x => ({ h: x.ro, ok: x === it, id: x.id })), explain: `${it.ch} = ${it.ro}` });
    if (m === 'hear') return choiceQ({ id, mode: m, err: 'hear', title: 'Hören und wählen', prompt: 'Welches Zeichen hörst du?', audio: it.ch, grid: true, bigOpt: true,
      options: [it, ...ds].map(x => ({ h: <BigJp t={x.ch} />, ok: x === it, id: x.id })), explain: `${it.ch} = ${it.ro}` });
    return typeQ({ id, mode: 'type', err: 'kana', title: 'Eintippen', placeholder: 'Romaji',
      prompt: <><div className="big-jp">{it.ch}</div><div className="muted center">Tippe die Lesung (Romaji).</div></>,
      answers: kanaTypeAnswers(it), show: it.ro, accept: kanaAccept(it) });
  }
  if (it.kind === 'word') {
    const ds = wordDists(it);
    const ans = [it.kana, ...(it.kanji ? [it.kanji] : [])];
    if (m === 'mc') return choiceQ({ id, mode: m, err: 'vocab', title: 'Was heißt das?', prompt: <div className="big-jp"><WordJp it={it} /></div>, audio: it.kana,
      options: [it, ...ds].map(x => ({ h: x.de, ok: x === it, id: x.id })) });
    if (m === 'mcr') return choiceQ({ id, mode: 'mc', err: 'vocab', title: 'Wie sagt man das?', prompt: <div className="big-de">{it.de}</div>,
      options: [it, ...ds].map(x => ({ h: <WordJp it={x} />, ok: x === it, id: x.id })), explain: romaOf(it.kana) });
    if (m === 'hear') return choiceQ({ id, mode: m, err: 'hear', title: 'Hören und wählen', prompt: 'Welches Wort hörst du?', audio: it.kana, slow: true,
      options: [it, ...ds].map(x => ({ h: <><WordJp it={x} /><small className="sub">{x.de}</small></>, ok: x === it, id: x.id })) });
    if (m === 'type') return typeQ({ jp: true, id, mode: m, err: 'vocab', title: 'Auf Japanisch schreiben',
      prompt: <><div className="big-de">{it.de}</div><div className="muted center">Tippe das Wort auf Japanisch.</div></>,
      answers: ans, show: it.kana + (it.kanji ? ` (${it.kanji})` : '') });
    return speakQ_word(it);
  }
  return kanjiQ(it, m);
}
const speakQ_word = (it: WordItem) => speakQ({ id: it.id, html: <WordJp it={it} big />, say: it.kana, de: it.de });

function kanjiQ(k: KanjiItem, m: Mode): Question {
  if (m === 'mc' && k.words.length) {
    const w = k.words[rnd(k.words.length)];
    const others = shuffle(Object.values(KANJI).flatMap(x => x.words).filter(x => x[1] !== w[1])).filter((x, i, a) => a.findIndex(y => y[1] === x[1]) === i).slice(0, 3);
    return choiceQ({ id: k.id, mode: 'mc', err: 'kanji', title: 'Kanji-Wort lesen', audio: w[1], autoplay: false,
      prompt: <><div className="big-jp">{w[0]}</div><div className="muted center">Wie liest man dieses Wort? ({w[2]})</div></>,
      options: [w, ...others].map(x => ({ h: <span className="jp">{x[1]}</span>, ok: x === w })), explain: `${w[0]} = ${w[1]}: ${w[2]}` });
  }
  const ds = shuffle(Object.values(KANJI).filter(x => x.c !== k.c && x.de !== k.de)).slice(0, 3);
  return choiceQ({ id: k.id, mode: 'read', err: 'kanji', title: 'Kanji erkennen',
    prompt: <><div className="big-jp">{k.c}</div><div className="muted center">Was bedeutet dieses Kanji?</div></>,
    options: [k, ...ds].map(x => ({ h: x.de, ok: x.c === k.c, id: 'kj:' + x.c })), explain: `${k.c}: ${k.de} (${k.on}${k.kun ? ' / ' + k.kun : ''})` });
}

/** Wort lesen: Kanji/Kana ohne Furigana, Antwort als Romaji oder Bedeutung */
export function readWordQ(id: string): Question {
  const it = Items[id] as WordItem; const ds = wordDists(it); const withRo = S.settings.romajiHelp;
  return choiceQ({ id, mode: 'mc', err: 'read', title: 'Lesen',
    prompt: <><div className="big-jp"><WordJp it={it} noRuby /></div><div className="muted center">{withRo ? 'Wie liest man das?' : 'Was bedeutet das?'}</div></>,
    options: [it, ...ds].map(x => ({ h: withRo ? romaOf(x.kana) : x.de, ok: x === it, id: x.id })), explain: `${it.kana} = ${it.de}` });
}
/** Zusammengesetztes Kanji-Wort aus den Teilen erschließen */
export function compoundQ(kanjiIds: string[]): Question | null {
  const comps = kanjiIds.flatMap(id => (Items[id] as KanjiItem).words)
    .filter(w => [...w[0]].length >= 2 && [...w[0]].every(c => KANJI[c] || /[ぁ-ん]/.test(c)) && [...w[0]].some(c => KANJI[c]));
  const wc = shuffle(comps)[0];
  if (!wc) return null;
  return choiceQ({ err: 'kanji', title: 'Zusammengesetztes Kanji-Wort', audio: wc[1], autoplay: false,
    prompt: <><div className="big-jp">{wc[0]}</div><div className="muted center">{[...wc[0]].filter(c => KANJI[c]).map(c => `${c} = ${KANJI[c].de}`).join(' + ')}<br />Wie liest man es?</div></>,
    options: [wc, ...shuffle(Object.values(KANJI).flatMap(x => x.words).filter(x => x[1] !== wc[1])).slice(0, 3)].map(x => ({ h: <span className="jp">{x[1]}</span>, ok: x === wc })),
    explain: `${wc[0]} = ${wc[1]}: ${wc[2]}` });
}

/* --- Satz-Hilfen --- */
export const sentTokens = (s: Sent) => P.tokens(s.s);
export const sentReading = (s: Sent) => P.reading(s.s);
export function sentVariants(s: Sent) {
  const alt = sentTokens(s).map(t => P.reading(t)).map(t => (t === 'は' ? 'わ' : t === 'へ' ? 'え' : t)).join('');
  return uniq([sentReading(s), alt, P.surface(s.s)]);
}
export function partQuestions(sents: Sent[], n: number): Question[] {
  const out: Question[] = [];
  for (const s of shuffle(sents)) {
    const toks = sentTokens(s);
    const idx = toks.map((t, i) => (PARTICLES.includes(t) ? i : -1)).filter(i => i >= 0);
    if (!idx.length) continue;
    const i = idx[rnd(idx.length)]; const right = toks[i];
    out.push(choiceQ({ err: 'particle', title: 'Partikel einsetzen', audio: sentReading(s), autoplay: false, grid: true,
      prompt: <><div className="big-jp">{toks.map((t, j) => <span key={j}>{j === i ? <span className="blank">＿</span> : <Furi s={t} />} </span>)}</div><div className="muted center">{s.de}</div></>,
      options: [right, ...shuffle(PARTICLES.filter(p => p !== right)).slice(0, 3)].map(p => ({ h: <BigJp t={p} />, ok: p === right })),
      explain: <JpS s={s.s} /> }));
    if (out.length >= n) break;
  }
  return out;
}
export const translateQ = (s: Sent) => typeQ({ jp: true, err: 'translate', title: 'Übersetzen',
  prompt: <><div className="big-de">{s.de}</div><div className="muted center">Schreibe den Satz auf Japanisch in Kana. Das Partikel は kannst du als は oder わ schreiben.</div></>,
  answers: sentVariants(s), show: P.reading(s.s), placeholder: 'Satz tippen', explain: <JpS s={s.s} /> });
export const allSents = () => LESSONS.flatMap(l => (l.type === 'content' ? l.sents : []));

export function minimalPairQ(p: [string, string, string, string]): Question {
  const first = Math.random() < 0.5; const w = first ? p[0] : p[2];
  return choiceQ({ err: 'hear', title: 'Welches Wort hörst du?', prompt: 'Ähnliche Laute: Welches Wort hörst du?', audio: w, slow: true,
    options: [{ h: <><span className="jp">{p[0]}</span><small className="sub">{p[1]}</small></>, ok: first }, { h: <><span className="jp">{p[2]}</span><small className="sub">{p[3]}</small></>, ok: !first }],
    explain: `${p[0]} (${p[1]}) ≠ ${p[2]} (${p[3]}). Achte auf Länge der Vokale und das kleine っ.` });
}
export const randomPair = () => PAIRS[rnd(PAIRS.length)];

/* --- Kana-Lektionen --- */
export function kanaCtx(l: KanaLesson) {
  const kl = LESSONS.filter((x): x is KanaLesson => x.type === 'kana'); const idx = kl.indexOf(l);
  const gIds = kl.slice(0, idx + 1).flatMap(x => x.groups);
  const groups = gIds.map(g => ALL_GROUPS.find(x => x.id === g)!).filter(Boolean);
  const learned = new Set<string>(); groups.forEach(g => g.chars.forEach(c => { for (const ch of c.ch) learned.add(ch); }));
  if (gIds.some(g => /^[hk]-c1$/.test(g)) || idx >= 2) 'っゃゅょ'.split('').forEach(c => learned.add(c));
  if (gIds.some(g => g.startsWith('k-'))) 'ーッャュョ'.split('').forEach(c => learned.add(c));
  const cur = l.groups.map(g => ALL_GROUPS.find(x => x.id === g)!).flatMap(g => g.chars);
  const curChars = new Set<string>(); cur.forEach(c => { for (const ch of c.ch) curChars.add(ch); });
  const words = KWORDS.filter(w => [...w.k].every(c => learned.has(c)));
  const wcur = words.filter(w => [...w.k].some(c => curChars.has(c)));
  return { idx, learned, cur, pool: groups.flatMap(g => g.chars.map(c => c.ch)), words: wcur.length >= 5 ? wcur : words };
}
export const splitKana = (w: string) => w.match(/[^ゃゅょャュョぁぃぅぇぉ][ゃゅょャュョぁぃぅぇぉ]?/g) || [w];
export { kanaTypeAnswers, kanaAccept, BigJp, PlayBtn };
