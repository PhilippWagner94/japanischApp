import type { Lesson, Unit } from './types';
import { LESSONS_1 } from './lessons1';
import { LESSONS_2, UNITS_2 } from './lessons2';
import { LESSONS_3, UNITS_3 } from './lessons3';
import { LESSONS_4, UNITS_4 } from './lessons4';
import { LESSONS_5, UNITS_5 } from './lessons5';
import { LESSONS_6, UNITS_6 } from './lessons6';
import { LESSONS_7, UNITS_7 } from './lessons7';

export * from './types';
export * from './kana';
export * from './kanji';
export * from './radicals';

export const LESSONS: Lesson[] = [...LESSONS_1, ...LESSONS_2, ...LESSONS_3, ...LESSONS_4, ...LESSONS_5, ...LESSONS_6, ...LESSONS_7];
export const UNITS: Unit[] = [...UNITS_2, ...UNITS_3, ...UNITS_4, ...UNITS_5, ...UNITS_6, ...UNITS_7];
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export * from './knackpunkte';
