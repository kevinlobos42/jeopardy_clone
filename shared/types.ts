/**
 * Shapes that both the browser and the server share.
 */
import type { GameView } from "./game.ts";

export type Role = "host" | "player" | "display";

/** The roles someone can pick for themselves after joining. */
export type ChosenRole = Exclude<Role, "host">;

export interface TeamView {
  id: string;
  name: string;
  color: string;
  memberIds: string[];
}

export const TEAM_COLORS = ["#5ec8f2", "#c79bff", "#7ee0a1", "#ff8a7a", "#f5b83d", "#8fa8ff", "#ffd27a", "#66e0d0"] as const;
export type TeamColor = (typeof TEAM_COLORS)[number];

export interface PlayerView {
  id: string;
  name: string;
  teamId: string | null;
  connected: boolean;
}

export interface YouView {
  id: string;
  role: Role | null;
  teamId: string | null;
}

export interface LobbyView {
  code: string;
  hostConnected: boolean;
  teams: TeamView[];
  players: PlayerView[];
  displayCount: number;
  you: YouView;
  game: GameView;
}

export interface CreateRoomResponse {
  code: string;
  hostKey: string;
}

export const NAME_MAX = 20;
export const TEAM_NAME_MAX = 24;

export function nameKey(name: string): string {
  return name.trim().toLowerCase();
}

export const STORAGE_KEY = "jeopardy-clone:session";
export interface StoredSession {
  code: string;
  key: string;
}
