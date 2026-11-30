import { LESSON_BY_ID, UNITS } from '../data';
import { Items, type Item } from './items';
import { S } from './store';
import { dueList, isDue } from './srs';

export const lessonDone = (id: string) => !!(S.lessons[id] && S.lessons[id].done);
export const isSkipped = (id: string) => !!(S.placement && (S.placement.skipped || []).includes(id));
export const nextLesson = () => {
  for (const u of UNITS) for (const id of u.lessons) if (!lessonDone(id) && !isSkipped(id)) return LESSON_BY_ID[id];
  return null;
};
export const totalSec = () => Object.values(S.days).reduce((a, d) => a + (d.sec || 0), 0);
export const fmtTime = (sec: number) => { const m = Math.round(sec / 60); return m < 60 ? `${m} Min` : `${Math.floor(m / 60)} Std ${m % 60} Min`; };
export const totalPoints = () => Object.values(S.lessons).filter(x => x.done).length;
export function deckStats(filter: (i: Item) => boolean) {
  const ids = Object.keys(Items).filter(id => filter(Items[id]));
  let seen = 0, mast = 0, due = 0;
  ids.forEach(id => { if (S.items[id]) seen++; if (S.items[id] && S.items[id].mastered) mast++; if (isDue(id)) due++; });
  return { total: ids.length, seen, mast, due, ids };
}
export function stats() {
  return { w: deckStats(i => i.kind === 'word'), k: deckStats(i => i.kind === 'kanji'), ka: deckStats(i => i.kind === 'kana'), due: dueList().length };
}
export const kwDone = () => Object.values(S.kw || {}).filter(x => x.done).length;
