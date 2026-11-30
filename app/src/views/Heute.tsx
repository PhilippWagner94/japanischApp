import { LESSON_BY_ID } from '../data';
import { ERR_LABEL, touchDay, weakList } from '../core/srs';
import { S } from '../core/store';
import { dayKey } from '../core/util';
import { fmtTime, nextLesson, stats, totalPoints, totalSec } from '../core/progress';
import { reviewSession, startLesson, startPlacement, startSilent, weakSession } from '../player/runs';
import { Action, Ring } from '../ui/bits';

export default function Heute() {
  touchDay(); const d = S.days[dayKey()]; const st = stats(); const nl = nextLesson();
  const mins = Math.round((d.sec || 0) / 60); const goal = S.settings.dailyGoal;
  const weakTypes = Object.entries(S.errors).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const resume = S.resume && S.resume.n ? LESSON_BY_ID[S.resume.id] : null;
  const h = new Date().getHours();
  return <>
    <div className="hello"><div><h1>{h < 11 ? 'おはよう' : h < 18 ? 'こんにちは' : 'こんばんは'}</h1><p className="muted">Heute {mins} von {goal} Minuten · Gesamt {fmtTime(totalSec())}</p></div>
      <div className="chips-top"><span className="pill">🔥 {S.streak}</span><span className="pill">⭐ {totalPoints()}</span></div></div>
    <Ring frac={mins / goal} label={`${mins}′`} sub="Tagesziel" />
    <div className="stack">
      {resume && <Action ico="▶️" title="Lektion fortsetzen" sub={`${resume.title} · Übung ${S.resume!.slot + 1}/${S.resume!.n}`} onClick={() => startLesson(resume.id)} />}
      <Action ico="🔁" hot={!!st.due} title="Wiederholen" sub={st.due ? st.due + ' fällig' : 'Nichts fällig, gut gemacht'} onClick={() => reviewSession('/')} />
      {nl ? <Action ico={nl.icon} title="Nächste Lektion" sub={nl.title} onClick={() => startLesson(nl.id)} />
        : <div className="card">🎉 Alle Lektionen dieser Version geschafft. Weitere folgen.</div>}
      <Action ico="🔇" title="Stilles Training" sub="10 Übungen ganz ohne Ton und Mikrofon" onClick={startSilent} />
      <Action ico="🎯" title="Schwächen üben" sub={`${weakList().length} Elemente brauchen Aufmerksamkeit`} onClick={() => weakSession('/')} />
      {!S.onboarded && <Action ico="📊" title="Einstufungstest" sub="2 Minuten, damit die App dein Niveau kennt" onClick={startPlacement} />}
    </div>
    <h3>Dein Stand</h3>
    <div className="grid3"><div className="stat"><b>{st.w.mast}</b><small>Wörter gemeistert</small></div><div className="stat"><b>{st.ka.mast}</b><small>Kana gemeistert</small></div><div className="stat"><b>{st.k.mast}</b><small>Kanji gemeistert</small></div></div>
    {weakTypes.length > 0 && <><h3>Häufigste Fehler</h3><div className="card">{weakTypes.map(([k, v]) => <div className="kv" key={k}><span>{ERR_LABEL[k] || k}</span><b>{v}</b></div>)}</div></>}
    <p className="muted center small">Eine Lektion hat 10 Übungen und dauert etwa 3–5 Minuten. Kurze Sitzungen jeden Tag bringen mehr als lange am Wochenende.</p>
  </>;
}
