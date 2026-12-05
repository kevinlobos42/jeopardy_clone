import type { Draft } from "./draft.ts";
import { readDraft, type ReadDraftResult } from "./readDraft.ts";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function openGameFile(file: File): Promise<ReadDraftResult> {
  if (/\.zip$/i.test(file.name)) {
    return { ok: false, error: "Zip game files (with uploaded pictures and clips) aren't supported yet. Open the .json file." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "That file is too big to be a game file" };
  }
  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: "Couldn't read that file" };
  }
  return readDraft(text);
}

export function downloadDraft(draft: Draft): void {
  const json = JSON.stringify(draft, null, 2) + "\n";
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileNameFor(draft.title);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function fileNameFor(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // é → e
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "game"}.json`;
}
