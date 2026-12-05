import { z } from "zod";

export const CLUE_FILE_VERSION = 1;

export const MediaSchema = z.object({
  type: z.enum(["image", "audio", "video"]),
  src: z
    .string()
    .trim()
    .min(1, "A media file needs a src")
    .refine((s) => s.startsWith("/") || /^https?:\/\//.test(s), "src must start with / (a file in public) or http(s)://"),
});

const ClueSchema = z.object({
  question: z.string(),
  answer: z.string(),
  value: z.number().int().positive(),
  dailyDouble: z.boolean().optional(),
  questionMedia: MediaSchema.optional(),
  answerMedia: MediaSchema.optional(),
});

const ColumnSchema = z.object({
  topic: z.string().trim().min(1, "Every column needs a topic"),
  questions: z.array(ClueSchema).min(1, "Every column needs at least one clue"),
});

const BoardSchema = z.object({
  name: z.string().trim().min(1, "Every board needs a name"),
  columns: z.array(ColumnSchema).min(1, "Every board needs at least one column"),
});

const FinalSchema = z.object({
  topic: z.string().trim().min(1, "The final needs a topic"),
  question: z.string().trim().min(1, "The final needs a question"),
  answer: z.string().trim().min(1, "The final needs an answer"),
  questionMedia: MediaSchema.optional(),
  answerMedia: MediaSchema.optional(),
});

export const ClueFileSchema = z
  .object({
    version: z.literal(CLUE_FILE_VERSION),
    title: z.string().trim().min(1, "The file needs a title"),
    boards: z.array(BoardSchema),
    final: FinalSchema.optional(),
  })
  .superRefine((file, ctx) => {
    if (file.boards.length === 0 && !file.final) {
      ctx.addIssue({ code: "custom", path: ["boards"], message: "A game needs at least one round or a final round" });
    }
    const seen = new Set<string>();
    file.boards.forEach((board, i) => {
      const key = board.name.trim().toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({ code: "custom", path: ["boards", i, "name"], message: `Board name "${board.name}" is used twice` });
      }
      seen.add(key);
    });
  });

export type ClueFile = z.infer<typeof ClueFileSchema>;
export type Clue = z.infer<typeof ClueSchema>;
export type Media = z.infer<typeof MediaSchema>;
export type Board = z.infer<typeof BoardSchema>;
export type Column = z.infer<typeof ColumnSchema>;
export type Final = z.infer<typeof FinalSchema>;

export function isTimedMedia(media: Media | undefined): boolean {
  return media?.type === "audio" || media?.type === "video";
}

export function isPlayable(clue: Clue): boolean {
  return clue.question.trim() !== "" && clue.answer.trim() !== "";
}

export type ParseClueFileResult =
  | { ok: true; file: ClueFile }
  | { ok: false; errors: string[] };

export function parseClueFile(text: string): ParseClueFileResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["This file isn't valid JSON"] };
  }
  const result = ClueFileSchema.safeParse(data);
  if (result.success) return { ok: true, file: result.data };
  return {
    ok: false,
    errors: result.error.issues.map((issue) => {
      const where = issue.path
        .map((part, i) => (typeof part === "number" ? `[${part}]` : i === 0 ? String(part) : `.${String(part)}`))
        .join("");
      return where ? `${where}: ${issue.message}` : issue.message;
    }),
  };
}
