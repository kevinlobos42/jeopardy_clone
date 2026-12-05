import { useCallback, useEffect, useMemo, useState } from "react";
import { isPlayable } from "../../../shared/clueFile.ts";
import { checkDraft, checkDraftMedia, type CheckItem, type CheckTarget } from "../../editor/checks.ts";
import type { Draft } from "../../editor/draft.ts";
import { fileNameFor } from "../../editor/fileIO.ts";
import { DownloadIcon, SmallButton } from "./editorUi.tsx";

const LOOK = {
  mustFix: { icon: "×", color: "text-bad", bg: "bg-bad/15", border: "border-bad/70", label: "Must fix" },
  warning: { icon: "!", color: "text-accent", bg: "bg-accent/15", border: "border-line", label: "Warning" },
  ok: { icon: "✓", color: "text-good", bg: "bg-good/15", border: "border-line", label: "OK" },
} as const;

export function EditorCheck({
  draft,
  onJump,
  onDownload,
}: {
  draft: Draft;
  onJump: (target: CheckTarget) => void;
  onDownload: () => void;
}) {
  const items = useMemo(() => checkDraft(draft), [draft]);
  const [mediaItems, setMediaItems] = useState<CheckItem[] | null>(null);
  const [checking, setChecking] = useState(false);

  const runMediaCheck = useCallback(() => {
    setChecking(true);
    checkDraftMedia(draft).then((result) => {
      setMediaItems(result);
      setChecking(false);
    });
  }, [draft]);

  // Load the links once when the screen opens. (Not on every keystroke: that's what "Check again" is for.)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(runMediaCheck, []);

  const all = [...items, ...(mediaItems ?? [])].sort((a, b) => order(a) - order(b));
  const mustFix = all.filter((i) => i.level === "mustFix").length;

  const clues = draft.boards.flatMap((b) => b.columns.flatMap((c) => c.questions));
  const filled = clues.filter(isPlayable).length;
  const files =
    clues.reduce((n, q) => n + (q.questionMedia ? 1 : 0) + (q.answerMedia ? 1 : 0), 0) +
    (draft.final?.questionMedia ? 1 : 0) +
    (draft.final?.answerMedia ? 1 : 0);

  return (
    <div className="flex flex-wrap items-start gap-7">
      <section aria-labelledby="check-h" className="flex min-w-[320px] flex-[1_1_560px] flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <h2 id="check-h" className="m-0 font-display text-[30px] font-bold tracking-tight">
              Check your game
            </h2>
            <p className="m-0 text-[16px] text-muted">
              {mustFix === 0 ? "Nothing here breaks the game." : "Must-fix items break the game. You can still download it."}
            </p>
          </div>
          <SmallButton onClick={runMediaCheck} disabled={checking}>
            {checking ? "Checking file links…" : "Check again"}
          </SmallButton>
        </div>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {all.map((item, i) => (
            <CheckRow key={`${item.level}-${item.title}-${i}`} item={item} onJump={onJump} />
          ))}
          {checking && mediaItems === null && <li className="px-4 py-3 text-[15px] text-muted">Checking that file links load…</li>}
        </ul>
      </section>

      <aside aria-labelledby="dl-h" className="flex min-w-[300px] max-w-[440px] flex-[1_1_340px] flex-col gap-4 rounded-[18px] border border-line bg-surface p-6">
        <h2 id="dl-h" className="m-0 font-display text-[22px] font-bold">
          Download &amp; play
        </h2>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[16px]">
          <dt className="text-muted">Rounds</dt>
          <dd className="m-0">
            {draft.boards.length}
            {draft.final ? " + final" : ", no final"}
          </dd>
          <dt className="text-muted">Clues</dt>
          <dd className="m-0">
            {filled} of {clues.length} filled
          </dd>
          <dt className="text-muted">File links</dt>
          <dd className="m-0">{files}</dd>
          <dt className="text-muted">File name</dt>
          <dd className="m-0 break-all">{fileNameFor(draft.title)}</dd>
        </dl>
        <button
          type="button"
          onClick={onDownload}
          className="flex h-13 items-center justify-center gap-2.5 rounded-[14px] bg-accent text-[17px] font-bold text-ink hover:cursor-pointer hover:brightness-105"
        >
          <DownloadIcon /> Download game file
        </button>
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="flex h-11 items-center justify-center rounded-xl border border-line text-[16px] font-semibold text-text hover:bg-surface-2"
        >
          Go host a game
        </a>
        
      </aside>
    </div>
  );
}

function order(item: CheckItem): number {
  return { mustFix: 0, warning: 1, ok: 2 }[item.level];
}

function CheckRow({ item, onJump }: { item: CheckItem; onJump: (target: CheckTarget) => void }) {
  const look = LOOK[item.level];
  const body = (
    <>
      <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-full font-bold ${look.bg} ${look.color}`}>
        {look.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold">
          <span className="sr-only">{look.label}: </span>
          {item.title}
        </span>
        {item.detail && <span className="text-[15px] text-muted">{item.detail}</span>}
      </span>
    </>
  );
  const box = `flex w-full items-center gap-3.5 rounded-[14px] border bg-surface px-4 py-3.5 text-left ${look.border}`;
  if (!item.target) return <li className={box}>{body}</li>;
  const target = item.target;
  return (
    <li>
      <button type="button" onClick={() => onJump(target)} className={`${box} hover:cursor-pointer hover:bg-surface-2`}>
        {body}
        <span className="shrink-0 rounded-lg bg-surface-2 px-3 py-1.5 text-[14px] font-semibold">{item.level === "ok" ? "View" : "Fix"}</span>
      </button>
    </li>
  );
}
