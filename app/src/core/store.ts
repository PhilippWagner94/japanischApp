import { NOW } from './util';

/** Lernstand. Format und Speicherschlüssel sind identisch mit Version 1.x, damit vorhandene Daten erhalten bleiben. */
export interface ItemState {
  ease: number; ivl: number; step: number; due: number; reps: number; lapses: number;
  ok: Record<string, number>; ko: Record<string, number>; mastered: boolean; seen: number; last: number; pending?: boolean;
}
export interface Settings {
  mastery: number; minAcc: number; furigana: boolean; rate: number; dailyGoal: number;
  romajiHelp: boolean; padInput: boolean; voiceName?: string;
}
export interface DayStat { reviews: number; correct: number; lessons: number; sec: number }
export interface LessonState { done: boolean; acc: number; last: number; tries: number; date: string; quick?: boolean }
export interface Placement { date: string; hira: string; kata: string; words: string; kanji: string; rec?: string; skipCandidates?: string[]; skipped?: string[] }
export interface State {
  v: 1; created: number; settings: Settings;
  items: Record<string, ItemState>; lessons: Record<string, LessonState>;
  points: number; streak: number; best: number; lastDay: string; days: Record<string, DayStat>;
  errors: Record<string, number>; onboarded: boolean; placement: Placement | null;
  kw: Record<string, { done: boolean; acc: number; tries: number }>;
  /** n = Zahl der Übungen der Lektion beim Speichern (ab 2.0), damit alte Stände nicht falsch fortgesetzt werden */
  /** Zeitpunkt der letzten Änderung (für den Cloud-Abgleich) */
  savedAt?: number;
  resume?: { id: string; slot: number; total: number; ok: number; n?: number } | null;
}

export const KEY = 'jp-lern-app-v1';
export const defaults = (): State => ({
  v: 1, created: NOW(),
  settings: { mastery: 5, minAcc: 70, furigana: true, rate: 0.85, dailyGoal: 15, romajiHelp: true, padInput: true },
  items: {}, lessons: {}, points: 0, streak: 0, best: 0, lastDay: '', days: {}, errors: {}, onboarded: false, placement: null, kw: {},
});

export let S: State = defaults();

const hasLS = () => { try { return typeof localStorage !== 'undefined'; } catch { return false; } };

export const Store = {
  load() {
    try {
      const raw = hasLS() ? localStorage.getItem(KEY) : null;
      if (raw) S = Object.assign(defaults(), JSON.parse(raw));
      S.settings = Object.assign(defaults().settings, S.settings);
      S.kw = S.kw || {};
    } catch { S = defaults(); }
  },
  /** wird nach jedem Speichern aufgerufen (Cloud-Abgleich) */
  onSave: null as null | (() => void),
  /** speichert ohne den Änderungszeitpunkt zu verändern (nach einem Abgleich) */
  saveQuiet() { try { if (hasLS()) localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* Speicher voll oder gesperrt */ } },
  save() { S.savedAt = Math.max(NOW(), (S.savedAt || 0) + 1); Store.saveQuiet(); if (Store.onSave) Store.onSave(); },
  export() { return JSON.stringify(S, null, 1); },
  import(txt: string) {
    const o = JSON.parse(txt);
    if (!o || o.v !== 1 || !o.items) throw new Error('Ungültige Datei');
    S = Object.assign(defaults(), o); Store.save();
  },
  /** setzt nur lokal zurück; die Cloud-Kopie bleibt unberührt (kein Auto-Upload des leeren Stands) */
  reset() { S = defaults(); Store.saveQuiet(); },
  /** nur für Tests */
  set(s: State) { S = s; },
};
