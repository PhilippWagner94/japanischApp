import type { ReactNode } from 'react';

export interface ResultInfo {
  id?: string; mode?: string; err?: string; msg?: ReactNode;
  /** Zuordnen: alle beteiligten Items; bad = davon falsch zugeordnet */
  multi?: string[]; bad?: string[];
  /** Auswahl: das (falsch) gewählte Item, um Verwechslungen zu merken */
  wrongId?: string;
}
export interface Api {
  result(ok: boolean, o?: ResultInfo): void;
  /** Nur „Weiter“ anzeigen (nicht bewertete Seiten) */
  proceed(label?: string): void;
  /** Sofort zur nächsten Frage */
  finish(): void;
}
/** Eine Frage: Titel und eine Ansicht. Generatoren erzeugen Fragen, der Player zeigt sie nacheinander. */
export interface Question { title?: string; view: (api: Api) => ReactNode }
export interface Slot { name: string; icon: string; build: () => Question[] }
export interface SlotCtx { lessonIds: Set<string>; missed: string[] }
