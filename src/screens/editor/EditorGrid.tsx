import type { Clue, Column } from "../../../shared/clueFile.ts";
import type { CluePosition } from "../../../shared/game.ts";
import { rowCount, type Draft } from "../../editor/draft.ts";
import { canRemoveColumn, canRemoveRound, canRemoveRow, type DraftAction } from "../../editor/useDraft.ts";
import { CloseIcon, IconButton, inputClass, LeftIcon, PlusIcon, RightIcon, SmallButton } from "./editorUi.tsx";

const hasContent = (q: Clue) => q.question.trim() !== "" || q.answer.trim() !== "" || !!q.questionMedia || !!q.answerMedia;
const columnHasContent = (col: Column) => col.topic.trim() !== "" || col.questions.some(hasContent);

function confirmLoss(hasWork: boolean, message: string): boolean {
  return !hasWork || window.confirm(message);
}

export function EditorGrid({
  draft,
  round,
  openClue,
  dispatch,
  onOpenClue,
}: {
  draft: Draft;
  round: number;
  openClue: CluePosition | null;
  dispatch: (action: DraftAction) => void;
  onOpenClue: (position: CluePosition) => void;
}) {
  const board = draft.boards[round];
  if (!board) return null;
  const rows = rowCount(board);
  const columns = board.columns.length;

  function removeRound() {
    const work = board.columns.some(columnHasContent);
    if (confirmLoss(work, `Remove ${board.name || `Round ${round + 1}`} and all its clues?`)) dispatch({ type: "removeRound", round });
  }
  function removeColumn(column: number) {
    const col = board.columns[column];
    if (confirmLoss(columnHasContent(col), `Remove "${col.topic || `Category ${column + 1}`}" and its clues?`)) {
      dispatch({ type: "removeColumn", round, column });
    }
  }
  function removeRow() {
    const last = rows - 1;
    const work = board.columns.some((col) => col.questions[last] && hasContent(col.questions[last]));
    if (confirmLoss(work, "Remove the bottom row? Some of its squares have clues.")) dispatch({ type: "removeRow", round });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Round toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="round-name" className="text-[15px] font-semibold text-muted">
            Round name
          </label>
          <input
            id="round-name"
            value={board.name}
            placeholder={`Round ${round + 1}`}
            onChange={(e) => dispatch({ type: "renameRound", round, name: e.target.value })}
            className={`${inputClass} h-10 w-48 py-0 text-[16px]`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <SmallButton onClick={() => dispatch({ type: "addColumn", round })}>
            <PlusIcon /> Category
          </SmallButton>
          <SmallButton onClick={() => dispatch({ type: "addRow", round })}>
            <PlusIcon /> Row
          </SmallButton>
          <SmallButton onClick={removeRow} disabled={!canRemoveRow(draft, round)} title="Remove the bottom row">
            Remove bottom row
          </SmallButton>
          <SmallButton variant="danger" onClick={removeRound} disabled={!canRemoveRound(draft)}>
            Remove round
          </SmallButton>
        </div>
      </div>

      {/* The board */}
      <div className="overflow-x-auto pb-2">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(170px, 1fr))`, minWidth: columns * 178 }}>
          {board.columns.map((col, column) => (
            <div key={`h${column}`} className="flex flex-col gap-1.5 rounded-[10px] bg-tile p-2">
              <label htmlFor={`topic-${round}-${column}`} className="sr-only">
                Category {column + 1} name
              </label>
              <input
                id={`topic-${round}-${column}`}
                value={col.topic}
                placeholder={`Category ${column + 1}`}
                onChange={(e) => dispatch({ type: "renameTopic", round, column, topic: e.target.value })}
                className="h-10 w-full rounded-md border border-transparent bg-transparent px-1.5 text-center font-display text-[16px] font-bold uppercase tracking-[0.03em] text-text outline-none placeholder:text-[#b9c3ff]/70 hover:border-white/20 focus:border-accent focus:bg-ink/30"
              />
              <div className="flex justify-center gap-1">
                <IconButton label="Move left" disabled={column === 0} onClick={() => dispatch({ type: "moveColumn", round, column, direction: -1 })} className="text-[#d6dcff]">
                  <LeftIcon />
                </IconButton>
                <IconButton
                  label="Move right"
                  disabled={column === columns - 1}
                  onClick={() => dispatch({ type: "moveColumn", round, column, direction: 1 })}
                  className="text-[#d6dcff]"
                >
                  <RightIcon />
                </IconButton>
                <IconButton label="Remove category" disabled={!canRemoveColumn(draft, round)} onClick={() => removeColumn(column)} className="text-[#d6dcff]">
                  <CloseIcon />
                </IconButton>
              </div>
            </div>
          ))}

          {Array.from({ length: rows }, (_, row) =>
            board.columns.map((col, column) => {
              const clue = col.questions[row];
              if (!clue) return <div key={`${row}-${column}`} />;
              const selected = openClue?.round === round && openClue.column === column && openClue.row === row;
              return (
                <ClueCell
                  key={`${row}-${column}`}
                  clue={clue}
                  label={`${col.topic || `Category ${column + 1}`}, ${clue.value}`}
                  selected={selected}
                  onClick={() => onOpenClue({ round, column, row })}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}

function ClueCell({ clue, label, selected, onClick }: { clue: Clue; label: string; selected: boolean; onClick: () => void }) {
  const ring = selected ? "outline-2 outline-accent outline-offset-1" : "";
  const filled = clue.question.trim() !== "" || clue.answer.trim() !== "";
  const badges = [clue.questionMedia?.type, clue.answerMedia && `answer ${clue.answerMedia.type}`].filter(Boolean) as string[];

  if (!filled && badges.length === 0) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${label}: empty, add a clue`}
        className={`flex h-[124px] flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-line text-[15px] text-muted hover:cursor-pointer hover:border-accent hover:text-text ${ring}`}
      >
        <span className="font-display text-[18px] font-bold">{clue.value || "?"}</span>
        Add clue
      </button>
    );
  }
  const half = filled && (clue.question.trim() === "" || clue.answer.trim() === "");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${clue.question || "no clue yet"}`}
      className={`flex h-[124px] flex-col gap-1.5 rounded-[10px] border bg-surface px-3 py-2.5 text-left hover:cursor-pointer hover:bg-surface-2 ${
        half ? "border-accent/70" : "border-line"
      } ${ring}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-display text-[18px] font-bold text-accent">{clue.value || "?"}</span>
        <span className="truncate text-[12px] font-semibold uppercase tracking-[0.04em] text-[#5ec8f2]">{badges.join(" · ")}</span>
      </span>
      <span className="line-clamp-2 text-[15px] leading-snug text-[#d6dcff]">{clue.question || <em className="text-muted">No clue yet</em>}</span>
      <span className="mt-auto truncate text-[14px] text-good">{clue.answer || <em className="text-accent">No answer yet</em>}</span>
    </button>
  );
}
