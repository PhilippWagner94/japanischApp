import { useState } from 'react';
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Player, type Run } from './player/Player';
import { ctl } from './player/ctl';
import { Toaster } from './ui/toast';
import Heute from './views/Heute';
import Pfad from './views/Pfad';
import Karten, { Deck } from './views/Karten';
import Kanji, { KanjiDetail, Werkstatt } from './views/Kanji';
import Woerterbuch from './views/Woerterbuch';
import Knackpunkte, { Knackpunkt } from './views/Knackpunkte';
import Mehr, { Backup, Einstellungen, KanaTabelle, Phrasen, Statistik } from './views/Mehr';

const TABS = [
  { to: '/', ico: '🏠', label: 'Heute', end: true },
  { to: '/pfad', ico: '🗺️', label: 'Pfad', end: false },
  { to: '/karten', ico: '🗂️', label: 'Karten', end: false },
  { to: '/kanji', ico: '漢', label: 'Kanji', end: false },
  { to: '/mehr', ico: '☰', label: 'Mehr', end: false },
];

function Shell() {
  const [run, setRun] = useState<{ r: Run; n: number } | null>(null);
  const nav = useNavigate();
  ctl.start = r => { setRun(prev => ({ r, n: (prev ? prev.n : 0) + 1 })); window.scrollTo(0, 0); };
  ctl.end = path => { setRun(null); if (path) nav(path); window.scrollTo(0, 0); };
  return <>
    <main id="view" aria-live="polite">
      {run ? <Player key={run.n} run={run.r} /> : <Routes>
        <Route path="/" element={<Heute />} />
        <Route path="/pfad" element={<Pfad />} />
        <Route path="/karten" element={<Karten />} />
        <Route path="/karten/:i" element={<Deck />} />
        <Route path="/kanji" element={<Kanji />} />
        <Route path="/kanji/werkstatt" element={<Werkstatt />} />
        <Route path="/kanji/z/:c" element={<KanjiDetail />} />
        <Route path="/mehr" element={<Mehr />} />
        <Route path="/mehr/knackpunkte" element={<Knackpunkte />} />
        <Route path="/mehr/knackpunkte/:id" element={<Knackpunkt />} />
        <Route path="/mehr/woerterbuch" element={<Woerterbuch />} />
        <Route path="/mehr/statistik" element={<Statistik />} />
        <Route path="/mehr/kana" element={<KanaTabelle />} />
        <Route path="/mehr/phrasen" element={<Phrasen />} />
        <Route path="/mehr/einstellungen" element={<Einstellungen />} />
        <Route path="/mehr/backup" element={<Backup />} />
        <Route path="*" element={<Heute />} />
      </Routes>}
    </main>
    {!run && <nav id="nav">{TABS.map(t => <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'on' : '')}><span>{t.ico}</span>{t.label}</NavLink>)}</nav>}
    <Toaster />
  </>;
}

export default function App() { return <HashRouter><Shell /></HashRouter>; }
