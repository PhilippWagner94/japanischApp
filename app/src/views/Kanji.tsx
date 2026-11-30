import { useNavigate, useParams } from 'react-router-dom';
import { KW_FAMS, KW_PICS } from '../data';
import { Items, type KanjiItem } from '../core/items';
import { mastery } from '../core/srs';
import { S } from '../core/store';
import { pct } from '../core/util';
import { deckStats, kwDone } from '../core/progress';
import { deckSession, startSession, startWerk } from '../player/runs';
import { Say } from '../quiz/jp';
import { Action, Back, Bar } from '../ui/bits';

export default function Kanji() {
  const nav = useNavigate();
  const ks = Object.values(Items).filter((i): i is KanjiItem => i.kind === 'kanji'); const ds = deckStats(i => i.kind === 'kanji');
  return <>
    <h1>Kanji</h1><p className="muted">{ds.mast} von {ds.total} gemeistert · Fokus: Lesen und Verstehen. Tippe ein Zeichen für Bedeutung, Lesungen und Wörter.</p>
    <div className="stack"><button className="btn primary big" onClick={() => deckSession(i => i.kind === 'kanji', 'Kanji', '/kanji')}>Kanji üben</button>
      <Action ico="🔨" title="Kanji-Werkstatt" sub={`Bilder und Bausteine: so entstehen Kanji (${kwDone()} von ${KW_PICS.length + KW_FAMS.length} geschafft)`} onClick={() => nav('/kanji/werkstatt')} /></div>
    <div className="kgrid big">{ks.map(k => <button key={k.id} className={'kcell' + (S.items[k.id] && S.items[k.id].mastered ? ' mast' : S.items[k.id] ? ' seen' : '')} onClick={() => nav('/kanji/z/' + encodeURIComponent(k.c))}>
      <span className="jp big">{k.c}</span><small>{k.de}</small></button>)}</div>
    <div className="card"><h3>So funktionieren Kanji</h3><p>Ein Kanji hat meist zwei Lesungen: <b>On</b> (chinesischer Ursprung, meist in Wörtern aus mehreren Zeichen: 電車 = でんしゃ) und <b>Kun</b> (japanisch, oft allein mit Hiragana-Endung: 食べる = たべる).</p>
      <p>Zusammengesetzte Wörter ergeben sich aus den Teilen: 電 (Strom) + 車 (Wagen) = 電車 (Zug). 東 (Osten) + 京 (Hauptstadt) = 東京 (Tokio).</p></div>
  </>;
}
export function KanjiDetail() {
  const { c } = useParams(); const k = Items['kj:' + c] as KanjiItem | undefined;
  if (!k) return <Back to="/kanji" />;
  return <>
    <Back to="/kanji" />
    <div className="card center"><div className="giant jp">{k.c}</div><h2>{k.de}</h2><p><b>On:</b> {k.on}{k.kun && <> &nbsp; <b>Kun:</b> {k.kun}</>}</p>{k.hint && <p className="muted">💡 {k.hint}</p>}<Bar f={mastery(k.id)} /></div>
    <h3>Wörter mit diesem Kanji</h3>
    <div className="list">{k.words.map((w, i) => <Say key={i} text={w[1]} className="row-item"><div className="rh"><span className="jp">{w[0]}</span></div><div className="rs"><b>{w[1]}</b><small>{w[2]}</small></div><div className="rm">🔊</div></Say>)}</div>
    <div className="stack"><button className="btn primary big" onClick={() => startSession('Kanji ' + k.c, [k.id, k.id, k.id], { max: 3, back: '/kanji/z/' + encodeURIComponent(k.c) })}>Dieses Kanji üben</button></div>
  </>;
}
export function Werkstatt() {
  const row = (id: string, icon: string, title: string, sub: string) => { const r = S.kw[id];
    return <Action key={id} ico={icon} title={title} sub={sub + (r && r.done ? ` · ✅ ${pct(r.acc)} %` : '')} onClick={() => startWerk(id)} />; };
  return <>
    <Back to="/kanji" /><h1>🔨 Kanji-Werkstatt</h1>
    <p className="muted">Kanji sind keine Zufallszeichen: Viele sind kleine Bilder, und die meisten bestehen aus Bausteinen. Der Hauptbaustein (Radikal) verrät die Kategorie, der Rest unterscheidet die Bedeutung. Ganz ohne Ton, rein visuell.</p>
    <h3>Bildkanji</h3><div className="stack">{KW_PICS.map(g => row(g.id, g.icon, g.title, g.items.map(i => i[0]).join(' ')))}</div>
    <h3>Bausteine und ihre Familien</h3><div className="stack">{KW_FAMS.map(f => row(f.id, f.pic, `${f.r} ${f.name}`, f.members.slice(0, 5).map(m => m[0]).join(' ')))}</div>
  </>;
}
