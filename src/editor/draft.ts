import {
  CLUE_FILE_VERSION,
  type Board,
  type Clue,
  type ClueFile,
  type Column,
} from "../../shared/clueFile.ts";
import type { CluePosition } from "../../shared/game.ts";

export type Draft = ClueFile;

export const PLACEHOLDER_TITLE = "Game File";
export const PLACEHOLDER_TOPIC = "Topic";
export const PLACEHOLDER_FINAL_TOPIC = "final topic";

export function emptyClue(val: number): Clue {
  const clue: Clue = {
    question: "",
    answer: "",
    value: val,
  };
  return clue;
}

export function newDraft(): Draft {
  const draft: ClueFile = {
    version: CLUE_FILE_VERSION,
    title: PLACEHOLDER_TITLE,
    boards: [newBoard(0, "Round 1"), newBoard(1, "Round 2")],
    final: {
      topic: PLACEHOLDER_FINAL_TOPIC,
      question: "",
      answer: "",
    },
  };

  return draft;
}

export function defaultValue(round: number, row: number) {
  let mult = 1;
  if (round >= 1) {
    mult = 2;
  }
  return (row + 1) * (mult * 100);
}

export function newColumn(round: number, rowCount: number): Column {
  const col: Column = {
    topic: PLACEHOLDER_TOPIC,
    questions: [],
  };
  for (let i = 0; i < rowCount; i++) {
    col.questions.push(emptyClue(defaultValue(round, i)));
  }
  return col;
}

export function newBoard(round: number, name: string): Board {
  const board: Board = {
    name: name,
    columns: [
      newColumn(round, 5),
      newColumn(round, 5),
      newColumn(round, 5),
      newColumn(round, 5),
      newColumn(round, 5),
      newColumn(round, 5),
    ],
  };
  return board;
}

export function rowCount(board: Board): number {
  const count = Math.max(...board.columns.map((c) => c.questions.length));
  return count > 0 ? count : 0;
}

export function padBoard(board: Board, round: number): Board {
  const qCount = rowCount(board);

  // Value for a new clue at this row: the largest value any column has
  // at that row (read from the original board), else the default.
  const valueForRow = (row: number): number => {
    const val = Math.max(...board.columns.map((other) => other.questions[row]?.value ?? -1));
    return val > 0 ? val : defaultValue(round, row);
  };

  return {
    ...board,
    columns: board.columns.map((col) => ({
      ...col,
      questions: [
        ...col.questions,
        ...Array.from({ length: qCount - col.questions.length }, (_, k) =>
          emptyClue(valueForRow(col.questions.length + k)),
        ),
      ],
    })),
  };
}

export function stepPosition(draft: Draft, p: CluePosition, direction: -1 | 1): CluePosition | null {
  const board = draft.boards[p.round];
  if (!board) return null;
  const rows = rowCount(board);
  const index = p.column * rows + p.row + direction;
  if (index < 0 || index >= board.columns.length * rows) return null;
  return { round: p.round, column: Math.floor(index / rows), row: index % rows };
}
