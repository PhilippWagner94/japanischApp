import { useNavigate, useParams } from 'react-router-dom';
import { DECKS, Items, type Item } from '../core/items';
import { dueList, mastery } from '../core/srs';
import { S } from '../core/store';
import { romaOf } from '../core/text';
import { pct } from '../core/util';
import { deckStats } from '../core/progress';
import { deckSession, reviewSession } from '../player/runs';
import { Say, WordJp } from '../quiz/jp';
import { Back, Bar } from '../ui/bits';

const decks = () => [
  { name: 'Hiragana', icon: 'あ', f: (i: Item) => i.kind === 'kana' && i.script === 'h' },
  { name: 'Katakana', icon: 'ア', f: (i: Item) => i.kind === 'kana' && i.script === 'k' },
  ...DECKS.map(d => ({ name: d.name, icon: d.icon, f: (i: Item) => i.kind === 'word' && i.deck === d.name })),
];

export default function Karten() {
  const nav = useNavigate();
  const all = deckStats(i => i.kind === 'word');
  return <>
    <h1>Karteikarten</h1><p className="muted">{all.mast} von {all.total} Wörtern gemeistert · {all.due} fällig</p>
    <div className="stack"><button className="btn primary big" onClick={() => reviewSession('/karten')}>Fällige Karten üben ({dueList().length})</button></div>
    <div className="stack"><button className="btn" onClick={() => nav('/mehr/woerterbuch')}>📖 Wörterbuch öffnen</button></div>
    {decks().map((d, i) => { const s = deckStats(d.f); const m = s.total ? s.ids.reduce((a, id) => a + mastery(id), 0) / s.total : 0;
      return <button key={i} className="card action deck" onClick={() => nav('/karten/' + i)}><span className="ico">{d.icon}</span>
        <div><b>{d.name}</b><small>{s.seen}/{s.total} gesehen · {s.mast} gemeistert{s.due ? ' · ' + s.due + ' fällig' : ''}</small><Bar f={m} /></div></button>; })}
    <p className="muted small">Ein Wort gilt als gemeistert, wenn es {S.settings.mastery}× richtig war, in mindestens drei verschiedenen Formen (Erkennen, Hören, Tippen, Sprechen). Die Zahl stellst du unter „Mehr → Einstellungen“ ein.</p>
  </>;
}
export function Deck() {
  const { i } = useParams(); const d = decks()[Number(i)];
  if (!d) return <Back to="/karten" />;
  const ids = Object.keys(Items).filter(id => d.f(Items[id]));
  return <>
    <Back to="/karten" /><h1>{d.icon} {d.name}</h1>
    <div className="stack"><button className="btn primary big" onClick={() => deckSession(d.f, d.name, '/karten/' + i)}>Dieses Deck üben</button></div>
    <div className="list">{ids.map(id => { const it = Items[id]; const m = mastery(id); const s = S.items[id];
      if (it.kind === 'kanji') return null;
      return <Say key={id} text={it.kind === 'kana' ? it.ch : it.kana} className="row-item">
        <div className="rh">{it.kind === 'kana' ? <span className="jp big">{it.ch}</span> : <WordJp it={it} />}</div>
        <div className="rs"><b>{it.kind === 'kana' ? it.ro : it.de}</b>{it.kind === 'word' && <small>{romaOf(it.kana)}</small>}<Bar f={m} /></div>
        <div className={'rm' + (s && s.mastered ? ' ok' : '')}>{s && s.mastered ? '✔' : pct(m) + '%'}</div>
      </Say>; })}</div>
  </>;
}
