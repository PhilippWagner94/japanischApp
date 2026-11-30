import type { ReactNode } from 'react';
import { P } from '../core/text';
import { S } from '../core/store';
import { Voice } from '../core/voice';
import type { WordItem } from '../core/items';

/** Satz mit Furigana (je nach Einstellung) */
export function Furi({ s, furi }: { s: string; furi?: boolean }) {
  const f = furi ?? S.settings.furigana;
  return <>{P.parts(s).map((p, i) => 'k' in p
    ? (f ? <ruby key={i}>{p.k}<rt>{p.r}</rt></ruby> : <span key={i}>{p.k}</span>)
    : <span key={i}>{p.t}</span>)}</>;
}
/** Japanischer Satz als Text-Element */
export const JpS = ({ s, big }: { s: string; big?: boolean }) => <span className={'jp' + (big ? ' big' : '')}><Furi s={s} /></span>;

/** Wort mit Kanji und Furigana (oder nur Kana) */
export function WordJp({ it, big, noRuby }: { it: WordItem; big?: boolean; noRuby?: boolean }) {
  const main = it.kanji ? (S.settings.furigana && !noRuby ? <ruby>{it.kanji}<rt>{it.kana}</rt></ruby> : it.kanji) : it.kana;
  return <span className={'jp' + (big ? ' big' : '')}>{main}</span>;
}

/** Lautsprecher-Knopf (im Stillen Training ausgeblendet) */
export function PlayBtn({ text, lg, slow }: { text: string; lg?: boolean; slow?: boolean }) {
  return (
    <button type="button" className={'icon-btn play' + (lg ? ' lg' : '') + (slow ? ' slow' : '')}
      aria-label={slow ? 'Langsam anhören' : 'Anhören'}
      onClick={e => { e.stopPropagation(); Voice.speak(text, slow ? 0.55 : undefined); }}>{slow ? '🐢' : '🔊'}</button>
  );
}
export const Audio = ({ text, slow }: { text: string; slow?: boolean }) =>
  <div className="center"><PlayBtn text={text} lg /> {slow && <PlayBtn text={text} slow />}</div>;

/** Antippbare Zeile/Zelle, die Japanisch vorliest */
export function Say({ text, className, children }: { text: string; className?: string; children: ReactNode }) {
  return <div className={className} role="button" tabIndex={0} onClick={() => Voice.speak(text)}>{children}</div>;
}
