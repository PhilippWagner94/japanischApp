import { useEffect, useState } from 'react';
import { useNavigate } from "react-router-dom";
import { ALL_GROUPS } from '../data';
import { Items } from '../core/items';
import { ERR_LABEL, weakList } from '../core/srs';
import { S, Store } from '../core/store';
import { romaOf } from '../core/text';
import { DAY, dayKey, pct } from '../core/util';
import { Voice } from '../core/voice';
import { fmtTime, stats, totalPoints, totalSec } from '../core/progress';
import { startPlacement, weakSession } from '../player/runs';
import { Say } from '../quiz/jp';
import { Action, Back, Bar, useRefresh } from '../ui/bits';
import { toast } from '../ui/toast';
import { REPO, abonnieren, cloudUebernehmen, getMeta, getStatus, getToken, lokalHochladen, meldeStatus, resetMeta, setToken, startAutoSync, syncJetzt, testeVerbindung } from '../core/cloud';

export default function Mehr() {
  const nav = useNavigate();
  return <><h1>Mehr</h1><div className="stack">
    <Action ico="🧩" title="Knackpunkte" sub="Häufige Verwechslungen erklärt und geübt: これ/この, は/が, に/で …" onClick={() => nav('/mehr/knackpunkte')} />
    <Action ico="📖" title="Wörterbuch" sub="Alle gelernten Wörter und Kanji nachschlagen" onClick={() => nav('/mehr/woerterbuch')} />
    <Action ico="📈" title="Statistik" sub="Fortschritt, Fehler, Verlauf" onClick={() => nav('/mehr/statistik')} />
    <Action ico="あ" title="Kana-Tabelle" sub="Hiragana und Katakana mit Lernstand" onClick={() => nav('/mehr/kana')} />
    <Action ico="🧳" title="Reise-Phrasen" sub="Wichtige Sätze und Notfälle zum Anhören" onClick={() => nav('/mehr/phrasen')} />
    <Action ico="⚙️" title="Einstellungen" sub="Tagesziel, Mastery, Furigana, Sprechtempo" onClick={() => nav('/mehr/einstellungen')} />
    <Action ico="💾" title="Backup" sub="Automatische Cloud-Sicherung, Export und Import" onClick={() => nav('/mehr/backup')} />
    <Action ico="📊" title="Einstufungstest" sub="Niveau neu bestimmen" onClick={startPlacement} />
  </div></>;
}

export function Statistik() {
  const days = []; for (let i = 13; i >= 0; i--) { const k = dayKey(new Date(Date.now() - i * DAY)); days.push({ k, d: S.days[k] || { reviews: 0, correct: 0, sec: 0, lessons: 0 } }); }
  const mx = Math.max(60, ...days.map(x => x.d.sec || 0));
  const e = Object.entries(S.errors).sort((a, b) => b[1] - a[1]); const sum = e.reduce((a, b) => a + b[1], 0) || 1;
  const s = stats(); const totRev = Object.values(S.days).reduce((a, d) => a + (d.reviews || 0), 0), totOk = Object.values(S.days).reduce((a, d) => a + (d.correct || 0), 0);
  const weak = weakList().slice(0, 8);
  return <>
    <Back to="/mehr" /><h1>Statistik</h1>
    <div className="grid3"><div className="stat"><b>{S.streak}</b><small>Tage am Stück</small></div><div className="stat"><b>{S.best}</b><small>Rekord</small></div><div className="stat"><b>{totalPoints()}</b><small>Punkte</small></div></div>
    <h3>Lernzeit der letzten 14 Tage</h3>
    <div className="bars">{days.map(x => <div className="b" key={x.k}><i style={{ height: Math.max(3, ((x.d.sec || 0) / mx) * 100) + '%' }} /><small>{x.k.slice(8)}</small></div>)}</div>
    <div className="card">
      <div className="kv"><span>Gesamte Lernzeit</span><b>{fmtTime(totalSec())}</b></div><div className="kv"><span>Antworten insgesamt</span><b>{totRev}</b></div>
      <div className="kv"><span>Davon richtig</span><b>{totRev ? pct(totOk / totRev) : 0} %</b></div><div className="kv"><span>Wörter gemeistert</span><b>{s.w.mast} / {s.w.total}</b></div>
      <div className="kv"><span>Kana gemeistert</span><b>{s.ka.mast} / {s.ka.total}</b></div><div className="kv"><span>Kanji gemeistert</span><b>{s.k.mast} / {s.k.total}</b></div></div>
    <h3>Fehlerarten</h3>
    <div className="card">{e.length ? e.map(([k, v]) => <div key={k}><div className="kv"><span>{ERR_LABEL[k] || k}</span><b>{v}</b></div><Bar f={v / sum} /></div>) : <p className="muted">Noch keine Fehler erfasst.</p>}</div>
    <h3>Aktuelle Schwächen</h3>
    <div className="card">{weak.length ? weak.map(id => { const it = Items[id];
      return <div className="kv" key={id}><span className="jp">{it.kind === 'kana' ? it.ch : it.kind === 'word' ? (it.kanji || it.kana) : it.c}</span><b>{it.kind === 'kana' ? it.ro : it.de}</b></div>; })
      : <p className="muted">Keine auffälligen Schwächen.</p>}
      {weak.length > 0 && <div className="stack"><button className="btn primary" onClick={() => weakSession('/mehr/statistik')}>Jetzt üben</button></div>}</div>
  </>;
}

export function KanaTabelle() {
  const [sc, setSc] = useState<'h' | 'k'>('h');
  return <>
    <Back to="/mehr" /><h1>Kana-Tabelle</h1>
    <div className="seg"><button className={sc === 'h' ? 'on' : ''} onClick={() => setSc('h')}>Hiragana</button><button className={sc === 'k' ? 'on' : ''} onClick={() => setSc('k')}>Katakana</button></div>
    {ALL_GROUPS.filter(g => g.script === sc).map(g => <div key={g.id}><h4>{g.name}</h4><div className="kgrid">{g.chars.map(c => { const s = S.items['ka:' + c.ch];
      return <Say key={c.ch} text={c.ch} className={'kcell' + (s && s.mastered ? ' mast' : s ? ' seen' : '')}><span className="jp big">{c.ch}</span><small>{c.ro}</small></Say>; })}</div></div>)}
    <p className="muted small">Grün = gemeistert, blau = in Übung. Tippe auf ein Zeichen, um es zu hören.</p>
  </>;
}

const PHRASES = [
  ['すみません', 'Entschuldigung / Hallo (um Aufmerksamkeit)'], ['ありがとうございます', 'Vielen Dank'], ['えいごを はなせますか', 'Sprechen Sie Englisch?'],
  ['わかりません', 'Ich verstehe nicht'], ['もういちど おねがいします', 'Noch einmal bitte'], ['ゆっくり おねがいします', 'Bitte langsam'],
  ['これを ください', 'Das hier bitte'], ['いくらですか', 'Wie viel kostet das?'], ['トイレは どこですか', 'Wo ist die Toilette?'],
  ['えきは どこですか', 'Wo ist der Bahnhof?'], ['この でんしゃは ＿＿に いきますか', 'Fährt dieser Zug nach ＿＿?'], ['カードは つかえますか', 'Kann ich mit Karte zahlen?'],
  ['みずを ください', 'Wasser bitte'], ['おかいけいを おねがいします', 'Die Rechnung bitte'], ['アレルギーが あります', 'Ich habe eine Allergie'],
  ['たすけて ください', 'Helfen Sie mir bitte'], ['びょういんは どこですか', 'Wo ist das Krankenhaus?'], ['ぐあいが わるいです', 'Mir geht es schlecht'],
  ['まいごに なりました', 'Ich habe mich verlaufen'], ['パスポートを なくしました', 'Ich habe meinen Pass verloren'], ['けいさつを よんで ください', 'Rufen Sie bitte die Polizei'],
];
export function Phrasen() {
  return <>
    <Back to="/mehr" /><h1>Reise-Phrasen</h1><p className="muted">Tippe auf einen Satz, um ihn zu hören. Sprich ihn ruhig nach.</p>
    <div className="list">{PHRASES.map(p => <Say key={p[0]} text={p[0]} className="row-item"><div className="rs wide"><b className="jp">{p[0]}</b><small>{romaOf(p[0].replace(/ /g, ''))}</small><small>{p[1]}</small></div><div className="rm">🔊</div></Say>)}</div>
    <div className="card"><h3>Knigge</h3><p>Kein Trinkgeld geben, ein leichtes Nicken oder eine kleine Verbeugung reicht. Im Zug leise sprechen und nicht telefonieren. Vor Tempeln und Wohnungen Schuhe ausziehen. Mit beiden Händen Visitenkarten und Geld übergeben. Stäbchen niemals senkrecht in den Reis stecken.</p></div>
  </>;
}

export function Einstellungen() {
  const refresh = useRefresh();
  const s = S.settings;
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => { s[k] = v; Store.save(); refresh(); };
  const [, setVoices] = useState(0);
  const [vstat, setVstat] = useState('');
  useEffect(() => { Voice.loadVoices(); const t = setTimeout(() => { Voice.loadVoices(); setVoices(x => x + 1); }, 800); return () => clearTimeout(t); }, []);
  const stat = () => setVstat(Voice.lastError ? `Letzter Fehler: ${Voice.lastError}` : Voice.lastOk ? 'Letzte Ausgabe war erfolgreich.' : '');
  const sysTest = () => {
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance('こんにちは'); u.lang = 'ja-JP';
      u.onerror = e => setVstat('Systemstimme: Fehler ' + e.error); u.onstart = () => setVstat('Systemstimme spricht.'); speechSynthesis.speak(u);
    } catch (e) { setVstat('Fehler: ' + (e as Error).message); }
  };
  const sel = (label: string, k: 'dailyGoal' | 'mastery' | 'minAcc', vals: number[]) =>
    <label className="set">{label}<select value={s[k]} onChange={e => set(k, +e.target.value)}>{vals.map(v => <option key={v} value={v}>{v}</option>)}</select></label>;
  const chk = (label: string, k: 'furigana' | 'romajiHelp' | 'padInput') =>
    <label className="set">{label}<input type="checkbox" checked={s[k] !== false} onChange={e => set(k, e.target.checked)} /></label>;
  return <>
    <Back to="/mehr" /><h1>Einstellungen</h1>
    <div className="card">
      {sel('Tagesziel (Minuten)', 'dailyGoal', [10, 15, 20, 30, 45, 60])}
      {sel('Mastery: richtige Antworten pro Wort', 'mastery', [3, 4, 5, 6, 8, 10])}
      {sel('Mindest-Quote für den Lektionspunkt (%)', 'minAcc', [0, 50, 60, 70, 80, 90])}
      <label className="set">Sprechtempo<select value={s.rate} onChange={e => set('rate', +e.target.value)}>
        {([[0.6, 'sehr langsam'], [0.75, 'langsam'], [0.85, 'normal'], [1, 'schnell']] as const).map(v => <option key={v[0]} value={v[0]}>{v[1]}</option>)}</select></label>
      {chk('Furigana (Lesehilfe) anzeigen', 'furigana')}
      {chk('Romaji-Hilfe bei Lese-Übungen', 'romajiHelp')}
      {chk('Kana-Auswahl statt Tastatur beim Schreiben', 'padInput')}
    </div>
    <div className="card"><h3>Ton-Diagnose</h3>
      <p className="muted">{Voice.list.length ? `${Voice.list.length} japanische Stimme(n) gefunden. Aktiv: ${Voice.voice ? Voice.voice.name : 'Systemstandard'}` : 'Keine japanische Stimme gefunden. Installiere in den Geräteeinstellungen ein japanisches Sprachpaket für Text-to-Speech.'}</p>
      <label className="set">Stimme<select value={s.voiceName || ''} onChange={e => { s.voiceName = e.target.value; Store.save(); Voice.loadVoices(); refresh(); }}>
        <option value="">Automatisch</option>{Voice.list.map(v => <option key={v.name} value={v.name}>{v.name} ({v.localService ? 'lokal' : 'online'})</option>)}</select></label>
      <div className="stack"><button className="btn" onClick={async () => { await Voice.speak('こんにちは。はじめまして。'); stat(); }}>Testsatz anhören</button>
        <button className="btn" onClick={sysTest}>Mit Systemstimme testen (ohne Auswahl)</button></div>
      <p className="muted small">{vstat}</p>
      <p className="muted small">Kein Ton? Prüfe: 1) Medienlautstärke (nicht Klingelton) hochdrehen, Stumm-Schalter aus. 2) Android: Einstellungen → Sprache → Text-to-Speech → „Wiedergabe“ testen und japanische Sprachdaten installieren. 3) App/Browser einmal komplett schließen und neu öffnen. 4) Nach der Mikrofon-Nutzung hilft manchmal ein Neustart des Browsers.</p>
    </div>
  </>;
}

function fmtZeit(t?: number) { return t ? new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'noch nie'; }

function CloudBox() {
  const [, tick] = useState(0);
  const [tok, setTok] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => abonnieren(() => tick(x => x + 1)), []);
  const verbunden = !!getToken(); const st = getStatus(); const meta = getMeta();
  const run = async (fn: () => Promise<unknown>, ok: string, reload = false) => {
    setBusy(true);
    try { await fn(); meldeStatus({ art: 'ok', text: ok, zeit: Date.now() }); toast(ok); if (reload) setTimeout(() => location.reload(), 600); }
    catch (e) { meldeStatus({ art: 'fehler', text: (e as Error).message, zeit: Date.now() }); toast((e as Error).message); }
    setBusy(false);
  };
  const verbinden = () => run(async () => { await testeVerbindung(tok); setToken(tok); setTok(''); startAutoSync(); }, 'Verbunden');
  if (!verbunden) return <div className="card"><h3>Cloud-Backup</h3>
    <p>Sichert deinen Lernstand automatisch in deinem privaten GitHub-Repo <b>{REPO.name}</b> (Ordner <code>japanisch</code>). Du musst nichts mehr exportieren, und ein zweites Gerät holt sich den Stand von dort.</p>
    <p className="muted small">Einmalig einen Token anlegen: GitHub → Settings → Developer settings → Fine-grained tokens. Nur Repository „{REPO.name}“ auswählen, Berechtigung „Contents: Read and write“. Der Token bleibt nur auf diesem Gerät.</p>
    <div className="stack"><input type="password" autoComplete="off" placeholder="Token einfügen (github_pat_…)" value={tok} onChange={e => setTok(e.target.value)}
      style={{ padding: 12, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--ink)', font: 'inherit' }} />
      <button className="btn primary" disabled={busy || !tok.trim()} onClick={verbinden}>Verbinden und testen</button></div></div>;
  return <div className="card"><h3>Cloud-Backup ☁️</h3>
    <div className="kv"><span>Status</span><b>{st.art === 'laeuft' ? 'Gleiche ab …' : st.art === 'fehler' ? '⚠️ Fehler' : '✅ verbunden'}</b></div>
    <p className="muted small">{st.text}{meta.syncAt ? ` · letzter Abgleich: ${fmtZeit(meta.syncAt)}` : ''}</p>
    <div className="stack">
      <button className="btn primary" disabled={busy} onClick={() => run(async () => { const e = await syncJetzt(); if (e && (e.art === 'geholt' || e.art === 'zusammengefuehrt')) setTimeout(() => location.reload(), 600); }, 'Abgleich fertig')}>Jetzt abgleichen</button>
      <button className="btn" disabled={busy} onClick={() => { if (confirm('Den Stand aus der Cloud laden und den Stand auf diesem Gerät ersetzen?')) run(() => cloudUebernehmen(), 'Cloud-Stand geladen', true); }}>Cloud-Stand laden (ersetzt dieses Gerät)</button>
      <button className="btn" disabled={busy} onClick={() => { if (confirm('Den Stand dieses Geräts in die Cloud schreiben und den Cloud-Stand ersetzen? (Die alte Fassung bleibt in der GitHub-Historie.)')) run(() => lokalHochladen(), 'Cloud überschrieben'); }}>Dieses Gerät in die Cloud schreiben</button>
      <button className="btn danger" onClick={() => { if (confirm('Token von diesem Gerät entfernen? Die Cloud-Daten bleiben bestehen.')) { setToken(''); resetMeta(); toast('Getrennt'); tick(x => x + 1); } }}>Verbindung trennen</button>
    </div>
    <p className="muted small">Gesichert wird automatisch kurz nach Änderungen, beim Verlassen der App und beim Start. Sind beide Geräte aktiv gewesen, werden die Stände zusammengeführt, ohne dass etwas verloren geht.</p>
  </div>;
}

export function Backup() {
  const nav = useNavigate();
  const exp = () => { const b = new Blob([Store.export()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `japanisch-backup-${dayKey()}.json`; a.click(); toast('Backup erstellt'); };
  const imp = (f?: File) => { if (!f) return; const r = new FileReader(); r.onload = () => { try { Store.import(String(r.result)); toast('Importiert'); nav('/'); } catch { toast('Datei ungültig'); } }; r.readAsText(f); };
  return <>
    <Back to="/mehr" /><h1>Backup</h1>
    <CloudBox />
    <div className="card"><h3>Datei-Backup (optional)</h3><p className="muted">Wer lieber eine Datei hat: Export und Import wie bisher. Mit dem Cloud-Backup brauchst du das nicht.</p>
      <div className="stack"><button className="btn" onClick={exp}>Daten exportieren</button>
        <label className="btn center" htmlFor="imp">Daten importieren</label><input type="file" id="imp" accept="application/json" hidden onChange={e => imp(e.target.files?.[0])} />
        <button className="btn danger" onClick={() => { if (confirm('Alles auf diesem Gerät löschen? Die Cloud-Verbindung wird dabei getrennt, damit der alte Stand nicht automatisch zurückkommt. Das Cloud-Backup selbst bleibt erhalten und kann nach erneutem Verbinden wieder geladen werden.')) { Store.reset(); setToken(''); resetMeta(); nav('/'); } }}>Alles zurücksetzen</button></div></div>
  </>;
}
