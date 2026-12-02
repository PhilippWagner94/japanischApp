import { beforeEach, describe, expect, it } from 'vitest';
import { abgleichen, ausBase64, getMeta, lokalHochladen, mergeStates, setToken, zuBase64 } from './cloud';
import { S, Store, defaults, type State } from './store';

const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => (k in mem ? mem[k] : null), setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };

/** kleine Nachbildung der GitHub-Contents-API */
function fakeGithub() {
  let file: { content: string; sha: string } | null = null; let n = 0; let konflikt = 0;
  const res = (status: number, body: unknown = {}) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => body }) as unknown as Response;
  const f = (async (url: string, init?: RequestInit) => {
    if (url.endsWith('/contents/japanisch/stand.json')) {
      if (!init || !init.method) return file ? res(200, { sha: file.sha, content: file.content, encoding: 'base64' }) : res(404);
      const b = JSON.parse(String(init.body));
      if (konflikt > 0) { konflikt--; return res(409); }
      if (file && b.sha !== file.sha) return res(409);
      file = { content: b.content, sha: 'sha' + ++n }; return res(200, { content: { sha: file.sha } });
    }
    return res(200, { private: true, permissions: { push: true } });
  }) as unknown as typeof fetch;
  return { f, get: () => (file ? JSON.parse(ausBase64(file.content)).state as State : null), setzeKonflikte: (k: number) => { konflikt = k; }, fremdSchreiben: (s: State) => { file = { content: zuBase64(JSON.stringify({ app: 'japanisch', v: 1, savedAt: s.savedAt, state: s })), sha: 'sha' + ++n }; } };
}
const item = (last: number, ok = 1) => ({ ease: 2.5, ivl: 1, step: 1, due: 0, reps: ok, lapses: 0, ok: { mc: ok }, ko: {}, mastered: false, seen: 1, last });

beforeEach(() => { Object.keys(mem).forEach(k => delete mem[k]); Store.set(defaults()); setToken('t'); });

describe('mergeStates', () => {
  it('behält Fortschritt beider Geräte', () => {
    const a = { ...defaults(), items: { 'w:a': item(10, 2), 'w:b': item(5) }, points: 10, streak: 3, lastDay: '2026-12-02' };
    const b = { ...defaults(), items: { 'w:a': item(20, 1), 'w:c': item(1) }, points: 30, streak: 1, lastDay: '2026-12-01' };
    const m = mergeStates(a, b);
    expect(Object.keys(m.items).sort()).toEqual(['w:a', 'w:b', 'w:c']);
    expect(m.items['w:a'].last).toBe(20); expect(m.items['w:a'].ok.mc).toBe(2);
    expect(m.points).toBe(30); expect(m.streak).toBe(3);
  });
});
describe('abgleichen', () => {
  it('legt beim ersten Mal ein Backup an und lädt nur bei Änderungen hoch', async () => {
    const g = fakeGithub(); Store.set({ ...defaults(), items: { 'w:a': item(1) }, onboarded: true }); Store.save();
    expect((await abgleichen(g.f)).art).toBe('hochgeladen'); expect(g.get()!.items['w:a']).toBeTruthy();
    expect((await abgleichen(g.f)).art).toBe('ok');
    S.points = 5; Store.save(); expect((await abgleichen(g.f)).art).toBe('hochgeladen'); expect(g.get()!.points).toBe(5);
  });
  it('neues Gerät holt den Cloud-Stand', async () => {
    const g = fakeGithub(); g.fremdSchreiben({ ...defaults(), items: { 'w:z': item(1) }, onboarded: true, savedAt: 100 });
    expect((await abgleichen(g.f)).art).toBe('geholt'); expect(S.items['w:z']).toBeTruthy(); expect(getMeta().sha).toBeTruthy();
  });
  it('führt bei Änderungen auf beiden Seiten zusammen', async () => {
    const g = fakeGithub(); Store.set({ ...defaults(), items: { 'w:a': item(1) }, onboarded: true }); Store.save(); await abgleichen(g.f);
    g.fremdSchreiben({ ...defaults(), items: { 'w:a': item(1), 'w:x': item(2) }, onboarded: true, savedAt: Date.now() });
    S.items['w:y'] = item(3); Store.save();
    expect((await abgleichen(g.f)).art).toBe('zusammengefuehrt');
    expect(Object.keys(g.get()!.items).sort()).toEqual(['w:a', 'w:x', 'w:y']); expect(Object.keys(S.items).sort()).toEqual(['w:a', 'w:x', 'w:y']);
  });
  it('wiederholt bei Konflikt und überschreibt Fremdes nie ungeprüft', async () => {
    const g = fakeGithub(); Store.set({ ...defaults(), items: { 'w:a': item(1) }, onboarded: true }); Store.save();
    g.setzeKonflikte(1); expect((await abgleichen(g.f)).art).toBe('hochgeladen');
  });
  it('Zurücksetzen löscht die Cloud nicht', async () => {
    const g = fakeGithub(); Store.set({ ...defaults(), items: { 'w:a': item(1) }, onboarded: true }); Store.save(); await abgleichen(g.f);
    Store.reset(); await abgleichen(g.f); expect(g.get()!.items['w:a']).toBeTruthy();
  });
  it('lokalHochladen ersetzt die Cloud', async () => {
    const g = fakeGithub(); g.fremdSchreiben({ ...defaults(), items: { 'w:q': item(1) }, onboarded: true, savedAt: 1 });
    Store.set({ ...defaults(), items: { 'w:a': item(1) }, onboarded: true }); await lokalHochladen(g.f); expect(Object.keys(g.get()!.items)).toEqual(['w:a']);
  });
});
