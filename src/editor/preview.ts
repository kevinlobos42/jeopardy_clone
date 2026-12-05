import { isTimedMedia, type Clue } from "../../shared/clueFile.ts";
import type { CluePosition } from "../../shared/game.ts";
import type { LobbyView, TeamView } from "../../shared/types.ts";
import { buildGameView } from "../../worker/game.ts";
import { emptyRoomState, type Person, type RoomState } from "../../worker/roomState.ts";
import type { Draft } from "./draft.ts";

export type PreviewStep =
  | { kind: "board"; round: number }
  | { kind: "clue"; position: CluePosition }
  | { kind: "reveal"; position: CluePosition }
  | { kind: "finalWager" }
  | { kind: "finalClue" };

const hasContent = (q: Clue) => q.question.trim() !== "" || q.answer.trim() !== "" || !!q.questionMedia || !!q.answerMedia;

export function previewSteps(draft: Draft): PreviewStep[] {
  const steps: PreviewStep[] = [];
  draft.boards.forEach((board, round) => {
    steps.push({ kind: "board", round });
    board.columns.forEach((col, column) =>
      col.questions.forEach((q, row) => {
        if (!hasContent(q)) return;
        steps.push({ kind: "clue", position: { round, column, row } });
        steps.push({ kind: "reveal", position: { round, column, row } });
      }),
    );
  });
  if (draft.final) steps.push({ kind: "finalWager" }, { kind: "finalClue" });
  return steps;
}

export function stepLabel(draft: Draft, step: PreviewStep): string {
  const roundName = (round: number) => draft.boards[round]?.name || `Round ${round + 1}`;
  switch (step.kind) {
    case "board":
      return `${roundName(step.round)} · Board`;
    case "clue":
    case "reveal": {
      const p = step.position;
      const col = draft.boards[p.round]?.columns[p.column];
      const value = col?.questions[p.row]?.value ?? "";
      return `${roundName(p.round)} › ${col?.topic || `Category ${p.column + 1}`} · ${value} · ${step.kind === "clue" ? "Clue" : "Answer"}`;
    }
    case "finalWager":
      return "Final round · Category and wagers";
    case "finalClue":
      return "Final round · Clue";
  }
}

const sameSpot = (a: CluePosition, b: CluePosition) => a.round === b.round && a.column === b.column && a.row === b.row;

export function startingStep(steps: PreviewStep[], from: { round?: number; clue?: CluePosition | null; final?: boolean }): number {
  const { clue, round, final } = from;
  let index = -1;
  if (clue) index = steps.findIndex((s) => s.kind === "clue" && sameSpot(s.position, clue));
  if (index < 0 && round !== undefined) index = steps.findIndex((s) => s.kind === "board" && s.round === round);
  if (index < 0 && final) index = steps.findIndex((s) => s.kind === "finalWager");
  return Math.max(0, index);
}

// ---------- The pretend room ----------
const TEAMS: TeamView[] = [
  { id: "preview-a", name: "Team A", color: "#5ec8f2", memberIds: [] },
  { id: "preview-b", name: "Team B", color: "#c79bff", memberIds: [] },
];

const VIEWER: Person = { id: "preview-tv", key: "", name: "TV", role: "display", teamId: null };

export function previewLobby(draft: Draft, step: PreviewStep, now = Date.now()): LobbyView {
  const state: RoomState = emptyRoomState();
  state.claimed = true;
  state.people[VIEWER.id] = VIEWER;
  for (const t of TEAMS) state.teams[t.id] = { id: t.id, name: t.name, color: t.color };

  const game = state.game;
  game.clues = draft;

  switch (step.kind) {
    case "board":
      game.phase = "board";
      game.roundIndex = step.round;
      break;
    case "clue":
    case "reveal": {
      const clue = draft.boards[step.position.round]?.columns[step.position.column]?.questions[step.position.row];
      // Audio/video clues play first, as on the TV; the buzz timer starts when they end.
      const waitForMedia = step.kind === "clue" && isTimedMedia(clue?.questionMedia);
      game.phase = step.kind;
      game.roundIndex = step.position.round;
      game.current = {
        position: step.position,
        buzzedTeamId: null,
        buzzedPersonId: null,
        lockedOutTeamIds: [],
        // The buzz timer runs from when the clue appears, like in a game (default 8 s).
        buzzDeadline: step.kind === "clue" && !waitForMedia ? now + game.settings.buzzSeconds * 1000 : null,
        answerDeadline: null,
        buzzExpired: false,
        answerExpired: false,
        waitingForMedia: waitForMedia,
      };
      break;
    }
    case "finalWager":
    case "finalClue":
      game.phase = step.kind;
      game.roundIndex = Math.max(0, draft.boards.length - 1);
      game.final.waitingForMedia = step.kind === "finalClue" && isTimedMedia(draft.final?.questionMedia);
      break;
  }

  return {
    code: "PREVIEW",
    hostConnected: true,
    teams: TEAMS,
    players: [],
    displayCount: 1,
    you: { id: VIEWER.id, role: "display", teamId: null },
    game: buildGameView(state, VIEWER, now),
  };
}
