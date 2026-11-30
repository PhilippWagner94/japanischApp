import { useMemo, useState } from 'react';
import { Items, type KanjiItem, type WordItem } from '../core/items';
import { LESSON_BY_ID, LESSONS } from '../data';
import { mastery } from '../core/srs';
import { S } from '../core/store';
import { P, norm, romaOf, toHira } from '../core/text';
import { Voice } from '../core/voice';
import { WordJp } from '../quiz/jp';
import { Back, Bar } from '../ui/bits';

function example(w: WordItem) {
  const l = LESSON_BY_ID[w.lesson];
  if (!l || l.type !== 'content') return null;
  const stem = w.kana.replace(/[～]/g, '').replace(/ます$|る$|い$/, '');
  if (stem.length < 2) return null;
  return l.sents.find(s => P.reading(s.s).includes(stem)) || null;
}
const lessonOrder = LESSONS.map(l => l.id);

export default function Woerterbuch() {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'w' | 'k'>('w');
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase(), th = toHira(t), tn = norm(t);
    return Object.values(Items).filter((i): i is WordItem | KanjiItem => (tab === 'w' ? i.kind === 'word' : i.kind === 'kanji'))
      .filter(i => all || (i.lesson ? !!(S.lessons[i.lesson] && S.lessons[i.lesson].done) || !!S.items[i.id] && !S.items[i.id].pending : !!S.items[i.id]))
      .filter(i => {
        if (!t) return true;
        if (i.kind === 'word') return i.kana.includes(th) || i.kanji.includes(t) || i.de.toLowerCase().includes(t) || norm(romaOf(i.kana)).includes(tn);
        return i.c === t || i.de.toLowerCase().includes(t) || i.on.includes(t) || i.kun.includes(t) || i.words.some(w => w[0].includes(t) || w[1].includes(th));
      })
      .sort((a, b) => lessonOrder.indexOf(a.lesson || 'z') - lessonOrder.indexOf(b.lesson || 'z'));
  }, [q, tab, all, S.lessons]);
  return <>
    <Back to="/mehr" /><h1>Wörterbuch</h1>
    <div className="seg"><button className={tab === 'w' ? 'on' : ''} onClick={() => setTab('w')}>Wörter</button><button className={tab === 'k' ? 'on' : ''} onClick={() => setTab('k')}>Kanji</button></div>
    <input type="search" className="search" placeholder="Suchen: Deutsch, Kana, Kanji oder Romaji" value={q} onChange={e => setQ(e.target.value)}
      style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--ink)', font: 'inherit', boxSizing: 'border-box' }} />
    <label className="set"><span>Auch noch nicht gelernte zeigen</span><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /></label>
    <p className="muted small">{rows.length} Einträge{all ? '' : ' aus gelernten Lektionen'}</p>
    <div className="list">{rows.map(it => {
      const isOpen = open === it.id;
      return <div key={it.id} className="card" style={{ padding: 10 }}>
        <div className="row-item" style={{ padding: 0, background: 'none' }} role="button" tabIndex={0} onClick={() => { setOpen(isOpen ? null : it.id); Voice.speak(it.kind === 'word' ? it.kana : it.c); }}>
          <div className="rh">{it.kind === 'word' ? <WordJp it={it} /> : <span className="jp big">{it.c}</span>}</div>
          <div className="rs"><b>{it.de}</b>{it.kind === 'word' && <small>{romaOf(it.kana)}{it.emoji ? ' ' + it.emoji : ''}</small>}{it.kind === 'kanji' && <small>On: {it.on || '–'} · Kun: {it.kun || '–'}</small>}</div>
          <div className="rm">{isOpen ? '▲' : '▼'}</div>
        </div>
        {isOpen && <div style={{ marginTop: 8 }}>
          {it.kind === 'word' && <>
            <div className="kv"><span>Kana</span><b className="jp">{it.kana}</b></div>
            {it.kanji && <div className="kv"><span>Kanji</span><b className="jp">{it.kanji}</b></div>}
            <div className="kv"><span>Lektion</span><b>{LESSON_BY_ID[it.lesson] ? (LESSON_BY_ID[it.lesson] as any).title : it.lesson}</b></div>
            <div className="kv"><span>Lernstand</span><b>{S.items[it.id] ? Math.round(mastery(it.id) * 100) + ' %' : 'neu'}</b></div><Bar f={S.items[it.id] ? mastery(it.id) : 0} />
            {(() => { const ex = example(it); return ex ? <p><span className="jp">{P.surface(ex.s)}</span><br /><small className="muted">{ex.de}</small></p> : null; })()}
          </>}
          {it.kind === 'kanji' && <>
            {it.hint && <p className="muted">{it.hint}</p>}
            {it.words.map((w, i) => <div className="kv" key={i}><span className="jp">{w[0]} ({w[1]})</span><b>{w[2]}</b></div>)}
          </>}
        </div>}
      </div>;
    })}</div>
  </>;
}
