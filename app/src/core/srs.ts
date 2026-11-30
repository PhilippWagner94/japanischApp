import { ALL_GROUPS, type Lesson } from '../data';
import { Items } from './items';
import { S, Store, type ItemState } from './store';
import { DAY, MIN, NOW, dayKey } from './util';

export type Mode = 'read' | 'hear' | 'type' | 'mc' | 'mcr' | 'speak';

export function st(id: string): ItemState {
  if (!S.items[id]) S.items[id] = { ease: 2.5, ivl: 0, step: 0, due: 0, reps: 0, lapses: 0, ok: {}, ko: {}, mastered: false, seen: 0, last: 0 };
  return S.items[id];
}
export const MODES_BY_KIND: Record<string, Mode[]> = { kana: ['read', 'hear', 'type'], word: ['mc', 'hear', 'type', 'speak'], kanji: ['read', 'mc'] };

function counts(id: string) {
  const s = S.items[id];
  const tot = Object.values(s.ok).reduce((a, b) => a + b, 0);
  const modes = Object.keys(s.ok).filter(k => s.ok[k] > 0).length;
  const needModes = Math.min(3, (MODES_BY_KIND[Items[id] ? Items[id].kind : 'word'] || []).length);
  return { s, tot, modes, needModes };
}
export function mastery(id: string) {
  if (!S.items[id]) return 0;
  const { tot, modes, needModes } = counts(id);
  return Math.min(1, Math.min(tot / S.settings.mastery, 1) * 0.7 + Math.min(modes / needModes, 1) * 0.3);
}
export function isMastered(id: string) {
  if (!S.items[id]) return false;
  const { s, tot, modes, needModes } = counts(id);
  return tot >= S.settings.mastery && modes >= needModes && s.lapses <= tot;
}
export function touchDay(extra?: Partial<Record<'reviews' | 'correct' | 'lessons' | 'sec', number>>) {
  const k = dayKey();
  if (!S.days[k]) S.days[k] = { reviews: 0, correct: 0, lessons: 0, sec: 0 };
  if (extra) for (const key in extra) {
    const kk = key as keyof typeof extra;
    S.days[k][kk] = (S.days[k][kk] || 0) + (extra[kk] || 0);
  }
  if (S.lastDay !== k) {
    const y = dayKey(new Date(Date.now() - DAY));
    S.streak = S.lastDay === y ? S.streak + 1 : 1;
    S.best = Math.max(S.best, S.streak); S.lastDay = k;
  }
}
export function review(id: string, correct: boolean, mode: string, errType?: string) {
  const s = st(id), t = NOW();
  s.seen++; s.last = t;
  touchDay({ reviews: 1, correct: correct ? 1 : 0 });
  if (correct) {
    s.ok[mode] = (s.ok[mode] || 0) + 1; s.reps++;
    if (s.ivl === 0) {
      s.step++;
      if (s.step >= 2) { s.ivl = 1; s.due = t + DAY; } else s.due = t + 10 * MIN;
    } else {
      s.ivl = Math.max(s.ivl + 1, Math.round(s.ivl * s.ease)); s.due = t + s.ivl * DAY;
    }
    s.ease = Math.min(3, s.ease + 0.03);
  } else {
    s.ko[mode] = (s.ko[mode] || 0) + 1; s.lapses++;
    s.ease = Math.max(1.3, s.ease - 0.2); s.ivl = 0; s.step = 0; s.due = t + 2 * MIN;
    const e = errType || 'general';
    S.errors[e] = (S.errors[e] || 0) + 1;
  }
  s.mastered = isMastered(id);
  Store.save();
}
export const isDue = (id: string) => { const s = S.items[id]; return !!s && !s.pending && s.due <= NOW(); };
export const dueList = () => Object.keys(S.items).filter(id => Items[id] && isDue(id));
export const weakList = () => Object.keys(S.items)
  .filter(id => Items[id] && S.items[id].lapses > 0 && !S.items[id].mastered && !S.items[id].pending)
  .sort((a, b) => (S.items[b].lapses - S.items[b].reps * 0.3) - (S.items[a].lapses - S.items[a].reps * 0.3));
export function lessonItems(l: Lesson) {
  if (l.type === 'kana') return l.groups.flatMap(g => (ALL_GROUPS.find(x => x.id === g) || { chars: [] }).chars.map(c => 'ka:' + c.ch));
  const ids = l.words.map(w => 'w:' + w[0]);
  (l.kanji || []).forEach(k => ids.push('kj:' + k));
  return ids;
}
export const ERR_LABEL: Record<string, string> = {
  kana: 'Zeichen verwechselt', hear: 'Hörfehler', vocab: 'Vokabel falsch', particle: 'Partikel', order: 'Wortstellung',
  kanji: 'Kanji / Lesung', speak: 'Aussprache', read: 'Lesen', general: 'Sonstiges', translate: 'Übersetzung', dialog: 'Gespräch',
};
