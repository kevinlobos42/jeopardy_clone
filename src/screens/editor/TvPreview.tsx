import { useEffect, useMemo, useRef, useState } from "react";
import type { Draft } from "../../editor/draft.ts";
import { previewLobby, previewSteps, stepLabel } from "../../editor/preview.ts";
import { DisplayGame } from "../display/DisplayGame.tsx";
import { CloseIcon, IconButton, LeftIcon, RightIcon, TvIcon } from "./editorUi.tsx";

export function TvPreview({ draft, startAt, onClose }: { draft: Draft; startAt: number; onClose: () => void }) {
  const steps = useMemo(() => previewSteps(draft), [draft]);
  const [index, setIndex] = useState(() => Math.min(startAt, Math.max(0, steps.length - 1)));
  const box = useRef<HTMLDivElement>(null);
  const step = steps[index];
  const lobby = useMemo(() => (step ? previewLobby(draft, step) : null), [draft, step]);

  const go = (delta: number) => setIndex((i) => Math.min(steps.length - 1, Math.max(0, i + delta)));

  function toggleFullScreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen().catch(() => {});
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "f" || e.key === "F") toggleFullScreen();
      // In full screen the browser uses Esc to leave full screen; outside it, Esc closes.
      else if (e.key === "Escape" && !document.fullscreenElement) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length, onClose]);

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label="Preview on TV" className="fixed inset-0 z-50 overflow-auto bg-ink">
      {lobby ? (
        <DisplayGame lobby={lobby} clockOffset={0} soundButton={null} send={() => {}} />
      ) : (
        <div className="flex min-h-dvh items-center justify-center text-2xl text-muted">Nothing to preview yet. Fill in a clue or the final round.</div>
      )}

      {/* Controls float over the top of the TV picture (the scores sit at the bottom); faded until you hover them. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex justify-center p-3 opacity-40 transition-opacity hover:opacity-100 focus-within:opacity-100">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line bg-surface/95 px-3 py-2 text-text shadow-[0_10px_40px_rgba(0,0,0,0.45)]">
          <IconButton label="Previous screen (←)" disabled={index === 0} onClick={() => go(-1)} className="size-10">
            <LeftIcon />
          </IconButton>
          <span className="min-w-[260px] max-w-[46vw] truncate px-1 text-center text-[15px]" aria-live="polite">
            {step ? stepLabel(draft, step) : "Preview"}
            <span className="ml-2 text-muted">
              {steps.length ? index + 1 : 0}/{steps.length}
            </span>
          </span>
          <IconButton label="Next screen (→)" disabled={index >= steps.length - 1} onClick={() => go(1)} className="size-10">
            <RightIcon />
          </IconButton>
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <IconButton label="Full screen (F)" onClick={toggleFullScreen} className="size-10">
            <TvIcon />
          </IconButton>
          <IconButton label="Close preview (Esc)" onClick={onClose} className="size-10">
            <CloseIcon />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
