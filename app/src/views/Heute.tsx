import { useNavigate } from 'react-router-dom';
import { LESSON_BY_ID } from '../data';
import { ERR_LABEL, touchDay, weakList } from '../core/srs';
import { S } from '../core/store';
import { dayKey } from '../core/util';
import { fmtTime, nextLesson, stats, totalPoints, totalSec } from '../core/progress';
import { reviewSession, startLesson, startPlacement, startSilent, weakSession } from '../player/runs';
import type { CSSProperties } from 'react';
import { Action, Bar } from '../ui/bits';
import { ORDER, linienFarbe, unitName, unitNr, unitOf } from '../ui/linien';

export default function Heute() {
  const nav = useNavigate();
  touchDay(); const d = S.days[dayKey()]; const st = stats(); const nl = nextLesson();
  const mins = Math.round((d.sec || 0) / 60); const goal = S.settings.dailyGoal;
  const weakTypes = Object.entries(S.errors).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const resume = S.resume && S.resume.n ? LESSON_BY_ID[S.resume.id] : null;
  const h = new Date().getHours();
  return <>
    <div className="hello"><div><h1 className="jp">{h < 11 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは'}</h1><p className="muted">Heute {mins} von {goal} Minuten, insgesamt {fmtTime(totalSec())}</p><Bar f={Math.min(1, mins / goal)} /></div>
      <div className="chips-top"><span className="pill" title="Tage am Stück">🔥 {S.streak}</span><span className="pill" title="Geschaffte Lektionen">⭐ {totalPoints()}</span></div></div>
    {nl && <Schild id={nl.id} />}
    <div className="stack">
      {resume && <Action ico="▶️" title="Lektion fortsetzen" sub={`${resume.title} · Übung ${S.resume!.slot + 1}/${S.resume!.n}`} onClick={() => startLesson(resume.id)} />}
      <Action ico="🔁" hot={!!st.due} title="Wiederholen" sub={st.due ? st.due + ' fällig' : 'Nichts fällig, gut gemacht'} onClick={() => reviewSession('/')} />
      {!nl && <div className="card">🎉 Alle Lektionen dieser Version geschafft. Weitere folgen.</div>}
      <Action ico="🔇" title="Stilles Training" sub="10 Übungen ganz ohne Ton und Mikrofon" onClick={startSilent} />
      <Action ico="🧩" title="Knackpunkte" sub="これ/この, は/が, に/で und mehr: erklärt und geübt" onClick={() => nav('/mehr/knackpunkte')} />
      <Action ico="🎯" title="Schwächen üben" sub={`${weakList().length} Elemente brauchen Aufmerksamkeit`} onClick={() => weakSession('/')} />
      {!S.onboarded && <Action ico="📊" title="Einstufungstest" sub="2 Minuten, damit die App dein Niveau kennt" onClick={startPlacement} />}
    </div>
    <h3>Dein Stand</h3>
    <div className="grid3"><div className="stat"><b>{st.w.mast}</b><small>Wörter gemeistert</small></div><div className="stat"><b>{st.ka.mast}</b><small>Kana gemeistert</small></div><div className="stat"><b>{st.k.mast}</b><small>Kanji gemeistert</small></div></div>
    {weakTypes.length > 0 && <><h3>Häufigste Fehler</h3><div className="card">{weakTypes.map(([k, v]) => <div className="kv" key={k}><span>{ERR_LABEL[k] || k}</span><b>{v}</b></div>)}</div></>}
    <p className="muted center small">Eine Lektion hat 10 Übungen und dauert etwa 3–5 Minuten. Kurze Sitzungen jeden Tag bringen mehr als lange am Wochenende.</p>
  </>;
}

/** Stationsschild (駅名標): aktuelle Lektion groß, davor und danach die Nachbarstationen im Linienband */
function Schild({ id }: { id: string }) {
  const l = LESSON_BY_ID[id]; const u = unitOf(id); const o = ORDER(); const i = o.indexOf(id);
  const prev = i > 0 ? LESSON_BY_ID[o[i - 1]] : null, next = i < o.length - 1 ? LESSON_BY_ID[o[i + 1]] : null;
  return <div className="ekimei" style={{ '--lc': u ? linienFarbe(u.id) : 'var(--pri)' } as CSSProperties}>
    <div className="ek-linie">{u && <><span className="linie-nr klein">{unitNr(u.id)}</span>{unitName(u.title)}</>}</div>
    <div className="ek-name">{l.icon} {l.title}</div>
    <div className="ek-sub">{l.type === 'kana' ? l.sub : `${l.words.length} neue Wörter, 10 Übungen`}</div>
    <div className="ek-band"><span>{prev ? '‹ ' + prev.title : ''}</span><span>{next ? next.title + ' ›' : ''}</span></div>
    <button className="btn go big" onClick={() => startLesson(id)}>Lektion starten</button>
  </div>;
}
