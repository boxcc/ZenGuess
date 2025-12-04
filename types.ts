export enum GamePhase {
  SETUP = 'SETUP',
  PLAYING = 'PLAYING',
  WON = 'WON'
}

export interface Range {
  min: number;
  max: number;
}

export interface GameState {
  phase: GamePhase;
  targetNumber: number | null;
  currentRange: Range;
  history: number[];
}
