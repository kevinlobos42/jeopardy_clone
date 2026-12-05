import type { Role } from "../shared/types.ts"
import type { ClueFile } from "../shared/clueFile.ts"
import { DEFAULT_SETTINGS, type CluePosition, type GameSettings, type Phase, type SoundKind } from "../shared/game.ts"

export type RoomState = {
    claimed: boolean
    hostId: string | null
    people: Record<string, Person>
    teams: Record<string, Team>
    game: GameState
}

export type ConnectionData = {
    personId: string
}

export type Person = {
    id: string
    key: string
    name: string
    role: Role | null
    teamId: string | null
}

export type Team = {
    id: string
    name: string
    color: string
}

export type ClueKey = string

export type ClueResult = {
    clueKey: ClueKey
    teamId: string
    correct: boolean
    points: number
}

export type CurrentClue = {
    position: CluePosition
    buzzedTeamId: string | null
    buzzedPersonId: string | null
    lockedOutTeamIds: string[]
    buzzDeadline: number | null
    answerDeadline: number | null
    buzzExpired: boolean
    answerExpired: boolean
    waitingForMedia: boolean
}

export type FinalState = {
    wagers: Record<string, number>
    answers: Record<string, string>
    deadline: number | null
    expired: boolean
    waitingForMedia: boolean
    judged: Record<string, boolean>
}

export type GameState = {
    phase: Phase
    clues: ClueFile | null
    settings: GameSettings
    roundIndex: number
    usedClues: ClueKey[]
    pickingTeamId: string | null
    scores: Record<string, number>
    history: ClueResult[]
    current: CurrentClue | null
    final: FinalState
    lastClueValue: number
    soundSeq: number
    soundKind: SoundKind
}

export function emptyFinalState(): FinalState {
    return { wagers: {}, answers: {}, deadline: null, expired: false, waitingForMedia: false, judged: {} }
}

export function emptyRoomState(): RoomState{
    const room: RoomState = {
        claimed: false,
        hostId: null,
        people: {},
        teams: {},
        game: {
            phase: "lobby",
            clues: null,
            settings: { ...DEFAULT_SETTINGS },
            roundIndex: 0,
            usedClues: [],
            pickingTeamId: null,
            scores: {},
            history: [],
            current: null,
            final: emptyFinalState(),
            lastClueValue: 100,
            soundSeq: 0,
            soundKind: "none",
        },
    }
    return room
}
