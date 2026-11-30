import { describe, expect, it } from 'vitest';
import { norm, romajiToKana, P, romaOf } from './text';

describe('Text', () => {
  it('Romaji → Kana', () => {
    expect(romajiToKana('konnichiha')).toBe('こんにちは');
    expect(romajiToKana('kitte')).toBe('きって');
    expect(romajiToKana('shinbun')).toBe('しんぶん');
  });
  it('Normalisierung', () => {
    expect(norm('ケーキ')).toBe(norm('けえき'));
    expect(norm('わたしを')).toBe('わたしお');
  });
  it('Satz-Parser', () => {
    const s = '日本人[にほんじん]|です。';
    expect(P.reading(s)).toBe('にほんじんです。');
    expect(P.surface(s)).toBe('日本人です。');
    expect(P.parts(s)).toEqual([{ k: '日本人', r: 'にほんじん' }, { t: 'です。' }]);
    expect(romaOf('きょう')).toBe('kyou');
  });
});
