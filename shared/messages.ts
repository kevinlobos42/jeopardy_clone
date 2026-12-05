/**
 * Every message that travels over the WebSocket, both directions.
 *
 * Client → server messages are described with Zod, because the server
 * must CHECK them (never trust what a browser sends). Server → client
 * messages are plain types, because the browser trusts the server.
 */
import { z } from "zod";
import { NAME_MAX, TEAM_COLORS, TEAM_NAME_MAX } from "./types.ts";
import { SETTING_LIMITS } from "./game.ts";
import type { LobbyView } from "./types.ts";

// ---------- Client → server ----------

const personName = z.string().trim().min(1).max(NAME_MAX);
const teamName = z.string().trim().min(1).max(TEAM_NAME_MAX);
const seconds = (limits: { min: number; max: number }) => z.number().int().min(limits.min).max(limits.max);

export const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoin"), key: z.string().min(1) }),
  z.object({ type: z.literal("join"), name: personName }),
  z.object({ type: z.literal("chooseRole"), role: z.enum(["player", "display"]) }),
  z.object({ type: z.literal("pickTeam"), teamId: z.string().min(1) }),
  z.object({ type: z.literal("createTeam"), name: teamName, color: z.enum(TEAM_COLORS) }),

  // ----- Game (host) -----
  z.object({ type: z.literal("loadClues"), text: z.string().min(1).max(500_000) }),
  z.object({
    type: z.literal("updateSettings"),
    settings: z.object({
      buzzSeconds: seconds(SETTING_LIMITS.buzzSeconds),
      answerSeconds: seconds(SETTING_LIMITS.answerSeconds),
      finalSeconds: seconds(SETTING_LIMITS.finalSeconds),
    }),
  }),
  z.object({ type: z.literal("startGame") }),
  z.object({ type: z.literal("pickClue"), column: z.number().int().min(0), row: z.number().int().min(0) }),
  z.object({ type: z.literal("judge"), correct: z.boolean() }),
  z.object({ type: z.literal("reveal") }),
  z.object({ type: z.literal("continue") }),
  z.object({ type: z.literal("endRound") }),
  z.object({ type: z.literal("adjustScore"), teamId: z.string().min(1), amount: z.number().int().min(-100_000).max(100_000) }),
  z.object({ type: z.literal("showFinalClue") }),
  z.object({ type: z.literal("closeFinal") }),
  z.object({ type: z.literal("judgeFinal"), teamId: z.string().min(1), correct: z.boolean() }),
  z.object({ type: z.literal("finishGame") }),
  z.object({ type: z.literal("mediaFinished") }),

  // ----- Game (players) -----
  z.object({ type: z.literal("buzz") }),
  z.object({ type: z.literal("finalWager"), amount: z.number().int().min(0).max(10_000_000) }),
  z.object({ type: z.literal("finalAnswer"), text: z.string().max(200) }),

]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

export function parseClientMessage(raw: string): ClientMessage | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = ClientMessageSchema.safeParse(data);
  return result.success ? result.data : null;
}

// ---------- Server → client ----------

export type ErrorCode =
  | "BAD_MESSAGE" // couldn't understand what was sent
  | "ROOM_NOT_FOUND"
  | "BAD_KEY"
  | "NOT_HOST"
  | "NAME_TAKEN"
  | "TEAM_NAME_TAKEN"
  | "TEAM_COLOR_TAKEN"
  | "INVALID_NAME"
  | "TEAM_NOT_FOUND"
  | "ALREADY_ON_TEAM"
  | "ROLE_ALREADY_CHOSEN"
  | "NOT_ALLOWED" 
  | "WRONG_PHASE" 
  | "BAD_CLUE_FILE"
  | "CLUE_NOT_AVAILABLE"
  | "NO_TEAMS";

export type ServerMessage =
  | { type: "welcome"; key: string; id: string }
  | { type: "lobby"; lobby: LobbyView }
  | { type: "error"; code: ErrorCode; message: string }
  | { type: "clueFileErrors"; errors: string[] };

export function encode(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

export type ExtractedMessage<T extends ClientMessage["type"]> = Extract<ClientMessage, {type: T}> 
