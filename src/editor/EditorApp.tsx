import { useCallback, useEffect, useState, type ReactNode } from "react";
import { isPlayable } from "../../shared/clueFile.ts";
import type { CluePosition } from "../../shared/game.ts";
import { ClueEditor } from "../screens/editor/ClueEditor.tsx";
import { EditorCheck } from "../screens/editor/EditorCheck.tsx";
import { EditorGrid } from "../screens/editor/EditorGrid.tsx";
import { EditorStart } from "../screens/editor/EditorStart.tsx";
import { DownloadIcon, LeftIcon, PlusIcon, SmallButton, TvIcon } from "../screens/editor/editorUi.tsx";
import { FinalEditor } from "../screens/editor/FinalEditor.tsx";
import { TvPreview } from "../screens/editor/TvPreview.tsx";
import { UseDesktop } from "../screens/editor/UseDesktop.tsx";
import type { CheckTarget } from "./checks.ts";
import { newDraft, type Draft } from "./draft.ts";
import { downloadDraft, openGameFile } from "./fileIO.ts";
import { previewSteps, startingStep } from "./preview.ts";
import { clueAt, useDraft } from "./useDraft.ts";

type View = { kind: "round"; round: number } | { kind: "final" } | { kind: "check" };

const firstView = (draft: Draft): View => (draft.boards.length > 0 ? { kind: "round", round: 0 } : { kind: "final" });

export function EditorApp() {
  return (
    <>
      <div className="md:hidden">
        <UseDesktop />
      </div>
      <div className="hidden md:contents">
        <Editor />
      </div>
    </>
  );
}

function Editor() {
  const { draft, dirty, dispatch } = useDraft();
  const [started, setStarted] = useState(false);
  const [view, setView] = useState<View>({ kind: "round", round: 0 });
  const [openClue, setOpenClue] = useState<CluePosition | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [openError, setOpenError] = useState<string | null>(null);
  const [previewAt, setPreviewAt] = useState<number | null>(null);

  function begin(next: Draft, fileNotes: string[]) {
    dispatch({ type: "load", draft: next });
    setNotes(fileNotes);
    setView(firstView(next));
    setOpenClue(null);
    setOpenError(null);
    setStarted(true);
  }

  async function openFile(file: File) {
    const result = await openGameFile(file);
    if (result.ok) begin(result.draft, result.notes);
    else setOpenError(result.error);
  }

  function backToStart() {
    if (dirty && !window.confirm("You have changes that haven't been downloaded. Leave anyway?")) return;
    setStarted(false);
    setOpenClue(null);
  }

  function save() {
    downloadDraft(draft);
    dispatch({ type: "markSaved" });
  }

  // A round or square can disappear (removed), so check the stored view and
  // open square against the draft on every render and fall back if needed.
  const shown: View =
    view.kind === "round" && !draft.boards[view.round]
      ? draft.boards.length > 0
        ? { kind: "round", round: draft.boards.length - 1 }
        : { kind: "final" }
      : view;
  const shownClue = openClue && shown.kind === "round" && shown.round === openClue.round && clueAt(draft, openClue) ? openClue : null;

  const jump = useCallback(
    (target: CheckTarget) => {
      if (target.kind === "title") {
        setView(firstView(draft));
        requestAnimationFrame(() => document.getElementById("editor-title")?.focus());
      } else if (target.kind === "final") {
        setView({ kind: "final" });
      } else {
        setView({ kind: "round", round: target.round });
        if (target.column !== undefined && target.row !== undefined) {
          setOpenClue({ round: target.round, column: target.column, row: target.row });
        } else if (target.column !== undefined) {
          requestAnimationFrame(() => document.getElementById(`topic-${target.round}-${target.column}`)?.focus());
        }
      }
    },
    [draft],
  );

  // Closing or refreshing the tab with unsaved changes: the browser asks first.
  useEffect(() => {
    if (!started || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ""; // older browsers need this to show the prompt
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [started, dirty]);

  const closeClue = useCallback(() => setOpenClue(null), []);
  const closePreview = useCallback(() => setPreviewAt(null), []);

  function openPreview() {
    const from =
      shown.kind === "round" ? { round: shown.round, clue: shownClue } : shown.kind === "final" ? { final: true } : {};
    setPreviewAt(startingStep(previewSteps(draft), from));
  }

  if (!started) {
    return <EditorStart onNew={() => begin(newDraft(), [])} onOpen={openFile} error={openError} />;
  }

  return (
    <div className={`flex min-h-dvh flex-col bg-ink text-text ${shownClue ? "lg:pr-[500px]" : ""}`}>
      {/* Header: title, unsaved state, actions */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={backToStart}
            aria-label="Back to start"
            title="Back to start"
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] text-muted hover:cursor-pointer hover:bg-surface hover:text-text"
          >
            <LeftIcon />
          </button>
          <label htmlFor="editor-title" className="sr-only">
            Game title
          </label>
          <input
            id="editor-title"
            value={draft.title}
            placeholder="Game title"
            onChange={(e) => dispatch({ type: "setTitle", title: e.target.value })}
            className="h-10 w-[min(360px,50vw)] min-w-0 rounded-[10px] border border-transparent bg-transparent px-2.5 font-display text-[22px] font-bold text-text outline-none placeholder:text-[#7f88bd] hover:border-line focus:border-accent"
          />
          <span className={`flex shrink-0 items-center gap-1.5 text-[13px] ${dirty ? "text-accent" : "text-good"}`} aria-live="polite">
            <span aria-hidden="true" className={`size-2 rounded-full ${dirty ? "bg-accent" : "bg-good"}`} />
            {dirty ? "Unsaved changes" : "Saved"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <SmallButton onClick={save} title="Download the game file as it is now">
            <DownloadIcon /> Save progress
          </SmallButton>
          <SmallButton onClick={openPreview} title="See this game the way the TV will show it">
            <TvIcon /> Preview on TV
          </SmallButton>
          <SmallButton variant="primary" onClick={() => setView({ kind: "check" })}>
            Check &amp; download
          </SmallButton>
        </div>
      </header>

      {/* Tabs: rounds, final, add round */}
      <nav aria-label="Rounds" className="flex flex-wrap items-center gap-1 border-b border-line px-6 md:px-8">
        {draft.boards.map((board, round) => {
          const clues = board.columns.flatMap((c) => c.questions);
          const filled = clues.filter(isPlayable).length;
          const current = shown.kind === "round" && shown.round === round;
          return (
            <Tab key={round} current={current} onClick={() => setView({ kind: "round", round })}>
              {board.name || `Round ${round + 1}`}
              <span className={`text-[12px] ${filled < clues.length ? "text-accent" : "text-muted"}`}>
                {filled}/{clues.length}
              </span>
            </Tab>
          );
        })}
        <Tab current={shown.kind === "final"} onClick={() => setView({ kind: "final" })}>
          {draft.final ? "Final round" : <span className="text-muted">+ Final round</span>}
        </Tab>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "addRound" });
            setView({ kind: "round", round: draft.boards.length });
          }}
          className="inline-flex h-12 items-center gap-1.5 px-3 text-[14px] text-muted hover:cursor-pointer hover:text-text"
        >
          <PlusIcon /> Add round
        </button>
        {shown.kind === "check" && <Tab current>Check &amp; download</Tab>}
      </nav>

      {notes.length > 0 && (
        <div role="status" className="mx-6 mt-4 flex items-start gap-3 rounded-[14px] border border-accent/35 bg-accent/[0.08] px-4 py-3 text-[14px] md:mx-8">
          <div className="flex flex-1 flex-col gap-1">
            <strong>We fixed a few things so this file would open:</strong>
            <ul className="m-0 flex flex-col gap-0.5 pl-5 text-muted">
              {notes.slice(0, 6).map((note) => (
                <li key={note}>{note}</li>
              ))}
              {notes.length > 6 && <li>…and {notes.length - 6} more</li>}
            </ul>
          </div>
          <button type="button" onClick={() => setNotes([])} className="shrink-0 text-[14px] font-semibold text-accent hover:cursor-pointer hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 px-6 py-5 md:px-8">
        {shown.kind === "round" && <EditorGrid draft={draft} round={shown.round} openClue={shownClue} dispatch={dispatch} onOpenClue={setOpenClue} />}
        {shown.kind === "final" && <FinalEditor draft={draft} dispatch={dispatch} />}
        {shown.kind === "check" && <EditorCheck draft={draft} onJump={jump} onDownload={save} />}
      </main>

      {previewAt !== null && <TvPreview draft={draft} startAt={previewAt} onClose={closePreview} />}
      {shownClue && previewAt === null && <ClueEditor draft={draft} position={shownClue} dispatch={dispatch} onMove={setOpenClue} onClose={closeClue} />}
    </div>
  );
}

function Tab({ current, onClick, children }: { current: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={`-mb-px inline-flex h-12 items-center gap-2 border-b-[3px] px-4 text-[15px] hover:cursor-pointer ${
        current ? "border-accent font-semibold text-text" : "border-transparent text-muted hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}
