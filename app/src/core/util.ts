export const rnd = (n: number) => Math.floor(Math.random() * n);
export function shuffle<T>(a: readonly T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export const pick = <T,>(a: readonly T[], n: number) => shuffle(a).slice(0, n);
export const uniq = <T,>(a: readonly T[]) => [...new Set(a)];
export const dayKey = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const NOW = () => Date.now();
export const MIN = 60000, DAY = 86400000;
export const pct = (x: number) => Math.round(x * 100);

/** Verteilt Elemente rundlaufend: jeder Aufruf liefert n Elemente, möglichst ohne Wiederholung. */
export function taker<T>(list: readonly T[]) {
  let q = shuffle(list), i = 0;
  return (n: number): T[] => {
    const out: T[] = [];
    while (out.length < n && list.length) {
      if (i >= q.length) { q = shuffle(list); i = 0; }
      const x = q[i++];
      if (!out.includes(x) || list.length < n) out.push(x);
    }
    return out;
  };
}

/** Laufzeit-Schalter: Einstufungstest (Option „Weiß ich nicht“) und Stilles Training (kein Ton) */
export const RT = { place: false, silent: false };
