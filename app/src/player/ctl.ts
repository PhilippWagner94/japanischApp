import type { Run } from './Player';
/** Steuerung zwischen Ansichten und Player (wird von App gesetzt) */
export const ctl = {
  start: (_r: Run) => { /* von App gesetzt */ },
  end: (_path?: string) => { /* von App gesetzt */ },
};
