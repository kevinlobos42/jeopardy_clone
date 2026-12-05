import { useEffect, useRef } from "react";
import type { CluePosition } from "../../../shared/game.ts";
import { stepPosition, type Draft } from "../../editor/draft.ts";
import { clueAt, type DraftAction } from "../../editor/useDraft.ts";
import { CloseIcon, DownIcon, FieldLabel, IconButton, inputClass, MediaField, SmallButton, UpIcon } from "./editorUi.tsx";

export function ClueEditor({
  draft,
  position,
  dispatch,
  onMove,
  onClose,
}: {
  draft: Draft;
  position: CluePosition;
  dispatch: (action: DraftAction) => void;
  onMove: (position: CluePosition) => void;
  onClose: () => void;
}) {
  const clue = clueAt(draft, position);
  const question = useRef<HTMLTextAreaElement>(null);
  const prev = stepPosition(draft, position, -1);
  const next = stepPosition(draft, position, 1);

  // Moving to another square puts the cursor in its clue box.
  useEffect(() => {
    question.current?.focus();
  }, [position.round, position.column, position.row]);

  // Esc closes the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!clue) return null;
  const board = draft.boards[position.round];
  const topic = board.columns[position.column].topic || `Category ${position.column + 1}`;
  const update = (changes: Parameters<typeof updateAction>[1]) => dispatch(updateAction(position, changes));
  const id = `clue-${position.round}-${position.column}-${position.row}`;

  return (
    <aside
      aria-labelledby="clue-panel-title"
      className="fixed inset-y-0 right-0 z-20 flex w-full max-w-[500px] flex-col border-l border-line bg-surface shadow-[-24px_0_60px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[14px] text-muted">{board.name || `Round ${position.round + 1}`}</span>
          <h2 id="clue-panel-title" className="m-0 truncate font-display text-[22px] font-bold">
            {topic} · <span className="text-accent">{clue.value || "?"}</span>
          </h2>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <IconButton label="Previous square" disabled={!prev} onClick={() => prev && onMove(prev)} className="size-10 bg-surface-2">
            <UpIcon />
          </IconButton>
          <IconButton label="Next square" disabled={!next} onClick={() => next && onMove(next)} className="size-10 bg-surface-2">
            <DownIcon />
          </IconButton>
          <IconButton label="Close (Esc)" onClick={onClose} className="size-10">
            <CloseIcon />
          </IconButton>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor={`${id}-q`}>Clue</FieldLabel>
          <textarea
            ref={question}
            id={`${id}-q`}
            rows={3}
            value={clue.question}
            placeholder="What the TV shows"
            onChange={(e) => update({ question: e.target.value })}
            className={`${inputClass} resize-y text-[17px]`}
          />
        </div>

        <MediaField id={`${id}-qm`} label="Clue file" media={clue.questionMedia} onChange={(m) => update({ questionMedia: m })} />

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor={`${id}-a`}>Answer</FieldLabel>
          <input
            id={`${id}-a`}
            value={clue.answer}
            placeholder="answer"
            onChange={(e) => update({ answer: e.target.value })}
            className={`${inputClass} h-12 py-0 text-[17px]`}
          />
        </div>

        <MediaField id={`${id}-am`} label="Answer file" media={clue.answerMedia} onChange={(m) => update({ answerMedia: m })} />

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor={`${id}-v`}>Value</FieldLabel>
          <input
            id={`${id}-v`}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={clue.value === 0 ? "" : clue.value}
            onChange={(e) => update({ value: e.target.value === "" ? 0 : Number(e.target.value) })}
            className={`${inputClass} h-12 w-40 py-0 font-display text-[18px] font-bold text-accent`}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 border-t border-line px-6 py-4">
        <SmallButton variant="danger" onClick={() => dispatch({ type: "clearClue", position })} className="h-11">
          Clear square
        </SmallButton>
        <div className="flex gap-2.5">
          <SmallButton onClick={onClose} className="h-11 px-5">
            Done
          </SmallButton>
          <SmallButton variant="primary" disabled={!next} onClick={() => next && onMove(next)} className="h-11 px-5">
            Next square
          </SmallButton>
        </div>
      </div>
    </aside>
  );
}

function updateAction(position: CluePosition, changes: Extract<DraftAction, { type: "updateClue" }>["changes"]): DraftAction {
  return { type: "updateClue", position, changes };
}
