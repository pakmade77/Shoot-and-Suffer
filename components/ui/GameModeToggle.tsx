"use client";

import { GameMode, GAME_MODE_LABELS } from "@/lib/calculations";
import { GameModeIcon } from "@/components/ui/GameModeIcon";

const MODES: GameMode[] = ["classic", "pay_per_miss"];

/** Pill switcher for viewing stats of one game mode (stats are kept separate per mode). */
export function GameModeToggle({
  value,
  onChange,
}: {
  value: GameMode;
  onChange: (mode: GameMode) => void;
}) {
  return (
    <div className="inline-flex rounded-2xl bg-surface p-1.5 border border-white/10">
      {MODES.map((mode) => {
        const isSelected = value === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              isSelected
                ? "bg-hoop-amber text-black shadow-md shadow-hoop-amber/30"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <GameModeIcon mode={mode} />
            {GAME_MODE_LABELS[mode]}
          </button>
        );
      })}
    </div>
  );
}
