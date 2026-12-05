export type Phase =
  | "lobby"
  | "board"
  | "clue"
  | "answering"
  | "reveal"
  | "roundIntro"
  | "finalWager"
  | "finalClue"
  | "finalReveal"
  | "gameOver";

export interface GameSettings {
  buzzSeconds: number;
  answerSeconds: number;
  finalSeconds: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  buzzSeconds: 8,
  answerSeconds: 5,
  finalSeconds: 30,
};

export const SETTING_LIMITS = {
  buzzSeconds: { min: 3, max: 60 },
  answerSeconds: { min: 2, max: 60 },
  finalSeconds: { min: 10, max: 300 },
} as const;

export const FINAL_WAGER_FLOOR = 1000;

export function maxFinalWager(score: number): number {
  return score < 0 ? -score : Math.max(score, FINAL_WAGER_FLOOR);
}

export interface CluePosition {
  round: number;
  column: number;
  row: number;
}

export function clueKey(p: CluePosition): string {
  return `${p.round}-${p.column}-${p.row}`;
}

// ---------- What clients receive ----------

export interface MediaView {
  type: "image" | "audio" | "video";
  src: string;
}

export type CellState = "open" | "used" | "missing";

export interface BoardCellView {
  row: number;
  value: number;
  state: CellState;
}

export interface BoardColumnView {
  topic: string;
  cells: BoardCellView[];
}

export interface ClueResultView {
  teamId: string;
  correct: boolean;
  points: number;
}

export interface CurrentClueView {
  position: CluePosition;
  topic: string;
  value: number;
  question: string;
  answer: string | null;
  questionMedia: MediaView | null;
  answerMedia: MediaView | null;
  waitingForMedia: boolean;
  buzzedTeamId: string | null;
  buzzedByName: string | null;
  lockedOutTeamIds: string[];
  buzzDeadline: number | null;
  answerDeadline: number | null;
  buzzExpired: boolean;
  answerExpired: boolean;
  results: ClueResultView[];
}

export interface FinalTeamView {
  teamId: string;
  wagered: boolean;
  maxWager: number;
  wager: number | null;
  answered: boolean;
  answer: string | null;
  correct: boolean | null;
}

export interface FinalView {
  topic: string;
  question: string | null;
  answer: string | null;
  questionMedia: MediaView | null;
  answerMedia: MediaView | null;
  waitingForMedia: boolean;
  deadline: number | null;
  expired: boolean;
  teams: FinalTeamView[];
}

export interface CluesSummary {
  title: string;
  rounds: { name: string; columns: number; clues: number }[];
  finalTopic: string | null;
  skipped: string[];
  media: { where: string; type: MediaView["type"]; src: string }[];
}

export interface GameView {
  phase: Phase;
  settings: GameSettings;
  clues: CluesSummary | null;
  cluesLoaded: boolean;
  round: { index: number; name: string; total: number } | null;
  board: BoardColumnView[] | null;
  scores: Record<string, number>;
  pickingTeamId: string | null;
  current: CurrentClueView | null;
  final: FinalView | null;
  sound: { seq: number; kind: SoundKind };
  serverNow: number;
  adjustAmount: number;
}

export type SoundKind = "none" | "buzz" | "timeUp" | "correct" | "wrong";
