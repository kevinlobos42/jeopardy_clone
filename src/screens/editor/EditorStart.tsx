import { useRef, useState, type DragEvent } from "react";
import { PlusIcon, UploadIcon } from "./editorUi.tsx";

export function EditorStart({
  onNew,
  onOpen,
  error,
}: {
  onNew: () => void;
  onOpen: (file: File) => void;
  error: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function drop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onOpen(file);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-ink text-text">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-4 md:px-10">
        <span className="font-display text-2xl font-bold">Board editor</span>
        <a href="/" className="text-[16px] font-semibold text-accent hover:underline">
          Host a game instead
        </a>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-9 px-6 py-12 md:px-10 md:py-16">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="m-0 font-display text-4xl font-bold tracking-tight md:text-[40px]">Build a game board</h1>
        </div>

        <div className="flex flex-wrap gap-5">
          <section aria-labelledby="new-h" className="flex min-w-[280px] flex-1 flex-col gap-4 rounded-[20px] border border-line bg-surface p-7">
            <div className="flex gap-5 items-center">
              <span aria-hidden="true" className="flex size-13 items-center justify-center rounded-[14px] bg-surface-2 text-accent">
                <PlusIcon />
              </span>
              <h2 id="new-h" className="m-0 font-display text-2xl font-bold">
                New game
              </h2>
            </div>
            <button
              type="button"
              onClick={onNew}
              className="mt-auto h-14 rounded-[14px] bg-accent text-[16px] font-bold text-ink hover:cursor-pointer hover:brightness-105"
            >
              Start a new game
            </button>
          </section>

          <section aria-labelledby="open-h" className="flex min-w-[280px] flex-1 flex-col gap-4 rounded-[20px] border border-line bg-surface p-7">
            <div className="flex gap-5 items-center">
              <span aria-hidden="true" className="flex size-13 items-center justify-center rounded-[14px] bg-surface-2 text-[#5ec8f2]">
                <UploadIcon />
              </span>
              <h2 id="open-h" className="m-0 font-display text-2xl font-bold">
                Edit an existing game file
              </h2>
            </div>
            <input
              ref={input}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              aria-label="Choose a game file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onOpen(file);
                e.target.value = ""; // so picking the same file again still fires
              }}
            />
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
              className={`mt-auto flex min-h-20 flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed text-[16px] font-semibold hover:cursor-pointer ${
                dragging ? "border-accent bg-accent/10" : "border-line hover:border-muted"
              }`}
            >
              Drop your game file here
              <span className="text-[15px] font-normal text-muted">or click to choose one</span>
            </button>
            {error && (
              <p role="alert" className="m-0 text-[15px] text-bad">
                {error}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
