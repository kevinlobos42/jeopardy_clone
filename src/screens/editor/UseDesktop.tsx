import { Monitor } from "lucide-react";
import { useState } from "react";

export function UseDesktop() {
  const link = `${window.location.host}/editor`;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/editor`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the link is on screen to copy by hand.
    }
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center gap-6 bg-ink px-6 py-12 text-text">
      <span aria-hidden="true" className="flex size-16 items-center justify-center self-center rounded-2xl bg-surface-2 text-accent">
        <Monitor size={32} />
      </span>
      <div className="flex flex-col gap-3 text-center">
        <h1 className="m-0 font-display text-[28px] font-bold leading-tight">The board editor needs a bigger screen</h1>
        <p className="m-0 text-[16px] leading-relaxed text-muted">Open this page on a computer or a tablet:</p>
      </div>
      <div className="flex items-center gap-2 rounded-[14px] border border-line bg-surface p-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-[16px] font-semibold">{link}</span>
        <button
          type="button"
          onClick={copy}
          className="h-11 shrink-0 rounded-[10px] bg-accent px-4 text-[15px] font-bold text-ink hover:cursor-pointer"
          aria-live="polite"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <a href="/" className="self-center text-[16px] font-semibold text-accent hover:underline">
        Back to menu
      </a>
    </main>
  );
}
