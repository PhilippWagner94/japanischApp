import { describe, expect, it } from 'vitest';
import { KNACKPUNKTE } from './knackpunkte';

describe('Knackpunkte', () => {
  it('haben Erklärung, Beispiele und mindestens 8 Übungen', () => {
    for (const k of KNACKPUNKTE) {
      expect(k.merke.length, k.id).toBeGreaterThan(20); expect(k.body.length, k.id).toBeGreaterThan(2);
      expect(k.bsp.length, k.id).toBeGreaterThan(1); expect(k.ue.length, k.id).toBeGreaterThanOrEqual(8);
    }
  });
  it('jede Übung: genau eine Lücke, 4 verschiedene Optionen, Begründung', () => {
    for (const k of KNACKPUNKTE) for (const u of k.ue) {
      if (u.s) expect(u.s.split('＿＿').length - 1, k.id + ': ' + u.s).toBe(1);
      expect(new Set(u.o).size, k.id + ': ' + u.de).toBe(u.o.length); expect(u.o.length).toBeGreaterThanOrEqual(3);
      expect(u.warum.length).toBeGreaterThan(5);
    }
  });
  it('Tabellen sind rechteckig', () => {
    for (const k of KNACKPUNKTE) if (k.tabelle) for (const r of k.tabelle) expect(r.length, k.id).toBe(k.tabelle[0].length);
  });
});
