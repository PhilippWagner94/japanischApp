export interface KanaChar { ch: string; ro: string; script: 'h' | 'k'; group?: string }
export interface KanaGroup { id: string; name: string; script: 'h' | 'k'; chars: KanaChar[] }
export interface KWord { k: string; de: string }
export interface KanjiInfo { c: string; de: string; on: string; kun: string; words: [string, string, string][]; hint: string }

/** Wort: [Kana, Kanji-Schreibung oder '', Deutsch, Emoji] */
export type Word = [string, string, string, string];
/** Satz: Tokens mit |, Kanji mit Lesung: 日本人[にほんじん] */
export interface Sent { s: string; de: string }
export interface MCQ { q: string; o: string[]; a: number }

export interface KanaLesson { id: string; type: 'kana'; title: string; sub: string; icon: string; groups: string[]; tips: string[] }
export interface ContentLesson {
  id: string; type: 'content'; title: string; icon: string; deck: string;
  words: Word[]; kanji?: string[]; sents: Sent[];
  grammar: { title: string; body: string[]; ex: [string, string][]; check: MCQ };
  reading: { lines: string[]; de: string; q: MCQ[] };
  listen: { text: string; de: string; q: MCQ[] };
  /** o[0] ist immer die richtige Antwort (wird beim Anzeigen gemischt) */
  dialog: { title: string; turns: { a: string; hint: string; o: string[] }[] };
}
export type Lesson = KanaLesson | ContentLesson;
export interface Unit { id: string; title: string; desc: string; lessons: string[] }

/** Bildkanji: [Zeichen, Emoji, Bedeutung, Geschichte, Lesung] */
export interface KwPicGroup { id: string; title: string; icon: string; items: [string, string, string, string, string][] }
export interface KwFamily { id: string; r: string; alt: string; name: string; pic: string; story: string; members: [string, string, string][]; decoys: string[] }
