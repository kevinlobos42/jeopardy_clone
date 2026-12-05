import { Check, WifiOff } from "lucide-react";
import type { LobbyView } from "../../shared/types.ts";
import { Button, Dot, PhoneScreen, playerCountLabel, RoomPill, teamColor } from "../ui/kit.tsx";

export function PlayerWaiting({ lobby }: { lobby: LobbyView }) {
  const team = lobby.teams.find((t) => t.id === lobby.you.teamId);
  const color = teamColor(lobby, lobby.you.teamId);
  const members = team ? lobby.players.filter((p) => team.memberIds.includes(p.id)) : [];

  return (
    <PhoneScreen className="justify-between">
      <RoomPill code={lobby.code} />

      <div className="flex flex-col items-center gap-7">
        <span className="flex size-22 items-center justify-center rounded-full bg-accent text-ink">
          <Check role="img" aria-label="Joined" size={44} strokeWidth={2.5} />
        </span>
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="m-0 font-display text-4xl font-bold tracking-tight">You're in!</h1>
          <p className="m-0 text-base text-muted">Waiting for the host to start the game.</p>
        </div>

        {team && (
          <div className="w-full rounded-[18px] border border-line" style={{ background: color, color: "var(--color-ink)" }}>
            <div className="flex flex-col gap-3.5 px-5 py-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-[22px] font-bold">{team.name}</span>
                <span className="text-sm opacity-70">{playerCountLabel(members.length)}</span>
              </div>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-base">
                {members.map((p) => (
                  <li key={p.id} className={`flex items-center gap-2.5 ${p.id === lobby.you.id ? "font-semibold" : ""} ${p.connected ? "" : "opacity-55"}`}>
                    <Dot color="var(--color-ink)" size={8} />
                    {p.name}
                    {p.id === lobby.you.id && " (you)"}
                    {!p.connected && <span className="text-sm">offline</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

    </PhoneScreen>
  );
}

export function HostGone({ lobby, onLeave }: { lobby: LobbyView; onLeave: () => void }) {
  return (
    <PhoneScreen className="justify-top gap-24">
      <RoomPill code={lobby.code} />
      <div className="flex flex-col items-center gap-7 text-center">
        <span className="flex size-22 items-center justify-center rounded-full border-2 border-bad bg-surface-2 text-bad">
          <WifiOff role="img" aria-label="Connection lost" size={40} />
        </span>
        <div className="flex flex-col items-center gap-2">
          <h1 className="m-0 font-display text-[34px] font-bold tracking-tight">Host disconnected</h1>
        </div>
      </div>
      <Button variant="ghost" className="mt-auto" onClick={onLeave}>
        Leave room
      </Button>
    </PhoneScreen>
  );
}
