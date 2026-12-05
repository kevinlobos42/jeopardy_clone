import { useReducer } from "react";
import type { Board, Clue, Column, Final } from "../../shared/clueFile.ts";
import type { CluePosition } from "../../shared/game.ts";
import { defaultValue, emptyClue, newBoard, newColumn, newDraft, padBoard, rowCount, type Draft } from "./draft.ts";

// ---------- State and actions ----------

export interface DraftState {
  draft: Draft;
  dirty: boolean;
}

export type DraftAction =
  | { type: "load"; draft: Draft }
  | { type: "markSaved" }
  | { type: "setTitle"; title: string }
  | { type: "renameRound"; round: number; name: string }
  | { type: "renameTopic"; round: number; column: number; topic: string }
  | { type: "updateClue"; position: CluePosition; changes: Partial<Clue> }
  | { type: "clearClue"; position: CluePosition }
  | { type: "addFinal" }
  | { type: "removeFinal" }
  | { type: "updateFinal"; changes: Partial<Final> }
  | { type: "addRound" }
  | { type: "removeRound"; round: number }
  | { type: "addColumn"; round: number }
  | { type: "removeColumn"; round: number; column: number }
  | { type: "moveColumn"; round: number; column: number; direction: -1 | 1 }
  | { type: "addRow"; round: number }
  | { type: "removeRow"; round: number };

// ---------- Rules (also used by screens to disable buttons) ----------
// A game needs at least one round OR a final. Every round keeps at least
// one column, and every column at least one row.

export function canRemoveRound(draft: Draft): boolean {
  return draft.boards.length > 1 || (draft.boards.length === 1 && draft.final !== undefined);
}

export function canRemoveFinal(draft: Draft): boolean {
  return draft.final !== undefined && draft.boards.length > 0;
}

export function canRemoveColumn(draft: Draft, round: number): boolean {
  return (draft.boards[round]?.columns.length ?? 0) > 1;
}

export function canRemoveRow(draft: Draft, round: number): boolean {
  const board = draft.boards[round];
  return board !== undefined && rowCount(board) > 1;
}

/** The clue at a position, or null if there isn't one. */
export function clueAt(draft: Draft, p: CluePosition): Clue | null {
  return draft.boards[p.round]?.columns[p.column]?.questions[p.row] ?? null;
}

// ---------- Copy helpers ----------
// Each returns a new draft with one thing replaced. Positions that don't
// exist, or a change function that returns its input as is, leave the
// draft unchanged (same object), so the reducer knows nothing happened.

function withBoard(draft: Draft, round: number, change: (board: Board) => Board): Draft {
  const board = draft.boards[round];
  if (!board) return draft;
  const changed = change(board);
  if (changed === board) return draft; // nothing changed: keep the same object
  return { ...draft, boards: draft.boards.map((b, i) => (i === round ? changed : b)) };
}

function withColumn(draft: Draft, round: number, column: number, change: (col: Column) => Column): Draft {
  return withBoard(draft, round, (board) => {
    const col = board.columns[column];
    if (!col) return board;
    const changed = change(col);
    if (changed === col) return board;
    return { ...board, columns: board.columns.map((c, i) => (i === column ? changed : c)) };
  });
}

function withClue(draft: Draft, p: CluePosition, change: (clue: Clue) => Clue): Draft {
  return withColumn(draft, p.round, p.column, (col) => {
    const clue = col.questions[p.row];
    if (!clue) return col;
    const changed = change(clue);
    if (changed === clue) return col;
    return { ...col, questions: col.questions.map((q, i) => (i === p.row ? changed : q)) };
  });
}

// ---------- The reducer ----------

function applyEdit(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case "load":
    case "markSaved":
      return draft;

    case "setTitle":
      return { ...draft, title: action.title };

    case "renameRound":
      return withBoard(draft, action.round, (b) => ({ ...b, name: action.name }));

    case "renameTopic":
      return withColumn(draft, action.round, action.column, (c) => ({ ...c, topic: action.topic }));

    case "updateClue":
      return withClue(draft, action.position, (q) => ({ ...q, ...action.changes }));

    case "clearClue":
      return withClue(draft, action.position, (q) => emptyClue(q.value));

    case "addFinal":
      if (draft.final) return draft;
      return { ...draft, final: { topic: "", question: "", answer: "" } };

    case "removeFinal": {
      if (!canRemoveFinal(draft)) return draft;
      const { final: _removed, ...rest } = draft;
      return rest;
    }

    case "updateFinal":
      if (!draft.final) return draft;
      return { ...draft, final: { ...draft.final, ...action.changes } };

    case "addRound": {
      const index = draft.boards.length;
      return { ...draft, boards: [...draft.boards, newBoard(index, `Round ${index + 1}`)] };
    }

    case "removeRound":
      if (!canRemoveRound(draft) || !draft.boards[action.round]) return draft;
      return { ...draft, boards: draft.boards.filter((_, i) => i !== action.round) };

    case "addColumn":
      // Start empty, then pad: the new column copies the row values the board already uses.
      return withBoard(draft, action.round, (b) =>
        padBoard({ ...b, columns: [...b.columns, newColumn(action.round, 0)] }, action.round),
      );

    case "removeColumn":
      if (!canRemoveColumn(draft, action.round)) return draft;
      return withBoard(draft, action.round, (b) => ({
        ...b,
        columns: b.columns.filter((_, i) => i !== action.column),
      }));

    case "moveColumn": {
      const from = action.column;
      const to = from + action.direction;
      return withBoard(draft, action.round, (b) => {
        if (!b.columns[from] || !b.columns[to]) return b; // off the edge: ignore
        const columns = [...b.columns];
        [columns[from], columns[to]] = [columns[to], columns[from]];
        return { ...b, columns };
      });
    }

    case "addRow":
      // Boards are always rectangular (load pads them), so the new row is the
      // same index in every column and gets that round's default value.
      return withBoard(draft, action.round, (b) => {
        const value = defaultValue(action.round, rowCount(b));
        return { ...b, columns: b.columns.map((c) => ({ ...c, questions: [...c.questions, emptyClue(value)] })) };
      });

    case "removeRow":
      if (!canRemoveRow(draft, action.round)) return draft;
      return withBoard(draft, action.round, (b) => {
        const last = rowCount(b) - 1;
        return { ...b, columns: b.columns.map((c) => ({ ...c, questions: c.questions.slice(0, last) })) };
      });
  }
}

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  if (action.type === "load") {
    return { draft: { ...action.draft, boards: action.draft.boards.map((b, i) => padBoard(b, i)) }, dirty: false };
  }
  if (action.type === "markSaved") {
    return state.dirty ? { ...state, dirty: false } : state;
  }
  const draft = applyEdit(state.draft, action);
  // Ignored actions (off the edge, a minimum reached) return the same draft: nothing to save.
  if (draft === state.draft) return state;
  return { draft, dirty: true };
}

export function useDraft() {
  const [state, dispatch] = useReducer(draftReducer, undefined, () => ({ draft: newDraft(), dirty: false }));
  return { draft: state.draft, dirty: state.dirty, dispatch };
}
