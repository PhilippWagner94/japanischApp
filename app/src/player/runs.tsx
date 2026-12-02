/* ===== Durchläufe starten: Lektion, Stilles Training, Sitzungen, Einstufung, Schnelltest, Werkstatt ===== */
import { KW_FAMS, KW_PICS, LESSON_BY_ID, UNITS } from '../data';
import { Items, type Item, type WordItem } from '../core/items';
import { MODES_BY_KIND, dueList, isDue, lessonItems, st, touchDay, weakList, type Mode } from '../core/srs';
import { S, Store } from '../core/store';
import { DAY, NOW, dayKey, pct, pick, rnd, shuffle } from '../core/util';
import { nextLesson, totalPoints } from '../core/progress';
import { buildSlots, kwFamSlots, kwPicSlots, silentSlots } from '../lesson/slots';
import { itemQ } from '../lesson/gen';
import { toast } from '../ui/toast';
import { Done, type Rec } from './Player';
import { ctl } from './ctl';
import type { Question } from '../quiz/types';
import { KNACKPUNKTE, KP_BY_ID, type KpUebung } from '../data/knackpunkte';
import { choiceQ, infoQ } from '../quiz/questions';
import { JpS } from '../quiz/jp';


const single = (title: string, qs: Question[]) => [{ name: title, icon: '', build: () => qs }];

/* ---------- Lektion ---------- */
export function startLesson(id: string, resumeSlot?: number) {
  const l = LESSON_BY_ID[id]; const slots = buildSlots(l);
  const n = slots.length;
  const resume = S.resume && S.resume.id === id && S.resume.n === n ? S.resume : null;
  const start = resumeSlot != null ? resumeSlot : resume ? Math.min(resume.slot, n - 1) : 0;
  const save = (slot: number, rec: Rec) => { S.resume = { id, slot, total: rec.total, ok: rec.ok, n }; Store.save(); };
  ctl.start({
    title: l.title, slots, ctx: slots.ctx, startSlot: start,
    rec: resume && resumeSlot == null ? { total: resume.total, ok: resume.ok } : undefined,
    onSlotDone: save,
    onQuit: (slot, rec) => { save(slot, rec); ctl.end('/pfad'); },
    finish: rec => finishLesson(id, rec),
  });
}
function finishLesson(id: string, rec: Rec) {
  const l = LESSON_BY_ID[id];
  S.resume = null;
  const acc = rec.total ? rec.ok / rec.total : 1; const passed = acc * 100 >= S.settings.minAcc;
  const prev = S.lessons[id] || {} as Partial<typeof S.lessons[string]>; const firstTime = passed && !prev.done;
  S.lessons[id] = { done: !!prev.done || passed, acc: Math.max(prev.acc || 0, acc), last: acc, tries: (prev.tries || 0) + 1, date: dayKey() };
  touchDay({ lessons: passed ? 1 : 0 }); Store.save();
  const nl = nextLesson();
  const buttons = [{ label: 'Zum Lernpfad', primary: true, on: () => ctl.end('/pfad') }];
  if (passed && nl) buttons.push({ label: `Nächste Lektion: ${nl.title}`, primary: false, on: () => startLesson(nl.id) });
  if (!passed) buttons.push({ label: 'Nochmal versuchen', primary: false, on: () => startLesson(l.id, 0) });
  return <Done trophy={passed ? (firstTime ? '🏆' : '✅') : '💪'} title={passed ? 'Lektion geschafft!' : 'Fast geschafft'} buttons={buttons}>
    <p className="big">{rec.ok} von {rec.total} richtig ({pct(acc)} %)</p>
    {passed ? <p>{firstTime && <><b>+1 Punkt</b> · </>}Gesamt: <b>{totalPoints()}</b> Punkte</p>
      : <p>Für den Punkt brauchst du mindestens {S.settings.minAcc} %. Die schwierigen Wörter kommen bald zur Wiederholung. Versuche die Lektion nochmal.</p>}
  </Done>;
}

/* ---------- Stilles Training ---------- */
export function startSilent() {
  const slots = silentSlots();
  if (slots.pool.ids.length < 4) { toast('Schließe zuerst eine Lektion ab, dann gibt es etwas zu üben.'); return; }
  ctl.start({
    title: '🔇 Stilles Training', slots, ctx: slots.ctx, silent: true,
    onQuit: () => ctl.end('/'),
    finish: rec => { const acc = rec.total ? rec.ok / rec.total : 1;
      return <Done trophy="🔇✅" title="Stilles Training geschafft" buttons={[{ label: 'Fertig', primary: true, on: () => ctl.end('/') }, { label: 'Noch eine Runde', on: startSilent }]}>
        <p className="big">{rec.ok} von {rec.total} richtig ({pct(acc)} %)</p>
        <p className="muted">Deine Ergebnisse fließen in die Wiederholung ein. Punkte gibt es nur für Lektionen.</p></Done>; },
  });
}

/* ---------- Freie Übungs-Sitzungen ---------- */
export function startSession(title: string, ids: string[], o: { max?: number; mode?: Mode; again?: () => string[]; back?: string } = {}) {
  ids = ids.filter(id => Items[id]);
  if (!ids.length) { toast('Gerade nichts zu üben.'); return; }
  const max = o.max || 12; const back = o.back || '/';
  const qs = ids.slice(0, max).map(id => itemQ(id, o.mode && MODES_BY_KIND[Items[id].kind].includes(o.mode) ? o.mode : undefined));
  ctl.start({
    title, slots: single(title, qs), hideBar: true, ctx: { lessonIds: new Set(), missed: [] },
    onQuit: () => ctl.end(back),
    finish: rec => <Done trophy="🎉" title={`${title} fertig`} buttons={[{ label: ids.length > max ? 'Weiter üben' : 'Fertig', primary: true,
      on: () => { if (o.again && ids.length > max) startSession(title, o.again(), o); else ctl.end(back); } }]}>
      <p className="big">{rec.ok} von {rec.total} richtig</p></Done>,
  });
}
export const reviewSession = (back = '/') => startSession('Wiederholung', shuffle(dueList()), { max: 12, again: () => shuffle(dueList()), back });
export const weakSession = (back = '/') => startSession('Schwächen üben', weakList().slice(0, 40), { max: 10, back });
export function deckSession(filter: (i: Item) => boolean, title: string, back: string) {
  const ids = Object.keys(Items).filter(id => filter(Items[id]));
  const rank = (id: string) => { const s = S.items[id]; return !s ? 0.5 : isDue(id) ? 0 : s.mastered ? 3 : 1; };
  const sorted = shuffle(ids).sort((a, b) => rank(a) - rank(b)).filter(id => !S.items[id] || !S.items[id].mastered || isDue(id));
  startSession(title, sorted.length ? sorted : shuffle(ids), { max: 12, back });
}

/* ---------- Einstufungstest ---------- */
export function startPlacement() {
  const all = Object.values(Items);
  const hira = pick(all.filter(i => i.kind === 'kana' && i.script === 'h' && !/c\d/.test(i.group)), 10).map(i => i.id);
  const kata = pick(all.filter(i => i.kind === 'kana' && i.script === 'k' && !/c\d|-x/.test(i.group)), 8).map(i => i.id);
  const words: string[] = [];
  Array.from({ length: 37 }, (_, i) => 'c' + (i + 1)).forEach(c => words.push(...pick(all.filter((i): i is WordItem => i.kind === 'word' && i.lesson === c && i.kana.length > 1), Number(c.slice(1)) <= 10 ? 2 : 1).map(i => i.id)));
  const kanji = pick(all.filter(i => i.kind === 'kanji'), 8).map(i => i.id);
  const ids = [...hira, ...kata, ...words, ...kanji];
  const res = { right: [] as string[], wrong: [] as string[] };
  const qs = ids.map(id => itemQ(id, Items[id].kind === 'word' ? 'mc' : 'read'));
  ctl.start({
    title: 'Einstufungstest', slots: single('Einstufungstest', qs), hideBar: true, place: true,
    onResult: (ok, o) => { if (o.id) (ok ? res.right : res.wrong).push(o.id); },
    onQuit: () => ctl.end('/'),
    finish: () => placementResult(res, hira, kata, words, kanji),
  });
}
function placementResult(rec: { right: string[]; wrong: string[] }, hira: string[], kata: string[], words: string[], kanji: string[]) {
  rec.right.forEach(id => { const s = st(id); s.ok[MODES_BY_KIND[Items[id].kind][0]] = 2; s.reps = 2; s.ivl = 4; s.step = 2; s.due = NOW() + 4 * DAY; s.seen = 1; });
  rec.wrong.forEach(id => { const s = st(id); s.due = NOW(); s.lapses = 1; s.seen = 1; s.pending = true; /* erst nach der Einführung in der Lektion abfragen */ });
  const cnt = (re: RegExp) => rec.right.filter(i => re.test(i)).length;
  S.placement = { date: dayKey(), hira: cnt(/^ka:[ぁ-ゖ]/) + '/' + hira.length, kata: cnt(/^ka:[ァ-ヶ]/) + '/' + kata.length, words: cnt(/^w:/) + '/' + words.length, kanji: cnt(/^kj:/) + '/' + kanji.length };
  S.onboarded = true;
  const okSet = new Set(rec.right);
  const hiraOk = cnt(/^ka:[ぁ-ゖ]/) / hira.length, kataOk = cnt(/^ka:[ァ-ヶ]/) / kata.length;
  const known = (id: string) => { const l = LESSON_BY_ID[id]; if (l.type === 'kana') return (l.groups[0].startsWith('h-') ? hiraOk : kataOk) >= 0.8; const t = words.filter(w => (Items[w] as WordItem).lesson === id); return t.length > 0 && t.every(w => okSet.has(w)); };
  const order = UNITS.flatMap(u => u.lessons); const first = order.find(id => !known(id)) || order[order.length - 1];
  const skipIds = order.slice(0, order.indexOf(first));
  S.placement.rec = first; S.placement.skipCandidates = skipIds; S.placement.skipped = []; Store.save();
  const p = S.placement, fl = LESSON_BY_ID[first];
  const hints: string[] = [];
  if (hiraOk < 0.8) hints.push('Hiragana sitzt noch nicht sicher: Die Kana-Lektionen helfen dir am meisten.');
  if (kataOk < 0.8) hints.push('Katakana braucht noch Übung.');
  if (p.kanji.startsWith('0/') || p.kanji.startsWith('1/')) hints.push('Kanji sind für dich noch neu, das ist völlig normal.');
  const apply = () => {
    S.placement!.skipped = skipIds.slice();
    skipIds.forEach(id => lessonItems(LESSON_BY_ID[id]).forEach(iid => { if (!S.items[iid]) { const x = st(iid); x.step = 1; x.due = NOW() + (1 + rnd(5)) * DAY; } }));
    Store.save(); ctl.end('/');
  };
  const buttons = skipIds.length
    ? [{ label: 'Empfehlung übernehmen', primary: true, on: apply }, { label: 'Trotzdem ganz vorne anfangen', on: () => ctl.end('/') }]
    : [{ label: "Los geht's", primary: true, on: () => ctl.end('/') }];
  return <Done trophy="📊" title="Einstufung abgeschlossen" buttons={buttons}>
    <div className="card"><div className="kv"><span>Hiragana</span><b>{p.hira}</b></div><div className="kv"><span>Katakana</span><b>{p.kata}</b></div><div className="kv"><span>Wörter</span><b>{p.words}</b></div><div className="kv"><span>Kanji</span><b>{p.kanji}</b></div></div>
    <div className="card"><h3>Empfehlung</h3>
      {skipIds.length ? <p>Starte bei <b>{fl.title}</b>. Die {skipIds.length} Lektion(en) davor hast du im Test überwiegend richtig beantwortet.</p> : <p>Starte ganz vorne bei <b>{fl.title}</b>.</p>}
      {hints.map((h, i) => <p key={i} className="muted">{h}</p>)}
      <p className="muted small">Der Test prüft nur wenige Elemente und ist deshalb vorsichtig gewertet. Übersprungene Lektionen bleiben jederzeit startbar, und ihre Wörter kommen in den nächsten Tagen zur Wiederholung, damit sich Lücken zeigen.</p></div>
  </Done>;
}

/* ---------- Schnelltest pro Lektion ---------- */
export function startTestOut(id: string) {
  const l = LESSON_BY_ID[id];
  if (!confirm(`Schnelltest „${l.title}“: etwa 16 gemischte Fragen. Ab 85 % gilt die Lektion als geschafft (+1 Punkt). Starten?`)) return;
  const ids = pick(lessonItems(l), 16);
  const modes: Record<string, Mode[]> = { kana: ['read', 'hear', 'type'], word: ['mc', 'mcr', 'hear', 'type'], kanji: ['read', 'mc'] };
  const qs = ids.map((iid, i) => { const list = modes[Items[iid].kind]; return itemQ(iid, list[i % list.length]); });
  ctl.start({
    title: `⏩ Schnelltest · ${l.title}`, slots: single('Schnelltest', qs), hideBar: true, ctx: { lessonIds: new Set(), missed: [] },
    onQuit: () => ctl.end('/pfad'),
    finish: rec => {
      const acc = rec.total ? rec.ok / rec.total : 0, passed = acc >= 0.85;
      const prev = S.lessons[id] || {} as Partial<typeof S.lessons[string]>, first = passed && !prev.done;
      if (passed) { S.lessons[id] = { done: true, acc: Math.max(prev.acc || 0, acc), last: acc, tries: (prev.tries || 0) + 1, date: dayKey(), quick: true }; touchDay({ lessons: 1 }); }
      Store.save();
      const buttons = [{ label: 'Zum Lernpfad', primary: true, on: () => ctl.end('/pfad') }];
      if (!passed) buttons.push({ label: 'Lektion starten', primary: false, on: () => startLesson(id, 0) });
      return <Done trophy={passed ? '⏩' : '💪'} title={passed ? 'Lektion übersprungen und geschafft' : 'Noch nicht ganz'} buttons={buttons}>
        <p className="big">{rec.ok} von {rec.total} richtig ({pct(acc)} %)</p>
        <p>{passed ? (first ? <><b>+1 Punkt</b>. Die Wörter kommen weiter in der Wiederholung vor.</> : 'Die Lektion war schon geschafft.') : 'Für den Schnelltest braucht es 85 %. Mach am besten die ganze Lektion, dann sitzt es sicher.'}</p>
      </Done>;
    },
  });
}

/* ---------- Kanji-Werkstatt ---------- */
export function startWerk(id: string) {
  const g = KW_PICS.find(x => x.id === id), f = KW_FAMS.find(x => x.id === id)!;
  const slots = g ? kwPicSlots(g) : kwFamSlots(f);
  const title = g ? g.title : `${f.r} ${f.name}`;
  ctl.start({
    title: '🔨 ' + title, slots, ctx: slots.ctx,
    onQuit: () => ctl.end('/kanji/werkstatt'),
    finish: rec => {
      const acc = rec.total ? rec.ok / rec.total : 1; const passed = acc * 100 >= S.settings.minAcc; const prev = S.kw[id] || {} as Partial<typeof S.kw[string]>;
      S.kw[id] = { done: !!prev.done || passed, acc: Math.max(prev.acc || 0, acc), tries: (prev.tries || 0) + 1 }; Store.save();
      return <Done trophy={passed ? '🔨' : '💪'} title={passed ? 'Geschafft!' : 'Fast geschafft'}
        buttons={[{ label: 'Zur Werkstatt', primary: true, on: () => ctl.end('/kanji/werkstatt') }, { label: 'Nochmal', on: () => startWerk(id) }]}>
        <p className="big">{title}: {rec.ok} von {rec.total} richtig ({pct(acc)} %)</p></Done>;
    },
  });
}

/* ---------- Knackpunkte ---------- */

const kpQ = (u: KpUebung) => choiceQ({
  title: 'Was passt?', autoplay: false, bigOpt: true,
  prompt: <>{u.s && <div><JpS s={u.s} big /></div>}<p className={u.s ? 'muted' : 'big'}>{u.de}</p></>,
  options: u.o.map((t, i) => ({ h: <span className="jp">{t}</span>, ok: i === 0 })),
  explain: u.warum,
});
/** id eines Knackpunkts oder 'mix' für eine gemischte Runde aus allen */
export function startKp(id: string) {
  const mix = id === 'mix'; const k = mix ? null : KP_BY_ID[id];
  const pool = mix ? KNACKPUNKTE.flatMap(x => pick(x.ue, 2)) : k!.ue;
  const qs = [
    ...(k ? [infoQ({ title: 'Merke', content: <><h2>{k.icon} {k.title}</h2><p>{k.merke}</p></>, btn: 'Los geht’s' })] : []),
    ...shuffle(pool).slice(0, 10).map(kpQ),
  ];
  const key = 'kp:' + id; const title = mix ? '🧩 Knackpunkte gemischt' : '🧩 ' + k!.title;
  ctl.start({
    title, slots: single(title, qs), hideBar: true, ctx: { lessonIds: new Set(), missed: [] },
    onQuit: () => ctl.end('/mehr/knackpunkte'),
    finish: rec => {
      const acc = rec.total ? rec.ok / rec.total : 1; const prev = S.kw[key] || {} as Partial<typeof S.kw[string]>;
      S.kw[key] = { done: !!prev.done || acc * 100 >= S.settings.minAcc, acc: Math.max(prev.acc || 0, acc), tries: (prev.tries || 0) + 1 }; Store.save();
      return <Done trophy={acc >= .9 ? '🧩🏆' : acc * 100 >= S.settings.minAcc ? '🧩' : '💪'} title={acc * 100 >= S.settings.minAcc ? 'Sitzt!' : 'Noch nicht ganz'}
        buttons={[{ label: 'Zu den Knackpunkten', primary: true, on: () => ctl.end(mix ? '/mehr/knackpunkte' : '/mehr/knackpunkte/' + id) }, { label: 'Nochmal üben', on: () => startKp(id) }]}>
        <p className="big">{rec.ok} von {rec.total} richtig ({pct(acc)} %)</p>
        {acc * 100 < S.settings.minAcc && !mix && <p className="muted">Lies die Erklärung noch einmal und übe dann erneut.</p>}</Done>;
    },
  });
}
