import { KEY, S, Store, type ItemState, type State } from './store';
import { NOW } from './util';

/* Cloud-Backup: eine JSON-Datei im privaten Repo Apps_privat (gleiches Muster wie die Weltreise-App). */
export const REPO = { owner: 'PhilippWagner94', name: 'Apps_privat', pfad: 'japanisch/stand.json' };
const API = 'https://api.github.com';
const K_TOKEN = 'jp-sync-token', K_META = 'jp-sync-meta';

export class CloudFehler extends Error {
  constructor(m: string, public art: 'token' | 'rechte' | 'repo' | 'netz' | 'konflikt' | 'datei' | 'sonst' = 'sonst') { super(m); }
}
export interface Meta { sha?: string; uploadAt?: number; syncAt?: number }
export interface Datei { app: 'japanisch'; v: 1; savedAt: number; state: State }
type F = typeof fetch;

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* egal */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* egal */ } },
};
export const getToken = () => ls.get(K_TOKEN) || '';
export const setToken = (t: string) => (t.trim() ? ls.set(K_TOKEN, t.trim()) : ls.del(K_TOKEN));
export const getMeta = (): Meta => { try { return JSON.parse(ls.get(K_META) || '{}'); } catch { return {}; } };
const setMeta = (m: Meta) => ls.set(K_META, JSON.stringify(m));
export const resetMeta = () => ls.del(K_META);

const kopf = (t: string): HeadersInit => ({ Authorization: `Bearer ${t.trim()}`, Accept: 'application/vnd.github+json' });
export const zuBase64 = (text: string) => { const b = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const ausBase64 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function req(f: F, url: string, init: RequestInit) {
  try { return await f(url, { ...init, cache: 'no-store' }); } catch { throw new CloudFehler('Keine Verbindung zu GitHub.', 'netz'); }
}
function fehler(r: Response, wo: string) {
  if (r.status === 401) return new CloudFehler('Der Token ist ungültig oder abgelaufen.', 'token');
  if (r.status === 403) return new CloudFehler('Der Token darf das nicht. Contents muss auf „Read and write“ stehen.', 'rechte');
  if (r.status === 404) return new CloudFehler(`Repo ${REPO.name} nicht gefunden. Ist der Token für dieses Repo freigegeben?`, 'repo');
  if (r.status === 409 || r.status === 422) return new CloudFehler('Gleichzeitige Änderung.', 'konflikt');
  return new CloudFehler(`GitHub-Fehler ${r.status} beim ${wo}.`);
}

export function parseDatei(text: string): Datei {
  let o: Datei;
  try { o = JSON.parse(text); } catch { throw new CloudFehler('Cloud-Datei ist beschädigt.', 'datei'); }
  if (!o || o.app !== 'japanisch' || !o.state || !o.state.items) throw new CloudFehler('Cloud-Datei hat ein unbekanntes Format.', 'datei');
  return o;
}

export async function lesen(token: string, f: F = fetch): Promise<{ datei: Datei; sha: string } | null> {
  const base = `${API}/repos/${REPO.owner}/${REPO.name}`;
  const r = await req(f, `${base}/contents/${REPO.pfad}`, { headers: kopf(token) });
  if (r.status === 404) {
    const repo = await req(f, base, { headers: kopf(token) });
    if (!repo.ok) throw fehler(repo, 'Lesen');
    return null;
  }
  if (!r.ok) throw fehler(r, 'Lesen');
  const j = (await r.json()) as { sha: string; content?: string; encoding?: string };
  let text: string;
  if (j.content && j.encoding === 'base64') text = ausBase64(j.content);
  else { const b = await req(f, `${base}/git/blobs/${j.sha}`, { headers: kopf(token) }); if (!b.ok) throw fehler(b, 'Lesen'); text = ausBase64(((await b.json()) as { content: string }).content); }
  return { datei: parseDatei(text), sha: j.sha };
}

export async function schreiben(token: string, s: State, sha: string | undefined, nachricht: string, f: F = fetch): Promise<string> {
  const datei: Datei = { app: 'japanisch', v: 1, savedAt: s.savedAt || NOW(), state: s };
  const r = await req(f, `${API}/repos/${REPO.owner}/${REPO.name}/contents/${REPO.pfad}`, {
    method: 'PUT', headers: { ...kopf(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: nachricht, content: zuBase64(JSON.stringify(datei)), ...(sha ? { sha } : {}) }),
  });
  if (!r.ok) throw fehler(r, 'Schreiben');
  return ((await r.json()) as { content: { sha: string } }).content.sha;
}

export async function testeVerbindung(token: string, f: F = fetch) {
  if (!token.trim()) throw new CloudFehler('Bitte den Token einfügen.', 'token');
  const r = await req(f, `${API}/repos/${REPO.owner}/${REPO.name}`, { headers: kopf(token) });
  if (!r.ok) throw fehler(r, 'Verbindungstest');
  const j = (await r.json()) as { private?: boolean; permissions?: { push?: boolean } };
  if (j.permissions && !j.permissions.push) throw new CloudFehler('Der Token darf nur lesen. Contents auf „Read and write“ stellen.', 'rechte');
  if (j.private === false) throw new CloudFehler(`Achtung: ${REPO.name} ist öffentlich! Bitte auf „Private“ stellen.`, 'repo');
  const ab = r.headers.get('github-authentication-token-expiration');
  return { ablauf: ab ? ab.slice(0, 10) : undefined };
}

/** Führt zwei Lernstände zusammen: nichts geht verloren, Fortschritt gewinnt. Einstellungen und laufende Lektion bleiben lokal. */
export function mergeStates(a: State, b: State): State {
  const items: Record<string, ItemState> = { ...b.items };
  for (const [id, x] of Object.entries(a.items)) {
    const y = items[id];
    if (!y) { items[id] = x; continue; }
    const neuer = (x.last || 0) >= (y.last || 0) ? x : y, alt = neuer === x ? y : x;
    const ok = { ...alt.ok }; for (const [k, n] of Object.entries(neuer.ok)) ok[k] = Math.max(ok[k] || 0, n);
    const ko = { ...alt.ko }; for (const [k, n] of Object.entries(neuer.ko)) ko[k] = Math.max(ko[k] || 0, n);
    items[id] = { ...neuer, ok, ko, mastered: x.mastered || y.mastered, seen: Math.max(x.seen, y.seen), pending: x.pending && y.pending ? true : undefined };
    if (items[id].pending === undefined) delete items[id].pending;
  }
  const lessons = { ...b.lessons };
  for (const [id, x] of Object.entries(a.lessons)) { const y = lessons[id]; lessons[id] = !y ? x : { ...((x.last || 0) >= (y.last || 0) ? x : y), done: x.done || y.done, tries: Math.max(x.tries, y.tries), acc: Math.max(x.acc, y.acc) }; }
  const days = { ...b.days };
  for (const [k, x] of Object.entries(a.days)) { const y = days[k]; days[k] = !y ? x : { reviews: Math.max(x.reviews, y.reviews), correct: Math.max(x.correct, y.correct), lessons: Math.max(x.lessons, y.lessons), sec: Math.max(x.sec, y.sec) }; }
  const errors = { ...b.errors }; for (const [k, n] of Object.entries(a.errors)) errors[k] = Math.max(errors[k] || 0, n);
  const kw = { ...b.kw }; for (const [k, x] of Object.entries(a.kw || {})) { const y = kw[k]; kw[k] = !y ? x : { done: x.done || y.done, acc: Math.max(x.acc, y.acc), tries: Math.max(x.tries, y.tries) }; }
  const lastDay = a.lastDay >= b.lastDay ? a.lastDay : b.lastDay;
  return {
    ...a, created: Math.min(a.created, b.created), items, lessons, days, errors, kw, lastDay,
    points: Math.max(a.points, b.points), streak: lastDay === a.lastDay ? Math.max(a.streak, lastDay === b.lastDay ? b.streak : 0) : b.streak, best: Math.max(a.best, b.best),
    onboarded: a.onboarded || b.onboarded, placement: a.placement || b.placement,
    savedAt: NOW(),
  };
}

export type Ergebnis = { art: 'aus' | 'ok' | 'hochgeladen' | 'geholt' | 'zusammengefuehrt'; text: string };
const leer = (s: State) => !Object.keys(s.items).length && !Object.keys(s.lessons).length && !s.onboarded;

function uebernehmen(neu: State, sha: string) {
  Store.set({ ...neu });
  Store.saveQuiet();
  setMeta({ sha, uploadAt: neu.savedAt || NOW(), syncAt: NOW() });
}

/**
 * Kompletter Abgleich. Fremde Änderungen (neuer sha) werden mit dem lokalen Stand zusammengeführt, nie überschrieben.
 * erlaubeHolen=false: nur hochladen bzw. zusammenführen, aber den lokalen Stand nicht durch den Cloud-Stand ersetzen (z. B. mitten in einer Lektion).
 */
export async function abgleichen(f: F = fetch): Promise<Ergebnis> {
  const token = getToken();
  if (!token) return { art: 'aus', text: 'Cloud-Backup ist nicht eingerichtet.' };
  for (let versuch = 0; ; versuch++) {
    const fern = await lesen(token, f);
    const meta = getMeta();
    const lokalGeaendert = (S.savedAt || 0) > (meta.uploadAt || 0);
    try {
      if (!fern) {
        if (leer(S)) { setMeta({ ...meta, syncAt: NOW() }); return { art: 'ok', text: 'Noch nichts zu sichern.' }; }
        if (!S.savedAt) S.savedAt = NOW();
        const sha = await schreiben(token, S, undefined, 'Japanisch: erstes Backup', f);
        setMeta({ sha, uploadAt: S.savedAt, syncAt: NOW() });
        return { art: 'hochgeladen', text: 'Erstes Backup angelegt.' };
      }
      const ferngeaendert = fern.sha !== meta.sha;
      if (!ferngeaendert) {
        if (!lokalGeaendert) { setMeta({ ...meta, syncAt: NOW() }); return { art: 'ok', text: 'Alles auf dem aktuellen Stand.' }; }
        const sha = await schreiben(token, S, fern.sha, `Japanisch: Stand ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, f);
        setMeta({ sha, uploadAt: S.savedAt, syncAt: NOW() });
        return { art: 'hochgeladen', text: 'Gesichert.' };
      }
      if (leer(S) || !lokalGeaendert) { uebernehmen(fern.datei.state, fern.sha); return { art: 'geholt', text: 'Stand aus der Cloud geladen.' }; }
      const m = mergeStates(S, fern.datei.state);
      const sha = await schreiben(token, m, fern.sha, 'Japanisch: zusammengeführt', f);
      Store.set(m); Store.saveQuiet(); setMeta({ sha, uploadAt: m.savedAt, syncAt: NOW() });
      return { art: 'zusammengefuehrt', text: 'Mit dem Cloud-Stand zusammengeführt.' };
    } catch (e) {
      if (e instanceof CloudFehler && e.art === 'konflikt' && versuch < 2) continue;
      throw e;
    }
  }
}

/** Manuell: Cloud-Stand übernimmt den lokalen Stand komplett. */
export async function cloudUebernehmen(f: F = fetch) {
  const fern = await lesen(getToken(), f);
  if (!fern) throw new CloudFehler('In der Cloud gibt es noch keinen Stand.', 'datei');
  uebernehmen(fern.datei.state, fern.sha);
}
/** Manuell: der lokale Stand ersetzt die Cloud. */
export async function lokalHochladen(f: F = fetch) {
  const token = getToken(); const fern = await lesen(token, f);
  S.savedAt = NOW();
  const sha = await schreiben(token, S, fern?.sha, 'Japanisch: Stand von diesem Gerät übernommen', f);
  Store.saveQuiet(); setMeta({ sha, uploadAt: S.savedAt, syncAt: NOW() });
}

/* ===== automatischer Abgleich ===== */
export type Status = { art: 'aus' | 'ok' | 'laeuft' | 'fehler'; text: string; zeit?: number };
let status: Status = { art: getToken() ? 'ok' : 'aus', text: getToken() ? 'Bereit' : 'Nicht eingerichtet' };
const abos = new Set<() => void>();
export const getStatus = () => status;
export const abonnieren = (fn: () => void) => { abos.add(fn); return () => { abos.delete(fn); }; };
const setStatus = (s: Status) => { status = s; abos.forEach(fn => fn()); };
let laeuft = false, timer: ReturnType<typeof setTimeout> | undefined;

export async function syncJetzt(): Promise<Ergebnis | null> {
  if (laeuft || !getToken()) return null;
  laeuft = true; setStatus({ art: 'laeuft', text: 'Gleiche ab …' });
  try { const e = await abgleichen(); setStatus({ art: 'ok', text: e.text, zeit: NOW() }); return e; }
  catch (e) { setStatus({ art: 'fehler', text: (e as Error).message, zeit: NOW() }); return null; }
  finally { laeuft = false; }
}
export const meldeStatus = setStatus;

let gestartet = false;
/** Startet den automatischen Abgleich. Mehrfaches Aufrufen (z. B. erneutes Verbinden) meldet die Auslöser nur einmal an. */
export function startAutoSync() {
  if (!getToken()) return;
  if (!gestartet) {
    gestartet = true;
    Store.onSave = () => { if (!getToken()) return; clearTimeout(timer); timer = setTimeout(() => { void syncJetzt(); }, 20000); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(timer); void syncJetzt(); } });
    window.addEventListener('online', () => { void syncJetzt(); });
  }
  void syncJetzt().then(e => { if (e && (e.art === 'geholt' || e.art === 'zusammengefuehrt')) location.reload(); });
}
export { KEY };
