import { z } from "zod";
import { CLUE_FILE_VERSION, MediaSchema, type Board, type Clue } from "../../shared/clueFile.ts";
import { defaultValue, emptyClue, newColumn, type Draft } from "./draft.ts";

const LenientMedia = MediaSchema.optional().catch(undefined);

const LenientClue = z
  .object({
    question: z.string().catch(""),
    answer: z.string().catch(""),
    // A quoted number ("300") counts as 300. Anything unusable becomes 0, fixed in fixBoard.
    // (Not z.coerce: that would also turn true into 1 and null into 0.)
    value: z
      .preprocess((v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v), z.number().int().positive())
      .catch(0),
    dailyDouble: z.boolean().optional().catch(undefined),
    questionMedia: LenientMedia,
    answerMedia: LenientMedia,
  })
  .catch(() => ({ question: "", answer: "", value: 0 }));

const LenientColumn = z
  .object({
    topic: z.string().trim().catch(""),
    questions: z.array(LenientClue).catch(() => []),
  })
  .catch(() => ({ topic: "", questions: [] }));

const LenientBoard = z
  .object({
    name: z.string().trim().catch(""),
    columns: z.array(LenientColumn).catch(() => []),
  })
  .catch(() => ({ name: "", columns: [] }));

const LenientFinal = z.object({
  topic: z.string().trim().catch(""),
  question: z.string().catch(""),
  answer: z.string().catch(""),
  questionMedia: LenientMedia,
  answerMedia: LenientMedia,
});

const LenientClueFile = z.object({
  version: z.literal(CLUE_FILE_VERSION).catch(CLUE_FILE_VERSION),
  title: z.string().trim().catch(""),
  boards: z.array(LenientBoard).catch(() => []),
  final: LenientFinal.optional().catch(undefined),
});

// ---------- Reading the raw JSON ----------

function dig(value: unknown, ...path: (string | number)[]): unknown {
  let current = value;
  for (const key of path) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Record<string | number, unknown>)[key];
  }
  return current;
}

function droppedMediaNotes(raw: unknown, parsed: Pick<Clue, "questionMedia" | "answerMedia">, where: string): string[] {
  const notes: string[] = [];
  if (dig(raw, "questionMedia") !== undefined && !parsed.questionMedia) {
    notes.push(`${where}: question media removed (its type or src wasn't usable)`);
  }
  if (dig(raw, "answerMedia") !== undefined && !parsed.answerMedia) {
    notes.push(`${where}: answer media removed (its type or src wasn't usable)`);
  }
  return notes;
}


function fixBoard(board: Board, round: number, rawBoard: unknown, notes: string[]): Board {
  const roundName = board.name || `Round ${round + 1}`;

  if (board.columns.length === 0) {
    notes.push(`${roundName}: had no categories, added an empty one`);
    // Empty topic, like any other topic missing from the file (the check screen flags it).
    return { ...board, columns: [{ ...newColumn(round, 1), topic: "" }] };
  }

  return {
    ...board,
    columns: board.columns.map((col, c) => {
      const rawCol = dig(rawBoard, "columns", c);
      const colName = col.topic || `Category ${c + 1}`;

      if (col.questions.length === 0) {
        notes.push(`${roundName} › ${colName}: had no clues, added an empty one`);
        return { ...col, questions: [emptyClue(defaultValue(round, 0))] };
      }

      return {
        ...col,
        questions: col.questions.map((clue, r) => {
          const where = `${roundName} › ${colName} › row ${r + 1}`;
          notes.push(...droppedMediaNotes(dig(rawCol, "questions", r), clue, where));
          if (clue.value !== 0) return clue;
          const value = defaultValue(round, r);
          notes.push(`${where}: value was missing or invalid, set to ${value}`);
          return { ...clue, value };
        }),
      };
    }),
  };
}

// ---------- Entry point ----------

export type ReadDraftResult =
  | { ok: true; draft: Draft; /** Things that were changed to make the file load. */ notes: string[] }
  | { ok: false; error: string };

const NOT_A_GAME = "This game file is empty";

export function readDraft(text: string): ReadDraftResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't valid JSON" };
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { ok: false, error: NOT_A_GAME };
  }

  const parsed = LenientClueFile.parse(data);
  const notes: string[] = [];

  const boards = parsed.boards.map((board, i) => fixBoard(board, i, dig(data, "boards", i), notes));
  if (parsed.final) {
    notes.push(...droppedMediaNotes(dig(data, "final"), parsed.final, "Final"));
  } else if (dig(data, "final") !== undefined) {
    notes.push("Final: removed (it wasn't a usable final round)");
  }

  if (boards.length === 0 && !parsed.final) {
    return { ok: false, error: NOT_A_GAME };
  }

  const draft: Draft = { ...parsed, boards };
  return { ok: true, draft, notes };
}
