"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, Play, Sparkles, RotateCcw, Zap, FastForward } from "lucide-react";
import { PlayerAvatar } from "@/components/ui/PlayerAvatar";
import { sounds } from "@/lib/sound";

export interface ShufflePlayer {
  id: string;
  name: string;
  nickname?: string | null;
  avatar?: string | null;
}

interface PlayerShuffleModalProps<T extends ShufflePlayer> {
  isOpen: boolean;
  players: T[];
  onConfirm: (shuffledPlayers: T[]) => void;
  onClose: () => void;
}

// Fisher-Yates True Shuffle
function shuffleArray<T>(array: T[]): T[] {
  if (!array || array.length <= 1) return [...(array || [])];
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Shuffle animation timing (total ≈ 4–5s depending on squad size)
const SCRAMBLE_MS = 2800; // reorders that start fast and slow down like a slot machine
const FIRST_STEP_MS = 90;
const STEP_GROWTH = 1.13;
const REVEAL_TOTAL_MS = 1800; // locking in the order, last shooter first
const LEAD_DRUMROLL_MS = 450; // extra pause before revealing the lead shooter

type ShufflePhase = "scrambling" | "revealing" | "done";

function safePlay(fn: () => void) {
  try {
    fn();
  } catch {
    // Audio is best effort
  }
}

export function PlayerShuffleModal<T extends ShufflePlayer>({
  isOpen,
  players,
  onConfirm,
  onClose,
}: PlayerShuffleModalProps<T>) {
  const [phase, setPhase] = useState<ShufflePhase>("done");
  const [shuffledList, setShuffledList] = useState<T[]>([]);
  // How many lineup slots are locked in, counted from the bottom (last shooter) up
  const [revealedCount, setRevealedCount] = useState<number>(0);
  const [countdown, setCountdown] = useState<number>(3);
  const [autoStart, setAutoStart] = useState<boolean>(true);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finalOrderRef = useRef<T[]>([]);
  const playersRef = useRef<T[]>(players);
  playersRef.current = players;

  const isShuffling = phase !== "done";

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const performShuffle = useCallback(() => {
    const roster = playersRef.current;
    if (!roster || roster.length === 0) return;
    clearTimers();
    setAutoStart(true);
    setCountdown(3);

    const finalOrder = shuffleArray(roster);
    finalOrderRef.current = finalOrder;
    const n = finalOrder.length;

    if (n <= 1) {
      setShuffledList(finalOrder);
      setRevealedCount(n);
      setPhase("done");
      return;
    }

    setPhase("scrambling");
    setRevealedCount(0);
    setShuffledList(shuffleArray(roster));
    safePlay(() => sounds.playClick());

    const schedule = (at: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, at));
    };

    // 1) Scramble: reorder repeatedly with growing gaps so it visibly slows down
    let t = 0;
    let step = FIRST_STEP_MS;
    while (t < SCRAMBLE_MS) {
      t += step;
      step *= STEP_GROWTH;
      schedule(t, () => {
        setShuffledList(shuffleArray(roster));
        safePlay(() => sounds.playShuffleTick());
      });
    }

    // 2) Reveal: settle on the final order and lock slots in from last to first
    const revealStart = t + 200;
    schedule(revealStart, () => {
      setShuffledList(finalOrder);
      setPhase("revealing");
    });
    const perSlot = Math.min(380, Math.max(140, REVEAL_TOTAL_MS / n));
    for (let k = 1; k <= n; k++) {
      const isLead = k === n;
      schedule(revealStart + k * perSlot + (isLead ? LEAD_DRUMROLL_MS : 0), () => {
        setRevealedCount(k);
        if (isLead) {
          setPhase("done");
          safePlay(() => sounds.playDrawReveal());
          safePlay(() => sounds.haptic("heavy"));
        } else {
          safePlay(() => sounds.playShuffleTick());
        }
      });
    }
  }, [clearTimers]);

  const skipAnimation = () => {
    if (!isShuffling) return;
    clearTimers();
    const finalOrder = finalOrderRef.current;
    setShuffledList(finalOrder);
    setRevealedCount(finalOrder.length);
    setPhase("done");
    safePlay(() => sounds.playDrawReveal());
  };

  // Start the shuffle each time the modal opens (not on every parent re-render)
  useEffect(() => {
    if (isOpen && playersRef.current.length > 0) {
      performShuffle();
    }
    if (!isOpen) clearTimers();
  }, [isOpen, performShuffle, clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  // Handle countdown timer safely
  useEffect(() => {
    if (!isOpen || isShuffling || !autoStart) return;

    if (countdown <= 0) {
      const targetList = shuffledList.length > 0 ? shuffledList : players;
      onConfirm(targetList);
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, isShuffling, autoStart, countdown, shuffledList, players, onConfirm]);

  if (!isOpen) return null;

  const handleStartNow = () => {
    setAutoStart(false);
    try {
      sounds.playBuzzer();
    } catch {
      // Ignore
    }
    const targetList = shuffledList.length > 0 ? shuffledList : players;
    onConfirm(targetList);
  };

  const handleReshuffle = () => {
    performShuffle();
    setAutoStart(false);
  };

  const currentDisplayList = shuffledList.length > 0 ? shuffledList : players;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* BACKDROP */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
      />

      {/* MODAL CARD */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto overflow-x-hidden rounded-3xl border-2 border-hoop-orange/40 bg-surface p-5 sm:p-8 shadow-2xl z-10"
      >
        {/* TOP GLOW BAR */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-hoop-orange via-champion-gold to-hoop-orange animate-pulse" />

        {/* HEADER */}
        <div className="text-center space-y-2 mb-5">
          {/* Bouncing / spinning basketball */}
          <div className="relative mx-auto h-12 w-12 sm:h-16 sm:w-16">
            <motion.span
              className="absolute inset-0 flex items-center justify-center text-4xl sm:text-5xl"
              animate={
                phase === "scrambling"
                  ? { rotate: 360, y: [0, -10, 0] }
                  : phase === "revealing"
                  ? { rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }
                  : { scale: [1, 1.25, 1], rotate: 0 }
              }
              transition={
                phase === "scrambling"
                  ? {
                      rotate: { duration: 0.6, repeat: Infinity, ease: "linear" },
                      y: { duration: 0.45, repeat: Infinity },
                    }
                  : phase === "revealing"
                  ? { duration: 0.35, repeat: Infinity }
                  : { duration: 0.5 }
              }
            >
              🏀
            </motion.span>
            {phase === "done" && (
              <motion.span
                key="burst"
                className="absolute inset-0 rounded-full border-4 border-hoop-amber"
                initial={{ scale: 0.6, opacity: 0.9 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.7 }}
              />
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-hoop-orange/15 px-3.5 py-1 text-xs font-black text-hoop-orange uppercase tracking-wider border border-hoop-orange/30">
            {isShuffling ? (
              <span className="flex items-center gap-1.5 animate-spin">
                <Shuffle className="w-3.5 h-3.5" />
              </span>
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-champion-gold" />
            )}
            {phase === "scrambling"
              ? "Drawing Shooting Order..."
              : phase === "revealing"
              ? "Locking In The Lineup..."
              : "Lineup Confirmed!"}
          </div>

          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            {phase === "scrambling"
              ? "🎲 SHUFFLING PLAYERS"
              : phase === "revealing"
              ? "🥁 WHO SHOOTS FIRST?"
              : "🎯 SHOOTING LINEUP"}
          </h2>
          <p className="text-xs sm:text-sm text-gray-400">
            {isShuffling ? "Randomizing shooter rotation sequence..." : "Shooting order from first to last:"}
          </p>

          {/* Progress bar */}
          <div className="mx-auto h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-hoop-orange to-hoop-amber"
              animate={{
                width:
                  phase === "done"
                    ? "100%"
                    : phase === "revealing"
                    ? `${60 + (40 * revealedCount) / Math.max(1, currentDisplayList.length)}%`
                    : "60%",
              }}
              initial={{ width: "0%" }}
              transition={{ duration: phase === "scrambling" ? SCRAMBLE_MS / 1000 : 0.3, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* SHUFFLED PLAYER LIST */}
        <div className="space-y-2.5 max-h-[320px] overflow-y-auto overflow-x-hidden pr-1">
          <AnimatePresence mode="popLayout">
            {currentDisplayList.map((player, idx) => {
              const total = currentDisplayList.length;
              const isLocked = phase === "done" || idx >= total - revealedCount;
              const isFirst = idx === 0;
              const isLeadRevealed = isFirst && phase === "done";
              return (
                <motion.div
                  key={player.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={
                    phase === "scrambling"
                      ? { opacity: 0.85, scale: 0.98, rotate: idx % 2 === 0 ? -1.2 : 1.2 }
                      : isLocked
                      ? { opacity: 1, scale: isLeadRevealed ? [1, 1.06, 1] : 1, rotate: 0 }
                      : { opacity: 0.45, scale: 0.97, rotate: 0 }
                  }
                  transition={{ layout: { type: "spring", stiffness: 420, damping: 30 }, duration: 0.3 }}
                  className={`flex items-center justify-between rounded-2xl border p-3 transition-colors ${
                    isLeadRevealed
                      ? "border-hoop-orange bg-hoop-orange/15 shadow-md shadow-hoop-orange/20 ring-1 ring-hoop-orange/50"
                      : isLocked && phase === "revealing"
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* TURN RANK BADGE */}
                    <motion.span
                      key={isLocked ? `n-${idx}` : "q"}
                      initial={isLocked ? { scale: 0, rotate: -180 } : false}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 20 }}
                      className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black flex-shrink-0 ${
                        !isLocked
                          ? "bg-white/10 text-gray-400"
                          : isLeadRevealed
                          ? "bg-hoop-orange text-white shadow-md"
                          : "bg-white/10 text-gray-300"
                      }`}
                    >
                      {isLocked ? `#${idx + 1}` : "?"}
                    </motion.span>

                    <PlayerAvatar
                      avatar={player.avatar}
                      name={player.name}
                      size="sm"
                      className={isLeadRevealed ? "ring-1 ring-hoop-orange" : ""}
                    />

                    <div className="min-w-0">
                      <p
                        className={`font-black text-sm truncate ${
                          isLeadRevealed ? "text-hoop-orange" : "text-white"
                        }`}
                      >
                        {player.name}
                      </p>
                      <p className="text-[11px] text-gray-400 truncate">
                        {isLeadRevealed
                          ? "🔥 Lead Shooter"
                          : player.nickname
                          ? `"${player.nickname}"`
                          : `Shooter #${idx + 1}`}
                      </p>
                    </div>
                  </div>

                  {isLeadRevealed && (
                    <motion.span
                      initial={{ scale: 0, x: 20 }}
                      animate={{ scale: 1, x: 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 18 }}
                      className="flex-shrink-0 text-[10px] font-black uppercase tracking-wider bg-hoop-orange text-white px-2 py-0.5 rounded-md shadow"
                    >
                      LEAD
                    </motion.span>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
          {isShuffling && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={skipAnimation}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-black uppercase tracking-wider text-gray-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <FastForward className="w-3.5 h-3.5" /> Lewati animasi
              </button>
            </div>
          )}
          {!isShuffling && (
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Zap className="w-3.5 h-3.5 text-champion-gold" />
                {autoStart && countdown > 0
                  ? `Auto-starting in ${countdown}s...`
                  : "Ready for tip-off!"}
              </span>
              <button
                type="button"
                onClick={handleReshuffle}
                className="inline-flex items-center gap-1 text-hoop-amber hover:text-white font-bold transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Re-shuffle
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleReshuffle}
              disabled={isShuffling}
              className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3.5 text-xs font-black uppercase tracking-wider text-gray-200 hover:bg-white/10 hover:text-white transition-all disabled:opacity-50 active:scale-95"
            >
              <Shuffle className="w-4 h-4" />
              Shuffle Again
            </button>

            <button
              type="button"
              onClick={handleStartNow}
              disabled={isShuffling}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-hoop-orange to-hoop-amber py-3.5 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-hoop-orange/25 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-white" />
              Start Game Now!
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
