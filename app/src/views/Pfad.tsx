import { LESSONS, LESSON_BY_ID, UNITS } from '../data';
import { S, Store } from '../core/store';
import { pct } from '../core/util';
import { isSkipped, nextLesson, totalPoints } from '../core/progress';
import { startLesson, startTestOut } from '../player/runs';

export default function Pfad() {
  const nl = nextLesson();
  const open = (id: string) => {
    const r = S.resume;
    if (r && r.id === id && r.n && confirm('Fortsetzen, wo du aufgehört hast?\n(OK = fortsetzen, Abbrechen = neu starten)')) startLesson(id);
    else { if (r && r.id === id) { S.resume = null; Store.save(); } startLesson(id, 0); }
  };
  return <>
    <h1>Lernpfad</h1>
    <p className="muted">⭐ {totalPoints()} von {LESSONS.length} Lektionen · jede Lektion = 10 Übungen · ⏩ = Schnelltest zum Überspringen</p>
    {UNITS.map(u => <div className="unit" key={u.id}><h3>{u.title}</h3><p className="muted small">{u.desc}</p>
      <div className="lessons">{u.lessons.map(id => {
        const l = LESSON_BY_ID[id]; const d = S.lessons[id]; const cur = nl && nl.id === id; const sk = isSkipped(id) && !(d && d.done);
        return <div className="lesson-wrap" key={id}>
          <button className={'lesson' + (d && d.done ? ' done' : '') + (cur ? ' current' : '') + (sk ? ' skipped' : '')} onClick={() => open(id)}>
            <span className="li">{l.icon}</span>
            <div><b>{l.title}</b><small>{l.type === 'kana' ? l.sub : l.words.length + ' Wörter' + (l.kanji ? ' · ' + l.kanji.length + ' Kanji' : '')}</small></div>
            <span className="st">{d && d.done ? '⭐ ' + pct(d.acc) + '%' : sk ? '⏭ übersprungen' : cur ? '▶' : ''}</span>
          </button>
          {!(d && d.done) && <button className="quick" aria-label="Schnelltest" title="Schnelltest: Lektion überspringen" onClick={() => startTestOut(id)}>⏩</button>}
        </div>;
      })}</div></div>)}
    <p className="muted center small">Weitere Einheiten folgen in den nächsten Ausbaustufen.</p>
  </>;
}
