import { P } from './text';
import { S } from './store';
import { NOW, RT } from './util';
import { toast } from '../ui/toast';

/* eslint-disable @typescript-eslint/no-explicit-any */
type SR = any;
const w = (typeof window !== 'undefined' ? window : {}) as any;

/** Sprachausgabe (japanische Systemstimme) und Spracherkennung */
export const Voice = {
  voice: null as SpeechSynthesisVoice | null,
  list: [] as SpeechSynthesisVoice[],
  lastError: '', lastOk: 0, _errAt: 0, _rec: null as SR,
  has() { return typeof window !== 'undefined' && 'speechSynthesis' in window; },
  loadVoices() {
    if (!this.has()) return;
    this.list = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang) || /japan|日本/i.test(v.name));
    this.voice = this.pickVoice();
  },
  pickVoice() {
    const sel = S.settings.voiceName && this.list.find(v => v.name === S.settings.voiceName);
    return sel || this.list.find(v => /Kyoko|Otoya|Google|Enhanced|Premium|Neural|Online/i.test(v.name)) || this.list[0] || null;
  },
  /** Kandidaten: gewählte Stimme, lokale Stimmen, alle anderen, zuletzt nur die Sprache */
  candidates() {
    const first = this.pickVoice();
    const c = [first, ...this.list.filter(v => v.localService), ...this.list].filter(Boolean) as SpeechSynthesisVoice[];
    const out: (SpeechSynthesisVoice | null)[] = [];
    c.forEach(v => { if (!out.includes(v)) out.push(v); });
    out.push(null); return out;
  },
  init() {
    if (!this.has()) { this.lastError = 'Dieser Browser hat keine Sprachausgabe.'; return; }
    this.loadVoices(); speechSynthesis.onvoiceschanged = () => this.loadVoices();
    /* Audio beim ersten Antippen „entsperren“ (nötig auf manchen Android/iOS-Geräten) */
    const unlock = () => {
      if (RT.silent) return;
      try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'ja-JP'; speechSynthesis.speak(u); } catch { /* ignorieren */ }
    };
    document.addEventListener('pointerdown', unlock, { once: true });
  },
  fail(msg: string) {
    this.lastError = msg;
    if (NOW() - this._errAt > 20000) { this._errAt = NOW(); toast('Kein Ton: ' + msg + ' (Mehr → Einstellungen → Ton-Diagnose)'); }
  },
  speak(text: string, rate?: number): Promise<boolean> {
    return new Promise(res => {
      if (RT.silent) return res(false);
      if (!this.has()) { this.fail('Keine Sprachausgabe im Browser'); return res(false); }
      if (!text) return res(false);
      const synth = speechSynthesis;
      this.stopListening();
      if (!this.list.length) this.loadVoices();
      const t = P.reading(text).replace(/[｜|]/g, '').replace(/～/g, '').replace(/[ＡＢ]：/g, '').trim();
      if (!t) return res(false);
      const cands = this.candidates(); let idx = 0, settled = false;
      const done = (v: boolean) => { if (!settled) { settled = true; res(v); } };
      const attempt = () => {
        const v = cands[idx++]; let started = false, over = false;
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'ja-JP'; try { if (v) u.voice = v; } catch { /* Systemstimme */ }
        u.rate = rate || S.settings.rate; u.pitch = 1; u.volume = 1;
        const next = (why?: string) => {
          if (over) return; over = true; clearTimeout(wd);
          if (idx < cands.length) { try { synth.cancel(); } catch { /* ignorieren */ } setTimeout(attempt, 120); }
          else { this.fail(why || 'Stimme antwortet nicht'); done(false); }
        };
        u.onstart = () => { started = true; this.lastOk = NOW(); this.lastError = ''; };
        u.onend = () => { if (!over) { over = true; clearTimeout(wd); done(true); } };
        u.onerror = e => {
          if (e.error === 'canceled' || e.error === 'interrupted') { if (!over) { over = true; clearTimeout(wd); done(false); } return; }
          next(e.error || 'Fehler der Stimme');
        };
        const wd = setTimeout(() => { if (!started) next('Keine Reaktion der Stimme'); }, 4000);
        try { synth.speak(u); } catch (e) { next((e as Error).message); }
      };
      try {
        if (synth.speaking || synth.pending || synth.paused) { synth.cancel(); setTimeout(() => { try { synth.resume(); } catch { /* */ } attempt(); }, 120); }
        else { try { synth.resume(); } catch { /* */ } attempt(); }
      } catch { attempt(); }
      setTimeout(() => done(true), 25000);
    });
  },
  stop() { try { if (this.has()) speechSynthesis.cancel(); } catch { /* ignorieren */ } },
  canListen() { return !!(w.SpeechRecognition || w.webkitSpeechRecognition); },
  listen(): Promise<string[]> {
    return new Promise((res, rej) => {
      const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!Rec) return rej(new Error('no-support'));
      const r = new Rec(); r.lang = 'ja-JP'; r.maxAlternatives = 5; r.interimResults = false; r.continuous = false;
      let done = false;
      r.onresult = (e: any) => { done = true; const alts: string[] = []; for (const a of e.results[0]) alts.push(a.transcript); res(alts); };
      r.onerror = (e: any) => { if (!done) { done = true; rej(new Error(e.error || 'error')); } };
      r.onend = () => { if (!done) { done = true; rej(new Error('no-speech')); } };
      try { r.start(); } catch (e) { rej(e); }
      this._rec = r;
    });
  },
  stopListening() { try { if (this._rec) this._rec.abort(); } catch { /* ignorieren */ } },
};
