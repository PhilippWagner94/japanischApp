/* ===== Übungsabfolgen: Lektionen (10 Übungen), Stilles Training, Kanji-Werkstatt ===== */
import type { ReactNode } from 'react';
import { ALL_GROUPS, KANA_SIM, KW_FAMS, KWM, KWORDS, LESSONS, PAIRS, type ContentLesson, type KanaLesson, type KwFamily, type KwPicGroup, type Lesson, type Sent } from '../data';
import { Items, type KanaItem, type KanjiItem, type WordItem } from '../core/items';
import { MODES_BY_KIND, dueList, lessonItems, weakList, type Mode } from '../core/srs';
import { S } from '../core/store';
import { P, romaOf } from '../core/text';
import { rnd, shuffle, taker, uniq } from '../core/util';
import { isSkipped } from '../core/progress';
import { JpS, PlayBtn, Say, WordJp } from '../quiz/jp';
import { carouselQ, choiceQ, dialogQ, infoQ, matchQ, multiQ, orderQ, revealQ, speakQ, typeQ } from '../quiz/questions';
import type { Question, Slot, SlotCtx } from '../quiz/types';
import {
  BigJp, allSents, compoundQ, itemQ, kanaAccept, kanaCtx, kanaDists, kanaTypeAnswers, minimalPairQ, nextMode, partQuestions,
  readWordQ, sentReading, sentTokens, splitKana, translateQ, wordDists,
} from './gen';

export type Slots = Slot[] & { ctx: SlotCtx };
const mk = (ctx: SlotCtx) => { const slots = [] as unknown as Slots; slots.ctx = ctx; const add = (name: string, icon: string, build: () => Question[]) => slots.push({ name, icon, build }); return { slots, add }; };

export function buildSlots(l: Lesson): Slots { return l.type === 'kana' ? kanaSlots(l) : contentSlots(l); }

/** Aufwärmen: bis zu 3 fällige oder schwache Elemente früherer Lektionen (nichts fällig → Übung entfällt) */
function warmupQs(ctx: SlotCtx, n = 3) {
  let list = shuffle(dueList().filter(id => !ctx.lessonIds.has(id))).slice(0, n);
  if (list.length < n) list = list.concat(weakList().filter(id => !list.includes(id) && !ctx.lessonIds.has(id)).slice(0, n - list.length));
  return list.map(id => itemQ(id));
}
/** Verpasste Elemente in anderer Form wiederholen */
function missedQs(ctx: SlotCtx, max: number, fallback: () => Question[]) {
  const ids = uniq(ctx.missed).slice(0, max);
  if (!ids.length) return fallback();
  return ids.map(id => {
    const modes = MODES_BY_KIND[Items[id].kind];
    const ko = S.items[id] && S.items[id].ko ? Object.keys(S.items[id].ko) : [];
    const last = ko[ko.length - 1];
    return itemQ(id, modes.find(m => m !== last && m !== 'speak') || modes[0]);
  });
}
const sentSpeakQ = (s: Sent) => speakQ({ title: 'Satz nachsprechen', html: <JpS s={s.s} />, say: sentReading(s), alt: [P.surface(s.s)], de: s.de, strict: 0.75 });
const readingQs = (l: ContentLesson, withAudio = true): Question[] => {
  const r = l.reading;
  return [infoQ({ title: 'Lesetext', content: <div className="card"><h3>Lies den Text</h3>
      <div className="readtext">{r.lines.map((x, i) => <div key={i}><JpS s={x} /></div>)}</div>
      {withAudio && <PlayBtn text={r.lines.map(P.reading).join('。')} />}
      <details><summary>Übersetzung zeigen</summary><p>{r.de}</p></details></div> }),
    ...r.q.map(q => choiceQ({ err: 'read', title: 'Verständnis', prompt: q.q, options: q.o.map((x, i) => ({ h: x, ok: i === q.a })) }))];
};
const listenQs = (l: ContentLesson): Question[] => l.listen.q.map(q => choiceQ({ err: 'hear', title: 'Hörverständnis', audio: l.listen.text, slow: true,
  prompt: <>Höre den Text und beantworte die Frage:<br /><b>{q.q}</b></>, options: q.o.map((x, i) => ({ h: x, ok: i === q.a })),
  explain: <><JpS s={l.listen.text} /><br /><span className="muted">{l.listen.de}</span></> }));

/* ===== Inhalts-Lektion: 10 Übungen, ca. 25–30 Fragen ===== */
function contentSlots(l: ContentLesson): Slots {
  const wordItems = l.words.map(w => Items['w:' + w[0]] as WordItem).filter(Boolean);
  const ctx: SlotCtx = { lessonIds: new Set(lessonItems(l)), missed: [] };
  const T = taker(wordItems.map(w => w.id));
  const sents = l.sents || [];
  const kanjiIds = (l.kanji || []).map(k => 'kj:' + k).filter(id => Items[id]);
  const tries = (S.lessons[l.id] && S.lessons[l.id].tries) || 0;
  const { slots, add } = mk(ctx);

  add('Aufwärmen', '🔥', () => warmupQs(ctx));
  add('Neue Wörter', '🆕', () => {
    lessonItems(l).forEach(id => { if (S.items[id]) delete S.items[id].pending; });
    const cards = wordItems.filter(it => it.lesson === l.id).map(it => ({ say: it.kana, content:
      <div className="card wcard"><div className="emoji">{it.emoji}</div>{it.kanji && <div className="kana-oben jp">{it.kana}</div>}<WordJp it={it} big noRuby /><div className="roma">{romaOf(it.kana)}</div><div className="de">{it.de}</div><div className="wc-play"><PlayBtn text={it.kana} lg /> <PlayBtn text={it.kana} slow /></div></div> }));
    if (kanjiIds.length) cards.push({ say: '', content: <div className="card"><h3>Neue Kanji in dieser Lektion</h3><div className="kanji-list">{kanjiIds.map(id => {
      const k = Items[id] as KanjiItem;
      return <div className="kj" key={id}><div className="kj-c">{k.c}</div><div><b>{k.de}</b><div className="muted">On: {k.on}{k.kun ? ' · Kun: ' + k.kun : ''}</div>
        {k.hint && <div className="muted">💡 {k.hint}</div>}
        <div className="muted">{k.words.map((w, i) => <span key={i}>{i > 0 && ' · '}<span className="jp">{w[0]}</span> ({w[1]}) {w[2]}</span>)}</div></div></div>;
    })}</div></div> });
    return [carouselQ({ title: 'Neue Wörter und Kanji', cards })];
  });
  add('Grammatik', '📘', () => {
    const g = l.grammar;
    return [infoQ({ title: g.title, content: <div className="card"><h3>{g.title}</h3>{g.body.map((b, i) => <p key={i}>{b}</p>)}
        <div className="examples">{g.ex.map((e, i) => <div className="ex" key={i}><JpS s={e[0]} /><PlayBtn text={P.reading(e[0])} /><div className="muted">{e[1]}</div></div>)}</div></div> }),
      choiceQ({ err: 'general', title: 'Kurz überprüft', prompt: g.check.q,
        options: g.check.o.map((x, i) => ({ h: /[ぁ-ん一-龥]/.test(x) && x.length < 12 ? <span className="jp">{x}</span> : x, ok: i === g.check.a })) })];
  });
  add('Zuordnen', '🔗', () => [matchQ({ prompt: 'Ordne die Wörter ihrer Bedeutung zu.',
    pairs: T(5).map(id => { const it = Items[id] as WordItem; return { a: <WordJp it={it} />, b: it.de, id, say: it.kana }; }) })]);
  add('Wortschatz', '🔤', () => T(4).map((id, i) => itemQ(id, i % 2 ? 'mcr' : 'mc')));
  add('Hören', '👂', () => {
    const [h, d] = T(2);
    const it = Items[d] as WordItem;
    return [itemQ(h, 'hear'),
      typeQ({ jp: true, slow: true, id: d, mode: 'type', err: 'hear', title: 'Diktat', prompt: 'Höre zu und wähle die Zeichen, die du hörst.', audio: it.kana,
        answers: [it.kana, ...(it.kanji ? [it.kanji] : [])], show: it.kana + (it.kanji ? ` (${it.kanji})` : ''), explain: it.de }),
      minimalPairQ(PAIRS[rnd(PAIRS.length)])];
  });
  add('Lesen und Kanji', '漢', () => {
    const qs: Question[] = [];
    if (kanjiIds.length) {
      const tk = taker(kanjiIds);
      qs.push(itemQ(tk(1)[0], 'read'));
      qs.push(compoundQ(kanjiIds) || itemQ(tk(1)[0], 'mc'));
      qs.push(readWordQ(T(1)[0]));
    } else {
      const seen = Object.values(Items).filter(x => x.kind === 'kanji' && S.items[x.id] && !S.items[x.id].pending).map(x => x.id);
      T(2).forEach(id => qs.push(readWordQ(id)));
      qs.push(seen.length ? itemQ(seen[rnd(seen.length)], 'read') : readWordQ(T(1)[0]));
    }
    return qs;
  });
  add('Sätze bauen', '🧩', () => {
    const qs: Question[] = [];
    const pq = partQuestions(sents, 1); qs.push(...(pq.length ? pq : partQuestions(allSents(), 1)));
    const pool = sents.filter(s => sentTokens(s).length >= 2);
    const [o1] = taker(pool)(1); if (o1) qs.push(orderQ({ prompt: <>Bilde den Satz: <b>{o1.de}</b></>, tokens: sentTokens(o1), answer: o1.s }));
    const [t1] = taker(sents.filter(s => s !== o1))(1); if (t1) qs.push(translateQ(t1));
    return qs;
  });
  /* Lese- und Hörtext wechseln sich bei jedem Durchgang ab */
  add(tries % 2 ? 'Hörtext' : 'Lesetext', tries % 2 ? '🔊' : '📰', () => (tries % 2 ? listenQs(l) : readingQs(l)));
  add('Gespräch und Abschluss', '💬', () => {
    const sp = tries % 2 && sents.length ? sentSpeakQ(sents[rnd(sents.length)]) : itemQ(T(1)[0], 'speak');
    return [dialogQ(l.dialog), sp, ...missedQs(ctx, 3, () => [])];
  });
  return slots;
}

/* ===== Kana-Lektion: 10 Übungen, ca. 25–30 Fragen ===== */
function kanaSlots(l: KanaLesson): Slots {
  const K = kanaCtx(l);
  const ctx: SlotCtx = { lessonIds: new Set(lessonItems(l)), missed: [] };
  const curIds = K.cur.map(c => 'ka:' + c.ch);
  const T = taker(curIds);
  const words = K.words.length ? K.words : [{ k: 'あい', de: 'Liebe' }];
  const wordsT = taker(words);
  const kPool = K.pool;
  const { slots, add } = mk(ctx);
  const ki = (id: string) => Items[id] as KanaItem;
  const charChoice = (it: KanaItem, opts: string[], title: string, prompt: ReactNode) => choiceQ({ id: it.id, mode: 'read', err: 'kana', title, prompt, grid: true, bigOpt: true,
    audio: it.ch, autoplay: false, options: opts.map(c => ({ h: <BigJp t={c} />, ok: c === it.ch, id: 'ka:' + c })), explain: `${it.ch} = ${it.ro}` });

  add('Aufwärmen', '🔥', () => warmupQs(ctx));
  add('Zeichen kennenlernen', '🆕', () => {
    curIds.forEach(id => { if (S.items[id]) delete S.items[id].pending; });
    return [infoQ({ title: 'Zeichen kennenlernen', content: <div className="card"><h3>{l.title}</h3>
      <div className="tipbox">{l.tips.map((t, i) => <p key={i}>{t}</p>)}</div>
      <p className="muted">Tippe auf ein Zeichen, um es zu hören.</p>
      {l.groups.map(g => { const G_ = ALL_GROUPS.find(x => x.id === g)!; return <div key={g}><h4>{G_.name}</h4><div className="kgrid">{G_.chars.map(c =>
        <Say key={c.ch} text={c.ch} className="kcell"><span className="jp big">{c.ch}</span><small>{c.ro}</small></Say>)}</div></div>; })}</div> })];
  });
  add('Zuordnen', '🔗', () => [matchQ({ prompt: 'Ordne Zeichen und Lesung zu.', pairs: T(5).map(id => { const it = ki(id); return { a: <BigJp t={it.ch} />, b: it.ro, id, say: it.ch }; }) })]);
  add('Zeichen lesen', '👁️', () => T(4).map(id => itemQ(id, 'read', kPool)));
  add('Lesung → Zeichen', '🔤', () => {
    const qs = T(2).map(id => { const it = ki(id); return charChoice(it, [it.ch, ...kanaDists(it.ch, 3, kPool)], 'Welches Zeichen?', <>Welches Zeichen ist <b>{it.ro}</b>?</>); });
    const groups = KANA_SIM.map(g => g.filter(c => Items['ka:' + c] && kPool.includes(c))).filter(g => g.length >= 2);
    const inCur = groups.filter(g => g.some(c => K.cur.some(x => x.ch === c)));
    const pool = inCur.length ? inCur : groups;
    if (pool.length) { const g = pool[rnd(pool.length)]; const it = ki('ka:' + g[rnd(g.length)]); qs.push(charChoice(it, g, 'Ähnliche Zeichen', <>Welches Zeichen ist <b>{it.ro}</b>? Pass auf, sie sehen ähnlich aus!</>)); }
    else qs.push(itemQ(T(1)[0], 'read', kPool));
    return qs;
  });
  add('Hören', '👂', () => {
    const qs = T(2).map(id => itemQ(id, 'hear', kPool));
    const it = ki(T(1)[0]);
    qs.push(typeQ({ id: it.id, mode: 'type', err: 'hear', title: 'Diktat', prompt: 'Höre zu und tippe die Lesung.', audio: it.ch, placeholder: 'Romaji',
      answers: kanaTypeAnswers(it), show: it.ro, explain: `${it.ch} = ${it.ro}`, accept: kanaAccept(it) }));
    return qs;
  });
  add('Wörter lesen', '📖', () => {
    if (K.words.length < 3) return T(3).map(id => itemQ(id, 'read', kPool));
    return wordsT(3).map(w => { const ds = shuffle(KWORDS.filter(x => x.de !== w.de)).slice(0, 3);
      return choiceQ({ err: 'read', title: 'Wort lesen', prompt: <><div className="big-jp">{w.k}</div><div className="muted center">Was bedeutet das Wort?</div></>, audio: w.k, autoplay: false,
        options: [w, ...ds].map(x => ({ h: x.de, ok: x === w })), explain: `${w.k} (${romaOf(w.k)}) = ${w.de}` }); });
  });
  add('Schreiben', '✏️', () => {
    const qs: Question[] = [itemQ(T(1)[0], 'type', kPool)];
    const it = ki(T(1)[0]);
    qs.push(typeQ({ jp: true, id: it.id, mode: 'type', err: 'kana', title: 'Zeichen schreiben', prompt: <>Wähle das Zeichen für <b>{it.ro}</b></>, audio: it.ch, autoplay: false, answers: [it.ch], show: it.ch, explain: `${it.ch} = ${it.ro}` }));
    const ws = K.words.filter(w => splitKana(w.k).length >= 3 && splitKana(w.k).length <= 5);
    if (ws.length) { const w = ws[rnd(ws.length)]; qs.push(orderQ({ title: 'Wort bauen', prompt: <>Baue das Wort aus den Zeichen: <b>{w.de}</b></>, tokens: splitKana(w.k), answer: w.k })); }
    else qs.push(itemQ(T(1)[0], 'hear', kPool));
    return qs;
  });
  add('Hören und Sprechen', '🎤', () => {
    const qs: Question[] = [];
    const okP = PAIRS.filter(p => [...(p[0] + p[2])].every(c => K.learned.has(c)));
    if (okP.length) qs.push(minimalPairQ(okP[rnd(okP.length)]));
    if (K.words.length >= 3) {
      const [w] = wordsT(1); const ds = shuffle(KWORDS.filter(x => x.de !== w.de && x.k !== w.k)).slice(0, 3);
      qs.push(choiceQ({ err: 'hear', title: 'Hörverständnis', prompt: 'Was bedeutet das Wort, das du hörst?', audio: w.k, slow: true,
        options: [w, ...ds].map(x => ({ h: x.de, ok: x === w })), explain: `${w.k} = ${w.de}` }));
      const [w2] = wordsT(1);
      qs.push(speakQ({ title: 'Wort nachsprechen', html: <BigJp t={w2.k} />, say: w2.k, de: w2.de }));
    } else {
      const it = ki(T(1)[0]);
      qs.push(itemQ(T(1)[0], 'hear', kPool), speakQ({ id: it.id, html: <BigJp t={it.ch} />, say: it.ch, de: it.ro }));
    }
    return qs;
  });
  add('Schnellrunde und Fehler', '🎯', () => missedQs(ctx, 4, () => T(3).map((id, i) => itemQ(id, (['read', 'hear', 'type'] as Mode[])[i % 3], kPool))));
  return slots;
}

/* ===== Stilles Training: 10 Übungen ganz ohne Ton und Mikrofon ===== */
export function silentPool() {
  const learnedL = LESSONS.filter(l => (S.lessons[l.id] && S.lessons[l.id].done) || isSkipped(l.id));
  const ids = new Set<string>();
  learnedL.forEach(l => lessonItems(l).forEach(id => { if (Items[id] && !(S.items[id] && S.items[id].pending)) ids.add(id); }));
  Object.keys(S.items).forEach(id => { if (Items[id] && !S.items[id].pending) ids.add(id); });
  const all = [...ids];
  const content = learnedL.filter((l): l is ContentLesson => l.type === 'content');
  return { ids: all, words: all.filter(i => i.startsWith('w:')), kana: all.filter(i => i.startsWith('ka:')), kanji: all.filter(i => i.startsWith('kj:')),
    content, sents: content.flatMap(l => l.sents) };
}
function silentMode(id: string): Mode {
  const it = Items[id]; const modes: Mode[] = it.kind === 'kana' ? ['read', 'type'] : it.kind === 'word' ? ['mc', 'mcr', 'type'] : ['read', 'mc'];
  const s = S.items[id] || { ok: {} as Record<string, number> }; let best = modes[0], bc = 1e9;
  shuffle(modes).forEach(m => { const c = (s.ok && s.ok[m === 'mcr' ? 'mc' : m]) || 0; if (c < bc) { bc = c; best = m; } });
  return best;
}
export function silentSlots(): Slots & { pool: ReturnType<typeof silentPool> } {
  const Pl = silentPool();
  const ctx: SlotCtx = { lessonIds: new Set(), missed: [] };
  const anyIds = Pl.ids;
  const TW = taker(Pl.words.length ? Pl.words : anyIds), TKa = taker(Pl.kana.length ? Pl.kana : anyIds), TKj = taker(Pl.kanji.length ? Pl.kanji : anyIds), TAny = taker(anyIds);
  const { slots, add } = mk(ctx);
  const wq = (id: string, m: Mode) => itemQ(id, Items[id].kind === 'word' ? m : silentMode(id));
  const mix = (n: number) => TAny(n).map(id => itemQ(id, silentMode(id)));
  const sents = Pl.sents.filter(s => sentTokens(s).length >= 2);
  const sentDe = (s: Sent, n = 3) => shuffle(Pl.sents.filter(x => x.de !== s.de)).slice(0, n);

  add('Aufwärmen', '🔥', () => {
    const due = shuffle(dueList().filter(id => anyIds.includes(id))).slice(0, 3);
    const rest = due.length < 3 ? weakList().filter(id => !due.includes(id)).slice(0, 3 - due.length) : [];
    const list = [...due, ...rest].length ? [...due, ...rest] : TAny(2);
    return [infoQ({ title: 'Stilles Training', content: <div className="card"><h3>🔇 Stilles Training</h3><p>Diese Einheit kommt komplett ohne Ton aus: nichts wird vorgelesen, nichts musst du sprechen. Perfekt für Bahn, Büro oder Bett.</p><p className="muted">Geübt wird nur, was du schon gelernt hast.</p></div> }),
      ...list.map(id => itemQ(id, silentMode(id)))];
  });
  add('Zuordnen', '🔗', () => {
    if (Pl.words.length >= 4) return [matchQ({ prompt: 'Ordne die Wörter ihrer Bedeutung zu.', pairs: TW(5).map(id => { const it = Items[id] as WordItem; return { a: <WordJp it={it} />, b: it.de, id }; }) })];
    return [matchQ({ prompt: 'Ordne Zeichen und Lesung zu.', pairs: TKa(5).map(id => { const it = Items[id] as KanaItem; return { a: <BigJp t={it.ch} />, b: it.ro, id }; }) })];
  });
  add('Wortschatz', '🔤', () => TW(4).map((id, i) => wq(id, i % 2 ? 'mcr' : 'mc')));
  add('Lesen und Tippen', '📖', () => [...TW(2).map(id => (Items[id].kind === 'word' ? readWordQ(id) : itemQ(id, silentMode(id)))), ...TW(1).map(id => wq(id, 'type'))]);
  add('Zeichen', '👁️', () => (Pl.kana.length ? [...TKa(2).map(id => itemQ(id, 'read')), ...TKa(1).map(id => itemQ(id, 'type'))] : mix(3)));
  add('Kanji', '漢', () => (Pl.kanji.length ? [...TKj(1).map(id => itemQ(id, 'read')), ...TKj(1).map(id => itemQ(id, 'mc'))] : mix(2)));
  add('Sätze', '🧩', () => {
    const qs: Question[] = [...partQuestions(Pl.sents, 1)];
    if (sents.length) { const [s] = taker(sents)(1); qs.push(orderQ({ prompt: <>Bilde den Satz: <b>{s.de}</b></>, tokens: sentTokens(s), answer: s.s })); }
    if (Pl.sents.length >= 4) { const [s] = taker(Pl.sents)(1); qs.push(choiceQ({ err: 'read', title: 'Satz verstehen', prompt: <><div className="big-jp"><JpS s={s.s} /></div><div className="muted center">Was bedeutet der Satz?</div></>,
      options: [s, ...sentDe(s)].map(x => ({ h: x.de, ok: x === s })), explain: <JpS s={s.s} /> })); }
    return qs.length ? qs : mix(3);
  });
  add('Übersetzen', '✍️', () => {
    const qs: Question[] = [];
    if (Pl.sents.length >= 4) { const [s] = taker(Pl.sents)(1); qs.push(choiceQ({ err: 'translate', title: 'Welcher Satz passt?', prompt: <div className="big-de">{s.de}</div>,
      options: [s, ...sentDe(s)].map(x => ({ h: <JpS s={x.s} />, ok: x === s })), explain: <JpS s={s.s} /> })); }
    if (sents.length) qs.push(translateQ(taker(sents)(1)[0]));
    return qs.length ? qs : mix(2);
  });
  add('Text oder Gespräch', '📰', () => {
    if (!Pl.content.length) return mix(3);
    const l = Pl.content[rnd(Pl.content.length)];
    return Math.random() < 0.5 ? readingQs(l, false) : [dialogQ(l.dialog)];
  });
  add('Fehler wiederholen', '🎯', () => { const ids = uniq(ctx.missed).slice(0, 4); return ids.length ? ids.map(id => itemQ(id, silentMode(id))) : mix(3); });
  return Object.assign(slots, { pool: Pl });
}

/* ===== Kanji-Werkstatt (unverändert) ===== */
interface KwIt { c: string; pic?: string; de: string; story?: string; read: string }
const kwId = (c: string) => (Items['kj:' + c] ? 'kj:' + c : undefined);
const kwJ = (c: string) => <BigJp t={c} />;
function kwOthers(list: KwIt[], ok: KwIt, key: keyof KwIt, n = 3) {
  const seen = new Set([ok[key]]); const out: KwIt[] = [];
  for (const x of shuffle(list)) { if (!seen.has(x[key]) && x.c !== ok.c) { out.push(x); seen.add(x[key]); } if (out.length >= n) break; }
  return out;
}
export function kwPicSlots(g: KwPicGroup): Slots {
  const items: KwIt[] = g.items.map(a => ({ c: a[0], pic: a[1], de: a[2], story: a[3], read: a[4] }));
  const ctx: SlotCtx = { lessonIds: new Set(), missed: [] }; const T = taker(items);
  const { slots, add } = mk(ctx);
  const k2de = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Kanji erkennen', prompt: <><div className="big-jp">{it.c}</div><div className="muted center">Was bedeutet dieses Kanji?</div></>,
    options: [it, ...kwOthers(items, it, 'de')].map(x => ({ h: x.de, ok: x === it })), explain: `${it.c} = ${it.de} (${it.read})` });
  const de2k = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Welches Kanji?', prompt: <div className="big-de">{it.de}</div>, grid: true, bigOpt: true,
    options: [it, ...kwOthers(items, it, 'c')].map(x => ({ h: kwJ(x.c), ok: x === it })), explain: `${it.c} = ${it.de}` });
  const pic2k = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Bild → Kanji', prompt: <><div className="rv-pic small">{it.pic}</div><div className="muted center">Welches Kanji ist aus diesem Bild entstanden?</div></>, grid: true, bigOpt: true,
    options: [it, ...kwOthers(items, it, 'c')].map(x => ({ h: kwJ(x.c), ok: x === it })), explain: `${it.c}: ${it.story}` });
  const story = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Welche Geschichte?', prompt: <><div className="big-jp">{it.c}</div><div className="muted center">Was hat sich der Erfinder dabei gedacht?</div></>,
    options: [it, ...kwOthers(items, it, 'story')].map(x => ({ h: x.story, ok: x === it })), explain: `${it.c} = ${it.de}` });
  const rd = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'mc', err: 'kanji', title: 'Lesungen', prompt: <><div className="big-jp">{it.c}</div><div className="muted center">Wie liest man dieses Kanji ({it.de})?</div></>,
    options: [it, ...kwOthers(items, it, 'read')].map(x => ({ h: <span className="jp">{x.read}</span>, ok: x === it })), explain: `${it.c} = ${it.read}` });
  add('Entdecken', '🔍', () => items.map(it => revealQ({ title: 'Bild entdecken', pic: it.pic, kanji: it.c,
    text: <div className="card center"><div className="giant jp">{it.c}</div><h3>{it.de}</h3><p className="muted">Lesung: <span className="jp">{it.read}</span></p><p>{it.story}</p></div> })));
  add('Bild → Kanji', '🖼️', () => T(4).map(pic2k));
  add('Kanji → Bedeutung', '🇩🇪', () => T(4).map(k2de));
  add('Zuordnen', '🔗', () => [matchQ({ prompt: 'Ordne Bild und Kanji zu.', pairs: shuffle(items).slice(0, 6).map(it => ({ a: <span className="emo">{it.pic}</span>, b: <BigJp t={it.c} />, id: kwId(it.c) })) })]);
  add('Bedeutung → Kanji', '🔤', () => T(4).map(de2k));
  add('Geschichten', '📖', () => T(3).map(story));
  add('Lesungen', '🔊', () => T(3).map(rd));
  add('Schnellrunde', '⚡', () => T(6).map((it, i) => [k2de, de2k, pic2k][i % 3](it)));
  add('Fehler wiederholen', '🎯', () => { const its = uniq(ctx.missed).slice(0, 4).map(id => items.find(x => kwId(x.c) === id)).filter(Boolean) as KwIt[]; return (its.length ? its : T(3)).map(k2de); });
  return slots;
}
export function kwFamSlots(f: KwFamily): Slots {
  const mem: KwIt[] = f.members.map(m => ({ c: m[0], de: m[1], read: m[2] }));
  const ctx: SlotCtx = { lessonIds: new Set(), missed: [] }; const T = taker(mem);
  const { slots, add } = mk(ctx);
  const allMem: KwIt[] = Object.values(KWM).map(m => ({ c: m.c, de: m.de, read: m.read }));
  const pad = (it: KwIt, key: keyof KwIt) => kwOthers([...mem, ...allMem], it, key);
  const k2de = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Kanji → Bedeutung',
    prompt: <><div className="big-jp">{it.c}</div><div className="muted center">Was bedeutet dieses Kanji? Hinweis: Baustein <b className="jp">{f.r}</b> = {f.name}</div></>,
    options: [it, ...kwOthers(mem, it, 'de').concat(pad(it, 'de')).filter((x, i, a) => a.findIndex(y => y.de === x.de) === i).slice(0, 3)].map(x => ({ h: x.de, ok: x === it })), explain: `${it.c} = ${it.de} (${it.read})` });
  const de2k = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'read', err: 'kanji', title: 'Bedeutung → Kanji',
    prompt: <><div className="big-de">{it.de}</div><div className="muted center">Baustein <b className="jp">{f.r}</b> ({f.name}) gehört dazu.</div></>, grid: true, bigOpt: true,
    options: [it, ...kwOthers(mem, it, 'c').slice(0, 3)].map(x => ({ h: kwJ(x.c), ok: x === it })), explain: `${it.c} = ${it.de}` });
  const rd = (it: KwIt) => choiceQ({ id: kwId(it.c), mode: 'mc', err: 'kanji', title: 'Lesung wählen',
    prompt: <><div className="big-jp">{it.c}</div><div className="muted center">Wie liest man es ({it.de})?</div></>,
    options: [it, ...kwOthers(mem, it, 'read').concat(pad(it, 'read')).filter((x, i, a) => a.findIndex(y => y.read === x.read) === i && x.read !== it.read).slice(0, 3)].map(x => ({ h: <span className="jp">{x.read}</span>, ok: x === it })),
    explain: `${it.c} = ${it.read} (${it.de})` });
  const odd = () => { const three = shuffle(mem).slice(0, 3); const d = f.decoys[rnd(f.decoys.length)]; const dm = KWM[d];
    return choiceQ({ err: 'kanji', title: 'Außenseiter', prompt: <>Welches Zeichen enthält den Baustein <b className="jp">{f.r}</b> ({f.name}) <b>nicht</b>?</>, grid: true, bigOpt: true,
      options: [...three.map(x => ({ h: kwJ(x.c), ok: false })), { h: kwJ(d), ok: true }], explain: `${d} (${dm ? dm.de : ''}) gehört zu einer anderen Familie.` }); };
  const comp = () => { const three = shuffle(mem).slice(0, 3); const names = shuffle(KW_FAMS.filter(x => x.id !== f.id)).slice(0, 3).map(x => x.name);
    return choiceQ({ err: 'kanji', title: 'Baustein erkennen', prompt: <><div className="rv-pic small">{f.pic}</div><div className="muted center">Dieser Baustein steckt in <span className="jp big">{three.map(x => x.c).join(' ')}</span>. Was bedeutet er?</div></>,
      options: [f.name, ...names].map((h, i) => ({ h, ok: i === 0 })), explain: <><BigJp t={f.r} /> = {f.name}</> }); };
  const multi = () => { const right = shuffle(mem).slice(0, 3); const dec = shuffle(f.decoys).slice(0, 3);
    return multiQ({ err: 'kanji', title: 'Baustein finden', prompt: <>Wähle 3 Zeichen aus, die „{f.name.split(',')[0]}“ (<span className="jp">{f.r}</span>) enthalten.</>, n: 3,
      options: [...right.map(x => ({ h: kwJ(x.c), ok: true })), ...dec.map(c => ({ h: kwJ(c), ok: false }))], explain: right.map(x => `${x.c} ${x.de}`).join(' · ') }); };
  add('Entdecken', '🔍', () => [revealQ({ title: 'Baustein entdecken', pic: <span className="emo">{f.pic}</span>, kanji: f.r,
    text: <div className="card center"><div className="giant jp">{f.r}</div><h3>{f.name}</h3>{f.alt && <p className="muted">Lange Form: <span className="jp">{f.alt}</span></p>}<p>{f.story}</p><p className="jp big">{mem.slice(0, 4).map(x => x.c).join(' ')}</p></div> })]);
  add('Baustein erkennen', '🧩', () => [comp(), comp()]);
  add('Familie kennenlernen', '👪', () => [carouselQ({ title: 'Die Familie', cards: mem.map(x => ({ say: x.read, content:
    <div className="card wcard"><div className="giant jp">{x.c}</div><div className="de">{x.de}</div><div className="roma">{x.read}</div><div className="muted">Baustein <span className="jp">{f.r}</span> = {f.name}</div><PlayBtn text={x.read} lg /></div> })) })]);
  add('Baustein finden', '🔎', () => [multi(), multi()]);
  add('Kanji → Bedeutung', '🇩🇪', () => T(4).map(k2de));
  add('Bedeutung → Kanji', '🔤', () => T(3).map(de2k));
  add('Zuordnen', '🔗', () => [matchQ({ prompt: 'Ordne Kanji und Bedeutung zu.', pairs: shuffle(mem).slice(0, 5).map(x => ({ a: <BigJp t={x.c} />, b: x.de, id: kwId(x.c) })) })]);
  add('Lesungen', '🔊', () => T(3).map(rd));
  add('Außenseiter', '🚫', () => [odd(), odd()]);
  add('Schnellrunde', '⚡', () => [...T(6).map((it, i) => [k2de, de2k, rd][i % 3](it)), multi()]);
  add('Fehler wiederholen', '🎯', () => { const its = uniq(ctx.missed).slice(0, 4).map(id => mem.find(x => kwId(x.c) === id)).filter(Boolean) as KwIt[]; return (its.length ? its : T(3)).map(k2de); });
  return slots;
}
export { nextMode, wordDists };
