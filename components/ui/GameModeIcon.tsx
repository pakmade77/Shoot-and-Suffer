import { Crown, Target, type LucideIcon } from "lucide-react";
import type { GameMode } from "@/lib/calculations";

/** One icon per game mode, used everywhere a mode is shown so it is easy to recognise. */
export const GAME_MODE_ICONS: Record<GameMode, LucideIcon> = {
  classic: Crown,
  pay_per_miss: Target,
};

export function GameModeIcon({ mode, className = "w-3.5 h-3.5" }: { mode: GameMode; className?: string }) {
  const Icon = GAME_MODE_ICONS[mode];
  return <Icon className={className} aria-hidden />;
}
