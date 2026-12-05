import { isPlayable, MediaSchema, parseClueFile, type Clue, type Media } from "../../shared/clueFile.ts";
import { checkMediaLoads } from "../ui/Media.tsx";
import { PLACEHOLDER_FINAL_TOPIC, PLACEHOLDER_TITLE, PLACEHOLDER_TOPIC, type Draft } from "./draft.ts";

// ---------- Types ----------
export type CheckLevel = "mustFix" | "warning" | "ok";

export type CheckTarget =
  | { kind: "title" }
  | { kind: "round"; round: number; column?: number; row?: number }
  | { kind: "final" };

export interface CheckItem {
  level: CheckLevel;
  title: string;
  detail?: string;
  target?: CheckTarget;
}

// ---------- Helpers ----------

const roundLabel = (draft: Draft, round: number) => draft.boards[round]?.name.trim() || `Round ${round + 1}`;
const topicLabel = (topic: string, column: number) => topic.trim() || `Category ${column + 1}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function listSome(items: string[], max = 4): string {
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")} and ${items.length - max} more`;
}

function joinAnd(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const MEDIA_NAME: Record<Media["type"], string> = { image: "An image", audio: "An audio clip", video: "A video" };

function eachClue(draft: Draft, visit: (clue: Clue, round: number, column: number, row: number, where: string) => void) {
  draft.boards.forEach((board, round) =>
    board.columns.forEach((col, column) =>
      col.questions.forEach((clue, row) => visit(clue, round, column, row, `${topicLabel(col.topic, column)} · ${clue.value}`)),
    ),
  );
}

const ORDER: Record<CheckLevel, number> = { mustFix: 0, warning: 1, ok: 2 };

// ---------- The instant checks ----------
export function checkDraft(draft: Draft): CheckItem[] {
  const items: CheckItem[] = [];
  const add = (item: CheckItem) => items.push(item);

  // --- The title ---
  if (draft.title.trim() === "") {
    add({ level: "mustFix", title: "The game needs a title", target: { kind: "title" } });
  } else if (draft.title.trim() === PLACEHOLDER_TITLE) {
    add({ level: "warning", title: `The title is still "${PLACEHOLDER_TITLE}"`, target: { kind: "title" } });
  }

  // --- Something to play ---
  if (draft.boards.length === 0 && !draft.final) {
    add({ level: "mustFix", title: "The game needs at least one round or a final round" });
  }

  // --- Round names: present and unique ---
  const seenNames = new Map<string, number>();
  let roundNameProblems = 0;
  draft.boards.forEach((board, round) => {
    const name = board.name.trim();
    if (name === "") {
      roundNameProblems++;
      add({ level: "mustFix", title: `Round ${round + 1} needs a name`, target: { kind: "round", round } });
      return;
    }
    const key = name.toLowerCase();
    const first = seenNames.get(key);
    if (first !== undefined) {
      roundNameProblems++;
      add({
        level: "mustFix",
        title: `Two rounds are called "${name}"`,
        detail: `Round ${first + 1} and round ${round + 1}. Round names must be different.`,
        target: { kind: "round", round },
      });
    } else {
      seenNames.set(key, round);
    }
  });

  // --- Categories: named, not the placeholder, not repeated in a round ---
  let unnamedTopics = 0;
  draft.boards.forEach((board, round) => {
    const unnamed: number[] = [];
    const placeholder: number[] = [];
    const seen = new Map<string, number>();
    const repeated: string[] = [];
    board.columns.forEach((col, column) => {
      const topic = col.topic.trim();
      if (topic === "") return unnamed.push(column);
      if (topic === PLACEHOLDER_TOPIC) placeholder.push(column);
      const key = topic.toLowerCase();
      if (seen.has(key) && topic !== PLACEHOLDER_TOPIC) repeated.push(topic);
      seen.set(key, column);
    });
    const label = roundLabel(draft, round);
    if (unnamed.length) {
      unnamedTopics += unnamed.length;
      add({
        level: "mustFix",
        title: `${plural(unnamed.length, "category", "categories")} in ${label} ${unnamed.length === 1 ? "has" : "have"} no name`,
        detail: listSome(unnamed.map((c) => `Category ${c + 1}`)),
        target: { kind: "round", round, column: unnamed[0] },
      });
    }
    if (placeholder.length) {
      add({
        level: "warning",
        title: `${plural(placeholder.length, "category", "categories")} in ${label} still called "${PLACEHOLDER_TOPIC}"`,
        detail: listSome(placeholder.map((c) => `Category ${c + 1}`)),
        target: { kind: "round", round, column: placeholder[0] },
      });
    }
    if (repeated.length) {
      add({
        level: "warning",
        title: `The same category appears twice in ${label}`,
        detail: listSome([...new Set(repeated)]),
        target: { kind: "round", round },
      });
    }
  });

  // --- Clues: values, blanks, half-filled, media links ---
  const badValues: { where: string; round: number; column: number; row: number }[] = [];
  const badMedia: { where: string; round: number; column: number; row: number }[] = [];
  const blanks = new Map<number, { where: string; column: number; row: number }[]>();
  const halves: { where: string; round: number; column: number; row: number }[] = [];

  eachClue(draft, (clue, round, column, row, where) => {
    const full = `${roundLabel(draft, round)} › ${where}`;
    if (!Number.isInteger(clue.value) || clue.value <= 0) badValues.push({ where: `${roundLabel(draft, round)} › ${topicLabel(draft.boards[round].columns[column].topic, column)} › row ${row + 1}`, round, column, row });
    if (!mediaOk(clue.questionMedia) || !mediaOk(clue.answerMedia)) badMedia.push({ where: full, round, column, row });
    const hasQ = clue.question.trim() !== "";
    const hasA = clue.answer.trim() !== "";
    if (!hasQ && !hasA) {
      const list = blanks.get(round) ?? [];
      list.push({ where, column, row });
      blanks.set(round, list);
    } else if (!isPlayable(clue)) {
      halves.push({ where: `${full} (${hasQ ? "no answer" : "no clue"})`, round, column, row });
    }
  });

  if (badValues.length) {
    add({
      level: "mustFix",
      title: `${plural(badValues.length, "square")} ${badValues.length === 1 ? "has" : "have"} an invalid value`,
      detail: `Values must be whole numbers above 0. ${listSome(badValues.map((b) => b.where))}`,
      target: { kind: "round", round: badValues[0].round, column: badValues[0].column, row: badValues[0].row },
    });
  }
  if (badMedia.length) {
    add({
      level: "mustFix",
      title: `${plural(badMedia.length, "file link")} ${badMedia.length === 1 ? "isn't" : "aren't"} usable`,
      detail: `Links must start with / or http(s)://. ${listSome(badMedia.map((b) => b.where))}`,
      target: { kind: "round", round: badMedia[0].round, column: badMedia[0].column, row: badMedia[0].row },
    });
  }
  if (halves.length) {
    add({
      level: "warning",
      title: `${plural(halves.length, "square")} ${halves.length === 1 ? "is" : "are"} only half filled in`,
      detail: `Skipped in the game. ${listSome(halves.map((h) => h.where))}`,
      target: { kind: "round", round: halves[0].round, column: halves[0].column, row: halves[0].row },
    });
  }

  // Blank squares, grouped per round. A round with nothing playable gets its own warning.
  draft.boards.forEach((board, round) => {
    const label = roundLabel(draft, round);
    const total = board.columns.reduce((n, col) => n + col.questions.length, 0);
    const playable = board.columns.reduce((n, col) => n + col.questions.filter(isPlayable).length, 0);
    if (total > 0 && playable === 0) {
      add({
        level: "warning",
        title: `${label} has no playable clues`,
        detail: "The host would see an empty board and have to end the round.",
        target: { kind: "round", round },
      });
      return;
    }
    const list = blanks.get(round);
    if (list?.length) {
      add({
        level: "warning",
        title: `${plural(list.length, "blank square")} in ${label}`,
        detail: `Skipped in the game. ${listSome(list.map((b) => b.where))}`,
        target: { kind: "round", round, column: list[0].column, row: list[0].row },
      });
    }
  });

  // Values that don't go up a column (100, 300, 200): plays fine, usually a typo.
  draft.boards.forEach((board, round) => {
    const odd: string[] = [];
    board.columns.forEach((col, column) => {
      const goesDown = col.questions.some((q, row) => row > 0 && q.value < col.questions[row - 1].value);
      if (goesDown) odd.push(topicLabel(col.topic, column));
    });
    if (odd.length) {
      add({
        level: "warning",
        title: `Values go down a column in ${roundLabel(draft, round)}`,
        detail: listSome(odd),
        target: { kind: "round", round },
      });
    }
  });

  // --- The final ---
  if (draft.final) {
    const f = draft.final;
    const missing = [f.topic.trim() === "" && "category", f.question.trim() === "" && "clue", f.answer.trim() === "" && "answer"].filter(
      (x): x is string => Boolean(x),
    );
    if (missing.length) {
      add({ level: "mustFix", title: `The final round needs a ${joinAnd(missing)}`, target: { kind: "final" } });
    } else if (f.topic.trim() === PLACEHOLDER_FINAL_TOPIC) {
      add({ level: "warning", title: `The final's category is still "${PLACEHOLDER_FINAL_TOPIC}"`, target: { kind: "final" } });
    }
    if (!mediaOk(f.questionMedia) || !mediaOk(f.answerMedia)) {
      add({ level: "mustFix", title: "A final round file link isn't usable", detail: "Links must start with / or http(s)://.", target: { kind: "final" } });
    }
    if (!missing.length) add({ level: "ok", title: "Final round is complete" });
  } else if (draft.boards.length > 0) {
    add({ level: "ok", title: "No final round", detail: "The game ends after the last round." });
  }

  // --- Ok ticks: the all-clear side of the must-fix checks ---
  if (draft.boards.length > 0) {
    if (roundNameProblems === 0 && unnamedTopics === 0) {
      const categories = draft.boards.reduce((n, b) => n + b.columns.length, 0);
      add({ level: "ok", title: "Every round and category has a name", detail: `${plural(draft.boards.length, "round")}, ${plural(categories, "category", "categories")}` });
    }
    if (badValues.length === 0) add({ level: "ok", title: "Every square has a value" });
  }

  // --- Safety net: the real lobby check ---
  // If the lobby would refuse the file but nothing above said so, a rule was missed.
  const hasMustFix = items.some((i) => i.level === "mustFix");
  const lobby = parseClueFile(JSON.stringify(draft));
  if (!lobby.ok && !hasMustFix) {
    add({ level: "mustFix", title: "The host lobby would refuse this file", detail: listSome(lobby.errors, 3) });
  }

  return items.sort((a, b) => ORDER[a.level] - ORDER[b.level]);
}

/** A media link the lobby accepts (or no media at all). */
function mediaOk(media: Media | undefined): boolean {
  return media === undefined || MediaSchema.safeParse(media).success;
}

// ---------- The slow check: do the links actually load? ----------

export async function checkDraftMedia(draft: Draft): Promise<CheckItem[]> {
  const all: { media: Media; label: string; target: CheckTarget }[] = [];
  eachClue(draft, (clue, round, column, row, where) => {
    const target: CheckTarget = { kind: "round", round, column, row };
    const label = `${roundLabel(draft, round)} › ${where}`;
    if (clue.questionMedia && mediaOk(clue.questionMedia)) all.push({ media: clue.questionMedia, label: `${label} (clue file)`, target });
    if (clue.answerMedia && mediaOk(clue.answerMedia)) all.push({ media: clue.answerMedia, label: `${label} (answer file)`, target });
  });
  const f = draft.final;
  if (f?.questionMedia && mediaOk(f.questionMedia)) all.push({ media: f.questionMedia, label: "Final (clue file)", target: { kind: "final" } });
  if (f?.answerMedia && mediaOk(f.answerMedia)) all.push({ media: f.answerMedia, label: "Final (answer file)", target: { kind: "final" } });

  if (all.length === 0) return [];
  const results = await Promise.all(all.map((m) => checkMediaLoads(m.media)));
  const failed = all.filter((_, i) => !results[i]);
  if (failed.length === 0) return [{ level: "ok", title: `All ${plural(all.length, "file")} load` }];
  return failed.map((m) => ({
    level: "warning",
    title: `${MEDIA_NAME[m.media.type]} doesn't load`,
    detail: `${m.label}: ${m.media.src}`,
    target: m.target,
  }));
}
