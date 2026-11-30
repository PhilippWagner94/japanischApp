import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Items } from '../core/items';
import { review, st, touchDay } from '../core/srs';
import { S, Store } from '../core/store';
import { MIN, NOW, RT, pct, rnd } from '../core/util';
import { Voice } from '../core/voice';
import type { Api, Question, ResultInfo, Slot, SlotCtx } from '../quiz/types';

export interface Rec { total: number; ok: number }
/** Ein Durchlauf (Lektion, Sitzung, Test …): Übungen nacheinander, am Ende ein Ergebnis-Bildschirm */
export interface Run {
  title: string;
  slots: Slot[];
  ctx?: SlotCtx;
  /** Fortschrittsbalken über die Übungen ausblenden (freie Sitzungen) */
  hideBar?: boolean;
  startSlot?: number;
  rec?: Rec;
  silent?: boolean;
  place?: boolean;
  /** eigene Auswertung statt SRS-Recorder (Einstufungstest) */
  onResult?: (ok: boolean, o: ResultInfo) => void;
  onSlotDone?: (nextSlot: number, rec: Rec) => void;
  onQuit: (slot: number, rec: Rec) => void;
  finish: (rec: Rec) => ReactNode;
}

/** Ergebnisse ins Wiederholungssystem übernehmen */
export function record(ok: boolean, o: ResultInfo, ctx?: SlotCtx) {
  if (o.multi) o.multi.forEach(id => { const bad = (o.bad || []).includes(id); review(id, !bad, 'mc', 'vocab'); if (bad && ctx) ctx.missed.push(id); });
  else if (o.id) {
    review(o.id, ok, o.mode || 'mc', o.err);
    if (!ok && ctx) ctx.missed.push(o.id);
    /* Verwechslung merken: das falsch gewählte Element bald wiederholen */
    if (!ok && o.wrongId && S.items[o.wrongId] === undefined && Items[o.wrongId]) { const s2 = st(o.wrongId); s2.due = Math.min(s2.due || NOW(), NOW() + 5 * MIN); }
  } else if (!ok) { const e = o.err || 'general'; S.errors[e] = (S.errors[e] || 0) + 1; }
  Store.save();
}

const PRAISE = ['Richtig!', 'Genau!', 'Sehr gut!', 'Stimmt!'];

export function Player({ run }: { run: Run }) {
  const rec = useRef<Rec>(run.rec ? { ...run.rec } : { total: 0, ok: 0 });
  const [si, setSi] = useState(-1);
  const [qs, setQs] = useState<Question[]>([]);
  const [qi, setQi] = useState(0);
  const [fb, setFb] = useState<{ ok: boolean; msg: ReactNode; p: string } | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [result, setResult] = useState<ReactNode>(null);
  const t0 = useRef(NOW()); const answered = useRef(false);
  const started = useRef(false);

  const cleanup = () => { RT.silent = false; RT.place = false; document.body.classList.remove('silent'); Voice.stopListening(); Voice.stop(); };
  const enterSlot = (from: number) => {
    let i = from;
    while (i < run.slots.length) {
      let built: Question[] = [];
      try { built = run.slots[i].build().filter(Boolean); } catch (e) { console.error(e); }
      if (built.length) { setSi(i); setQs(built); setQi(0); setFb(null); setNext(null); return; }
      i++;
    }
    cleanup(); setResult(run.finish(rec.current));
  };
  useEffect(() => {
    if (started.current) return; started.current = true;
    RT.silent = !!run.silent; RT.place = !!run.place;
    if (run.silent) { document.body.classList.add('silent'); Voice.stop(); }
    enterSlot(run.startSlot || 0);
    return undefined;
  }, []);
  useEffect(() => () => cleanup(), []);
  useEffect(() => { t0.current = NOW(); answered.current = false; window.scrollTo(0, 0); }, [si, qi]);

  const goNext = () => {
    if (qi + 1 < qs.length) { setQi(qi + 1); setFb(null); setNext(null); return; }
    run.onSlotDone?.(si + 1, rec.current);
    enterSlot(si + 1);
  };
  const api: Api = useMemo(() => ({
    result(ok, o = {}) {
      if (answered.current) return; answered.current = true;
      touchDay({ sec: Math.min(40, (NOW() - t0.current) / 1000) });
      rec.current.total++; if (ok) rec.current.ok++;
      if (run.onResult) run.onResult(ok, o); else record(ok, o, run.ctx);
      Store.save();
      setFb({ ok, msg: o.msg, p: PRAISE[rnd(PRAISE.length)] }); setNext('Weiter');
    },
    proceed(label) { setNext(label || 'Weiter'); },
    finish() { goNext(); },
  }), [si, qi, qs]);

  if (result) return <>{result}</>;
  if (si < 0 || !qs[qi]) return <div className="player" />;
  const slot = run.slots[si]; const q = qs[qi];
  const quit = () => {
    if (!confirm('Beenden? Dein Fortschritt dieser Sitzung wird gespeichert.')) return;
    cleanup(); run.onQuit(si, rec.current);
  };
  return <div className="player">
    <div className="ptop">
      <button className="x" aria-label="Beenden" onClick={quit}>✕</button>
      {!run.hideBar && <><div className="pbar"><i style={{ width: pct(si / run.slots.length) + '%' }} /></div><span className="pcount">{si + 1}/{run.slots.length}</span></>}
    </div>
    <div className="ptitle"><span>{run.hideBar ? run.title : `${slot.icon} ${slot.name}`}</span>
      <small>{q.title || ''}{qs.length > 1 ? ` · ${qi + 1}/${qs.length}` : ''}</small></div>
    <div className="qhost" key={si + '-' + qi}>{q.view(api)}</div>
    {(fb || next) && <div className="pfoot">
      {fb && <div className={'fb ' + (fb.ok ? 'ok' : 'bad')}><b>{fb.ok ? fb.p : 'Nicht ganz.'}</b> <span className="fbm">{fb.msg}</span></div>}
      {next && <button className="btn primary big next" autoFocus onClick={goNext}>{next}</button>}
    </div>}
  </div>;
}

/** Ergebnis-Bildschirm */
export function Done({ trophy, title, children, buttons }: { trophy: string; title: string; children?: ReactNode; buttons: { label: string; primary?: boolean; on: () => void }[] }) {
  return <div className="done">
    <div className="trophy">{trophy}</div><h2>{title}</h2>{children}
    <div className="stack">{buttons.map((b, i) => <button key={i} className={'btn big' + (b.primary ? ' primary' : '')} onClick={b.on}>{b.label}</button>)}</div>
  </div>;
}
