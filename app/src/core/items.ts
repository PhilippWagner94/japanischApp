import { ALL_GROUPS, KANJI, LESSONS } from '../data';

export interface KanaItem { id: string; kind: 'kana'; ch: string; ro: string; script: 'h' | 'k'; group: string; deck: string }
export interface WordItem { id: string; kind: 'word'; kana: string; kanji: string; de: string; emoji: string; deck: string; lesson: string }
export interface KanjiItem { id: string; kind: 'kanji'; c: string; de: string; on: string; kun: string; words: [string, string, string][]; hint: string; deck: string; lesson: string | null }
export type Item = KanaItem | WordItem | KanjiItem;

export const Items: Record<string, Item> = {};
export const DECKS: { name: string; lesson: string; icon: string }[] = [];

(function buildItems() {
  ALL_GROUPS.forEach(g => g.chars.forEach(c => {
    Items['ka:' + c.ch] = { id: 'ka:' + c.ch, kind: 'kana', ch: c.ch, ro: c.ro, script: c.script, group: g.id, deck: g.script === 'h' ? 'Hiragana' : 'Katakana' };
  }));
  LESSONS.forEach(l => {
    if (l.type !== 'content') return;
    if (!DECKS.find(d => d.name === l.deck)) DECKS.push({ name: l.deck, lesson: l.id, icon: l.icon });
    l.words.forEach(w => {
      const id = 'w:' + w[0];
      if (Items[id]) return;
      Items[id] = { id, kind: 'word', kana: w[0], kanji: w[1] || '', de: w[2], emoji: w[3] || '', deck: l.deck, lesson: l.id };
    });
  });
  Object.values(KANJI).forEach(k => {
    const lesson = LESSONS.find(l => l.type === 'content' && l.kanji && l.kanji.includes(k.c));
    Items['kj:' + k.c] = { id: 'kj:' + k.c, kind: 'kanji', c: k.c, de: k.de, on: k.on, kun: k.kun, words: k.words, hint: k.hint, deck: 'Kanji', lesson: lesson ? lesson.id : null };
  });
})();

export const allItems = () => Object.values(Items);
export const wordItem = (id: string) => Items[id] as WordItem;
export const kanaItem = (id: string) => Items[id] as KanaItem;
export const kanjiItem = (id: string) => Items[id] as KanjiItem;
