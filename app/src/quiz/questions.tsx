import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ALL_GROUPS } from '../data';
import { P, norm, romajiToKana, sim } from '../core/text';
import { S, Store } from '../core/store';
import { Voice } from '../core/voice';
import { RT, shuffle } from '../core/util';
import { Audio, Furi, PlayBtn } from './jp';
import type { Api, Question } from './types';

const useOnce = (fn: () => void) => { const did = useRef(false); useEffect(() => { if (did.current) return; did.current = true; fn(); }, []); };
const autoSay = (text: string | undefined, on = true, delay = 250) => { if (text && on) setTimeout(() => Voice.speak(text), delay); };

/* ---------- Auswahl ---------- */
export interface Opt { h: ReactNode; ok: boolean; id?: string; idk?: boolean }
export interface ChoiceO {
  title?: string; id?: string; mode?: string; err?: string; prompt?: ReactNode; audio?: string; slow?: boolean; autoplay?: boolean;
  grid?: boolean; bigOpt?: boolean; options: Opt[]; explain?: ReactNode;
}
function ChoiceView({ o, api }: { o: ChoiceO; api: Api }) {
  const [opts] = useState(() => { const s = shuffle(o.options); if (RT.place) s.push({ h: 'Weiß ich nicht', ok: false, idk: true }); return s; });
  const [sel, setSel] = useState<number | null>(null);
  useOnce(() => autoSay(o.audio, o.autoplay !== false));
  const choose = (i: number) => {
    if (sel !== null) return; setSel(i);
    const x = opts[i], right = opts.find(z => z.ok)!;
    api.result(!!x.ok, { id: o.id, mode: o.mode, err: o.err, wrongId: x.id,
      msg: x.ok ? o.explain : <>Richtig: <b>{right.h}</b>{o.explain && <><br />{o.explain}</>}</> });
  };
  return <>
    <div className="prompt">{o.prompt}</div>
    {o.audio && <Audio text={o.audio} slow={o.slow} />}
    <div className={'opts' + (o.grid ? ' grid' : '') + (o.bigOpt ? ' bigopt' : '')}>
      {opts.map((x, i) => <button key={i} className={'opt' + (x.idk ? ' idk' : '') + (sel !== null && x.ok ? ' right' : '') + (sel === i && !x.ok ? ' wrong' : '')}
        disabled={sel !== null} onClick={() => choose(i)}>{x.h}</button>)}
    </div>
  </>;
}
export const choiceQ = (o: ChoiceO): Question => ({ title: o.title, view: api => <ChoiceView o={o} api={api} /> });

/* ---------- Kana-Auswahl (Pad) ---------- */
function padRows(script: 'h' | 'k') {
  const groups = ALL_GROUPS.filter(g => g.script === script && !/-c\d$|-x$/.test(g.id));
  const col: Record<string, number> = { a: 0, i: 1, u: 2, e: 3, o: 4, n: 2 };
  const rows = groups.map(g => { const r = ['', '', '', '', '']; g.chars.forEach(c => { r[col[c.ro.slice(-1)] || 0] = c.ch; }); return r; });
  rows.push(script === 'h' ? ['ゃ', 'ゅ', 'ょ', 'っ', 'ー'] : ['ャ', 'ュ', 'ョ', 'ッ', 'ー']);
  return rows;
}
function Pad({ start, onKey, onDel }: { start: 'h' | 'k'; onKey: (c: string) => void; onDel: () => void }) {
  const [sc, setSc] = useState(start);
  return <div className="padwrap">
    <div className="seg small">
      <button className={sc === 'h' ? 'on' : ''} onClick={() => setSc('h')}>ひらがな</button>
      <button className={sc === 'k' ? 'on' : ''} onClick={() => setSc('k')}>カタカナ</button>
      <button className="del" aria-label="Löschen" onClick={onDel}>⌫</button>
    </div>
    <div className="pad">{padRows(sc).flatMap((r, ri) => r.map((c, ci) => c
      ? <button key={ri + '-' + ci} className="pk jp" onClick={() => onKey(c)}>{c}</button>
      : <span key={ri + '-' + ci} />))}</div>
  </div>;
}

/* ---------- Tippen ---------- */
export interface TypeO {
  title?: string; id?: string; mode?: string; err?: string; jp?: boolean; prompt?: ReactNode; audio?: string; slow?: boolean; autoplay?: boolean;
  answers: string[]; show?: string; explain?: ReactNode; placeholder?: string; accept?: (v: string) => boolean;
}
function TypeView({ o, api }: { o: TypeO; api: Api }) {
  const [pad, setPad] = useState(!!o.jp && S.settings.padInput !== false);
  const [val, setVal] = useState('');
  const [done, setDone] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const a0 = String(o.answers[0] || '');
  const startSc = /[゠-ヿ]/.test(a0) && !/[぀-ゟ]/.test(a0) ? 'k' : 'h';
  useOnce(() => autoSay(o.audio, o.autoplay !== false));
  useEffect(() => { if (!pad && !done) setTimeout(() => { try { inp.current?.focus(); } catch { /* */ } }, 100); }, [pad]);
  const fin = (giveUp: boolean) => {
    if (done) return; setDone(true);
    const v = val.trim();
    const ok = !giveUp && !!v && o.answers.some(a => norm(v) === norm(a) || v === a || (o.accept && o.accept(v)));
    api.result(ok, { id: o.id, mode: o.mode, err: o.err,
      msg: ok ? o.explain : <>Richtig: <b className="jp">{o.show || o.answers[0]}</b>{o.explain && <><br />{o.explain}</>}</> });
  };
  const swap = () => { S.settings.padInput = !pad; Store.save(); setPad(!pad); };
  const preview = !pad && val && /[a-z]/i.test(val) ? romajiToKana(val) : ' ';
  return <>
    <div className="prompt">{o.prompt}</div>
    {o.audio && <Audio text={o.audio} slow={o.slow} />}
    <input ref={inp} className="inp" type="text" lang="ja" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
      readOnly={pad} inputMode={pad ? 'none' : undefined} disabled={done} value={val}
      placeholder={pad ? 'Zeichen unten antippen' : (o.placeholder || 'Romaji oder Kana tippen')}
      onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); fin(false); } }} />
    <div className="preview" aria-live="polite">{preview}</div>
    {pad && !done && <Pad start={startSc} onKey={c => setVal(v => v + c)} onDel={() => setVal(v => [...v].slice(0, -1).join(''))} />}
    {!done && <div className="row"><button className="btn ghost skip" onClick={() => fin(true)}>Weiß nicht</button><button className="btn primary check" onClick={() => fin(false)}>Prüfen</button></div>}
    {o.jp && !done && <div className="center"><button className="linkbtn swap" onClick={swap}>{pad ? 'Stattdessen Tastatur benutzen' : 'Stattdessen Kana-Auswahl benutzen'}</button></div>}
  </>;
}
export const typeQ = (o: TypeO): Question => ({ title: o.title, view: api => <TypeView o={o} api={api} /> });

/* ---------- Satz/Wort ordnen ---------- */
export interface OrderO { title?: string; prompt: ReactNode; tokens: string[]; answer: string }
function OrderView({ o, api }: { o: OrderO; api: Api }) {
  const toks = o.tokens;
  const [state, setState] = useState(() => {
    let pool = shuffle(toks.map((t, i) => ({ t, i })));
    if (pool.every((p, i) => p.t === toks[i]) && toks.length > 1) pool = pool.reverse();
    return { pool, chosen: [] as { t: string; i: number }[] };
  });
  const [done, setDone] = useState(false);
  const { pool, chosen } = state;
  const check = () => {
    setDone(true);
    const ans = chosen.map(p => p.t);
    const ok = ans.length === toks.length && ans.every((t, i) => t === toks[i]);
    api.result(ok, { err: 'order', msg: ok ? '' : <>Richtig: <b className="jp"><Furi s={o.answer} /></b></> });
  };
  return <>
    <div className="prompt">{o.prompt}</div>
    <div className="answer-zone">{chosen.map((p, k) => <button key={p.i} disabled={done} className="chip placed"
      onClick={() => setState({ pool: [...pool, p], chosen: chosen.filter((_, j) => j !== k) })}><Furi s={p.t} /></button>)}</div>
    <div className="chips">{pool.map((p, k) => <button key={p.i} disabled={done} className="chip"
      onClick={() => setState({ pool: pool.filter((_, j) => j !== k), chosen: [...chosen, p] })}><Furi s={p.t} /></button>)}</div>
    {!done && <div className="row"><button className="btn primary check" disabled={!chosen.length} onClick={check}>Prüfen</button></div>}
  </>;
}
export const orderQ = (o: OrderO): Question => ({ title: o.title || 'Satz bilden', view: api => <OrderView o={o} api={api} /> });

/* ---------- Zuordnen ---------- */
export interface MatchO { title?: string; prompt?: ReactNode; pairs: { a: ReactNode; b: ReactNode; id?: string; say?: string }[] }
function MatchView({ o, api }: { o: MatchO; api: Api }) {
  const [left] = useState(() => shuffle(o.pairs.map((_, i) => i)));
  const [right] = useState(() => shuffle(o.pairs.map((_, i) => i)));
  const [selL, setSelL] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [flash, setFlash] = useState<{ l: number; r: number } | null>(null);
  const errors = useRef(0); const bad = useRef(new Set<string>());
  const tapL = (k: number) => { const i = left[k]; if (matched.has(i)) return; setSelL(k); const say = o.pairs[i].say; if (say) Voice.speak(say); };
  const tapR = (k: number) => {
    if (selL === null) return; const ri = right[k]; if (matched.has(ri)) return;
    const li = left[selL];
    if (li === ri) {
      const m = new Set(matched); m.add(li); setMatched(m); setSelL(null);
      if (m.size === o.pairs.length) api.result(errors.current <= 1, { err: 'vocab', msg: errors.current ? `${errors.current} Fehlversuch(e)` : '',
        multi: o.pairs.map(p => p.id).filter(Boolean) as string[], bad: [...bad.current] });
    } else {
      errors.current++; const id = o.pairs[li].id; if (id) bad.current.add(id);
      setFlash({ l: selL, r: k }); setTimeout(() => setFlash(null), 450);
    }
  };
  return <>
    <div className="prompt">{o.prompt || 'Ordne die Paare zu.'}</div>
    <div className="match">
      <div className="col l">{left.map((i, k) => <button key={k} className={'opt m' + (matched.has(i) ? ' right' : selL === k ? ' sel' : '') + (flash && flash.l === k ? ' wrong' : '')} onClick={() => tapL(k)}>{o.pairs[i].a}</button>)}</div>
      <div className="col r">{right.map((i, k) => <button key={k} className={'opt m' + (matched.has(i) ? ' right' : '') + (flash && flash.r === k ? ' wrong' : '')} onClick={() => tapR(k)}>{o.pairs[i].b}</button>)}</div>
    </div>
  </>;
}
export const matchQ = (o: MatchO): Question => ({ title: o.title || 'Zuordnen', view: api => <MatchView o={o} api={api} /> });

/* ---------- Nachsprechen (tolerant, mit Selbstbewertung) ---------- */
export interface SpeakO { title?: string; id?: string; html: ReactNode; say: string; alt?: string[]; de?: string; strict?: number }
function SpeakView({ o, api }: { o: SpeakO; api: Api }) {
  const canMic = Voice.canListen();
  const [heard, setHeard] = useState<ReactNode>(canMic ? '' : 'Spracherkennung ist in diesem Browser nicht verfügbar. Sprich laut und bewerte dich selbst.');
  const [self, setSelf] = useState(!canMic);
  const [live, setLive] = useState(false);
  const [again, setAgain] = useState(false);
  const [done, setDone] = useState(false);
  const fin = (ok: boolean, msg: string) => { if (done) return; setDone(true); api.result(ok, { id: o.id, mode: 'speak', err: 'speak', msg }); };
  const mic = async () => {
    setHeard('Ich höre zu …'); setLive(true);
    try {
      const alts = await Voice.listen(); setLive(false);
      const targets = [o.say, ...(o.alt || [])];
      const tn = targets.map(t => norm(P.reading(t))), ts = targets.map(t => norm(P.surface(t)));
      const short = Math.min(...tn.map(x => x.length)) <= 2;
      const hit = alts.some(a => { const n = norm(a); return tn.includes(n) || ts.includes(n) || tn.some(t => t && n.includes(t)) || ts.some(t => t && n.includes(t)); });
      const best = Math.max(...alts.flatMap(a => targets.map(t => Math.max(sim(a, P.reading(t)), sim(a, P.surface(t))))));
      const ok = hit || best >= (o.strict || (short ? 0.5 : 0.7));
      const shown = <>Erkannt: <b className="jp">{alts[0]}</b></>;
      if (ok) { setHeard(shown); fin(true, ''); }
      else { setHeard(<>{shown}<br />Das passt noch nicht ganz. Versuche es nochmal oder bewerte dich selbst.</>); setAgain(true); setSelf(true); }
    } catch (e) {
      setLive(false);
      setHeard((e as Error).message === 'not-allowed' ? 'Mikrofon nicht erlaubt. Bewerte dich selbst.' : 'Nichts erkannt. Versuche es erneut oder bewerte dich selbst.');
      setAgain(true); setSelf(true);
    }
  };
  return <>
    <div className="prompt">Sprich nach:</div>
    <div className="big-jp">{o.html}</div>
    <div className="muted center">{o.de}</div>
    <div className="center"><PlayBtn text={o.say} lg /> <PlayBtn text={o.say} slow /> <span className="muted">Zuerst anhören</span></div>
    <div className="center"><button className={'btn mic' + (live ? ' live' : '')} disabled={!canMic || done} onClick={mic}>{again ? '🎤 Nochmal' : '🎤 Sprechen'}</button></div>
    <div className="heard muted center" aria-live="polite">{heard}</div>
    {self && !done && <div className="row self">
      <button className="btn ghost bad" onClick={() => fin(false, 'Hör dir das Vorbild nochmal an und achte auf Länge der Vokale und kleines っ.')}>Weiter (nicht geschafft)</button>
      <button className="btn primary good" onClick={() => fin(true, '')}>Richtig gesagt</button>
    </div>}
  </>;
}
export const speakQ = (o: SpeakO): Question => ({ title: o.title || 'Nachsprechen', view: api => <SpeakView o={o} api={api} /> });

/* ---------- Infoseite (nicht bewertet) ---------- */
function InfoView({ content, btn, api }: { content: ReactNode; btn?: string; api: Api }) {
  useOnce(() => api.proceed(btn || 'Weiter'));
  return <>{content}</>;
}
export const infoQ = (o: { title?: string; content: ReactNode; btn?: string }): Question =>
  ({ title: o.title, view: api => <InfoView content={o.content} btn={o.btn} api={api} /> });

/* ---------- Karussell ---------- */
export interface Card { content: ReactNode; say?: string }
function CarouselView({ cards, api }: { cards: Card[]; api: Api }) {
  const [i, setI] = useState(0); const n = cards.length;
  useEffect(() => { const say = cards[i].say; if (say) { const t = setTimeout(() => Voice.speak(say), 200); return () => clearTimeout(t); } }, [i]);
  return <>
    <div className="muted center">{i + 1} / {n}</div>
    {cards[i].content}
    <div className="row">
      <button className="btn ghost prev" disabled={!i} onClick={() => setI(i - 1)}>Zurück</button>
      <button className="btn primary nxt" onClick={() => (i === n - 1 ? api.finish() : setI(i + 1))}>{i === n - 1 ? 'Weiter' : 'Nächste'}</button>
    </div>
  </>;
}
export const carouselQ = (o: { title?: string; cards: Card[] }): Question => ({ title: o.title, view: api => <CarouselView cards={o.cards} api={api} /> });

/* ---------- Rollenspiel ---------- */
export interface DialogO { title: string; turns: { a: string; hint: string; o: string[] }[] }
function DialogView({ o, api }: { o: DialogO; api: Api }) {
  const [t, setT] = useState(0);
  const [wrong, setWrong] = useState<Set<number>>(new Set());
  const [over, setOver] = useState(false);
  const errors = useRef(0);
  const opts = useRef<{ h: string; ok: boolean }[][]>([]);
  if (!opts.current[t] && t < o.turns.length) opts.current[t] = shuffle(o.turns[t].o.map((h, i) => ({ h, ok: i === 0 })));
  useEffect(() => { if (t < o.turns.length) { const x = setTimeout(() => Voice.speak(o.turns[t].a), 200); return () => clearTimeout(x); } }, [t]);
  const turn = o.turns[t];
  const log = o.turns.slice(0, t).map((tu, k) => <div key={k} style={{ display: 'contents' }}>
    <div className="bubble them"><span className="jp"><Furi s={tu.a} /></span></div>
    <div className="bubble me"><span className="jp"><Furi s={tu.o[0]} /></span></div></div>);
  const choose = (i: number) => {
    const x = opts.current[t][i];
    if (x.ok) {
      setWrong(new Set());
      if (t + 1 >= o.turns.length) { setOver(true); setT(t + 1); api.result(errors.current <= 1, { err: 'general', msg: errors.current ? `${errors.current} Fehler im Gespräch` : 'Das Gespräch lief gut.' }); }
      else setT(t + 1);
    } else { errors.current++; setWrong(new Set(wrong).add(i)); S.errors.dialog = (S.errors.dialog || 0) + 1; }
  };
  if (over) return <div className="chat">{log}</div>;
  return <>
    <div className="prompt">Rollenspiel: {o.title}</div>
    <div className="chat">{log}<div className="bubble them"><span className="jp"><Furi s={turn.a} /></span><PlayBtn text={turn.a} /></div></div>
    <div className="muted">{turn.hint}</div>
    <div className="opts">{opts.current[t].map((x, i) => <button key={t + '-' + i} className={'opt' + (wrong.has(i) ? ' wrong' : '')} disabled={wrong.has(i)} onClick={() => choose(i)}><span className="jp"><Furi s={x.h} /></span></button>)}</div>
  </>;
}
export const dialogQ = (o: DialogO): Question => ({ title: o.title || 'Gespräch', view: api => <DialogView o={o} api={api} /> });

/* ---------- Antippen und entdecken ---------- */
export interface RevealO { title?: string; pic: ReactNode; kanji: string; text: ReactNode }
function RevealView({ o, api }: { o: RevealO; api: Api }) {
  const [open, setOpen] = useState(false);
  return <div className="reveal">
    <button className={'rv-box' + (open ? ' open' : '')} aria-label="Antippen und entdecken" onClick={() => { if (!open) { setOpen(true); api.proceed('Weiter'); } }}>
      <div className="rv-pic">{o.pic}</div><div className="rv-kj jp">{o.kanji}</div>
    </button>
    <div className="rv-hint">{open ? '' : 'Antippen und entdecken!'}</div>
    <div className="rv-text">{open && o.text}</div>
  </div>;
}
export const revealQ = (o: RevealO): Question => ({ title: o.title, view: api => <RevealView o={o} api={api} /> });

/* ---------- Mehrfachauswahl (genau n) ---------- */
export interface MultiO { title?: string; id?: string; mode?: string; err?: string; prompt?: ReactNode; n: number; options: Opt[]; explain?: ReactNode }
function MultiView({ o, api }: { o: MultiO; api: Api }) {
  const [opts] = useState(() => shuffle(o.options));
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [done, setDone] = useState(false);
  const tap = (i: number) => {
    if (done) return; const s = new Set(sel);
    if (s.has(i)) s.delete(i); else if (s.size < o.n) s.add(i);
    setSel(s);
  };
  const check = () => {
    if (done || sel.size !== o.n) return; setDone(true);
    const ok = opts.every((x, j) => x.ok === sel.has(j));
    api.result(ok, { id: o.id, mode: o.mode, err: o.err,
      msg: ok ? o.explain : <>Richtig wären: {opts.filter(x => x.ok).map((x, k) => <span key={k}>{x.h} </span>)}{o.explain && <><br />{o.explain}</>}</> });
  };
  return <>
    <div className="prompt">{o.prompt}</div>
    <div className="opts grid multi bigopt">{opts.map((x, i) => <button key={i} disabled={done}
      className={'opt' + (!done && sel.has(i) ? ' sel' : '') + (done && x.ok ? ' right' : '') + (done && !x.ok && sel.has(i) ? ' wrong' : '')}
      onClick={() => tap(i)}>{x.h}</button>)}</div>
    {!done && <div className="row"><button className="btn primary check" disabled={sel.size !== o.n} onClick={check}>Prüfen</button></div>}
  </>;
}
export const multiQ = (o: MultiO): Question => ({ title: o.title, view: api => <MultiView o={o} api={api} /> });
