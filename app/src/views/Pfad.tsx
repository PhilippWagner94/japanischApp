import type { CSSProperties } from 'react';
import { LESSONS, LESSON_BY_ID, UNITS } from '../data';
import { S, Store } from '../core/store';
import { pct } from '../core/util';
import { isSkipped, nextLesson, totalPoints } from '../core/progress';
import { startLesson, startTestOut } from '../player/runs';
import { linienFarbe, unitName } from '../ui/linien';

export default function Pfad() {
  const nl = nextLesson();
  const open = (id: string) => {
    const r = S.resume;
    if (r && r.id === id && r.n && confirm('Fortsetzen, wo du aufgehört hast?\n(OK = fortsetzen, Abbrechen = neu starten)')) startLesson(id);
    else { if (r && r.id === id) { S.resume = null; Store.save(); } startLesson(id, 0); }
  };
  return <>
    <h1>Lernpfad</h1>
    <p className="muted">{totalPoints()} von {LESSONS.length} Stationen geschafft. Jede Station ist eine Lektion mit 10 Übungen. Mit ⏩ kannst du eine Station per Schnelltest überspringen.</p>
    {UNITS.map((u, ui) => <section className="linie" key={u.id} style={{ '--lc': linienFarbe(u.id) } as CSSProperties}>
      <header className="linie-kopf"><span className="linie-nr" aria-label={'Einheit ' + (ui + 1)}>{ui + 1}</span><div><h2>{unitName(u.title)}</h2><p className="muted small">{u.desc}</p></div></header>
      <ol className="stationen">{u.lessons.map(id => {
        const l = LESSON_BY_ID[id]; const d = S.lessons[id]; const cur = !!nl && nl.id === id; const sk = isSkipped(id) && !(d && d.done);
        return <li key={id} className={'station' + (d && d.done ? ' done' : '') + (cur ? ' current' : '') + (sk ? ' skipped' : '')}>
          <button className="st-knopf" onClick={() => open(id)}>
            <span className="punkt" aria-hidden="true" />
            <span className="st-name"><b>{l.icon} {l.title}</b><small>{l.type === 'kana' ? l.sub : l.words.length + ' Wörter' + (l.kanji && l.kanji.length ? ', ' + l.kanji.length + ' Kanji' : '')}</small></span>
            {cur ? <span className="hier">Du bist hier</span> : d && d.done ? <span className="st-wert">{pct(d.acc)} %</span> : sk ? <span className="st-wert muted">übersprungen</span> : null}
          </button>
          {!(d && d.done) && <button className="quick" aria-label={'Schnelltest für ' + l.title} title="Schnelltest: Station überspringen" onClick={() => startTestOut(id)}>⏩</button>}
        </li>;
      })}</ol>
    </section>)}
    <p className="muted center small">Weitere Linien folgen in den nächsten Ausbaustufen.</p>
  </>;
}
