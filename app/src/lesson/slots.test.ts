import { describe, expect, it } from 'vitest';
import { LESSONS, KW_FAMS, KW_PICS } from '../data';
import { buildSlots, kwFamSlots, kwPicSlots, silentSlots } from './slots';
import { S, Store, defaults } from '../core/store';
import { review } from '../core/srs';
import { Items } from '../core/items';

function count(slots: { build: () => unknown[] }[]) { return slots.map(s => s.build().length); }

describe('Lektionen', () => {
  it('jede Lektion hat 10 Übungen mit insgesamt ca. 20–32 Fragen', () => {
    Store.set(defaults());
    for (const l of LESSONS) {
      const slots = buildSlots(l);
      expect(slots.length, l.id).toBe(10);
      const n = count(slots).reduce((a, b) => a + b, 0);
      expect(n, l.id).toBeGreaterThanOrEqual(18);
      expect(n, l.id).toBeLessThanOrEqual(32);
    }
  });
  it('Aufwärmen nimmt höchstens 3 fällige Elemente', () => {
    Store.set(defaults());
    Object.keys(Items).filter(id => id.startsWith('w:')).slice(0, 20).forEach(id => { review(id, false, 'mc'); S.items[id].due = 0; });
    const slots = buildSlots(LESSONS.find(l => l.id === 'c10')!);
    expect(slots[0].build().length).toBe(3);
  });
  it('Stilles Training hat 10 Übungen', () => {
    Store.set(defaults());
    S.lessons.c1 = { done: true, acc: 1, last: 1, tries: 1, date: '2026-11-30' };
    S.lessons.k1 = { done: true, acc: 1, last: 1, tries: 1, date: '2026-11-30' };
    const slots = silentSlots();
    expect(slots.length).toBe(10);
    expect(count(slots).every(n => n > 0)).toBe(true);
  });
  it('Kanji-Werkstatt baut alle Einheiten', () => {
    Store.set(defaults());
    for (const g of KW_PICS) expect(count(kwPicSlots(g)).every(n => n > 0)).toBe(true);
    for (const f of KW_FAMS) expect(count(kwFamSlots(f)).every(n => n > 0)).toBe(true);
  });
});
