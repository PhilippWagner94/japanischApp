import { useNavigate, useParams } from 'react-router-dom';
import { KNACKPUNKTE, KP_BY_ID } from '../data/knackpunkte';
import { S } from '../core/store';
import { pct } from '../core/util';
import { startKp } from '../player/runs';
import { JpS, PlayBtn } from '../quiz/jp';
import { P } from '../core/text';
import { Back } from '../ui/bits';

const stand = (id: string) => S.kw['kp:' + id];

export default function Knackpunkte() {
  const nav = useNavigate();
  return <>
    <Back to="/mehr" /><h1>Knackpunkte</h1>
    <p className="muted">Themen, die oft verwechselt werden. Jedes Thema hat eine Erklärung mit Beispielen und eine Übungsrunde.</p>
    <div className="list">{KNACKPUNKTE.map(k => {
      const s = stand(k.id);
      return <button key={k.id} className="row-item" onClick={() => nav('/mehr/knackpunkte/' + k.id)}>
        <div className="rh" style={{ fontSize: 26 }}>{k.icon}</div>
        <div className="rs"><b>{k.title}</b><small>{k.kurz}</small></div>
        <div className="rm">{s ? <span className={s.done ? 'st-wert' : 'muted small'}>{pct(s.acc)} %</span> : <span className="muted small">neu</span>}</div>
      </button>;
    })}</div>
    <div className="stack" style={{ marginTop: 16 }}><button className="btn primary" onClick={() => startKp('mix')}>Gemischte Runde aus allen Themen</button></div>
  </>;
}

export function Knackpunkt() {
  const { id = '' } = useParams(); const k = KP_BY_ID[id];
  if (!k) return <><Back to="/mehr/knackpunkte" /><p>Nicht gefunden.</p></>;
  const s = stand(k.id);
  return <>
    <Back to="/mehr/knackpunkte" />
    <h1>{k.icon} {k.title}</h1>
    <div className="card merke"><b>Merke</b><p>{k.merke}</p></div>
    {k.tabelle && <div className="kp-tab-wrap"><table className="kp-tab">
      <thead><tr>{k.tabelle[0].map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
      <tbody>{k.tabelle.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => j === 0 ? <th key={j}>{c}</th> : <td key={j} className="jp">{c}</td>)}</tr>)}</tbody>
    </table></div>}
    <h2>Erklärung</h2>
    {k.body.map((b, i) => <p key={i}>{b}</p>)}
    <h2>Beispiele</h2>
    <div className="list">{k.bsp.map(([jp, de], i) => <div key={i} className="row-item">
      <div className="rs"><JpS s={jp} /><small>{de}</small></div><div className="rm"><PlayBtn text={P.reading(jp)} /></div>
    </div>)}</div>
    <div className="stack" style={{ marginTop: 16 }}>
      <button className="btn go big" onClick={() => startKp(k.id)}>Üben ({Math.min(10, k.ue.length)} Aufgaben)</button>
      {s && <p className="muted center small">Bestes Ergebnis: {pct(s.acc)} %, {s.tries}× geübt</p>}
    </div>
  </>;
}
