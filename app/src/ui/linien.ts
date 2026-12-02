import { UNITS } from '../data';

/** Linienfarben (angelehnt an die Tokioter U-Bahn): jede Einheit ist eine Linie. */
const FARBEN = ['#F39700', '#E60012', '#009BBF', '#009944', '#8F76D6', '#00AC9B', '#C1A470', '#E85298', '#0079C2', '#9C5E31', '#6CBB5A', '#B6007A', '#9CAEB7'];
export const linienFarbe = (unitId: string) => FARBEN[Math.max(0, UNITS.findIndex(u => u.id === unitId)) % FARBEN.length];
export const unitOf = (lessonId: string) => UNITS.find(u => u.lessons.includes(lessonId));
export const unitNr = (unitId: string) => UNITS.findIndex(u => u.id === unitId) + 1;
/** „Einheit 9: Wetter, …“ → „Wetter, …“ */
export const unitName = (title: string) => title.replace(/^Einheit \d+:\s*/, '');
export const ORDER = () => UNITS.flatMap(u => u.lessons);
