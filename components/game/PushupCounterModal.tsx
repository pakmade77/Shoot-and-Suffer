"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Pause, Play, Hand, Timer, CheckCircle2, Dumbbell } from "lucide-react";
import { sounds } from "@/lib/sound";

type Phase = "intro" | "countdown" | "counting" | "paused" | "saving" | "done";
type CountMode = "auto" | "tap";

const TEMPOS = [
  { id: "slow", label: "Santai", ms: 2200 },
  { id: "normal", label: "Normal", ms: 1600 },
  { id: "fast", label: "Cepat", ms: 1100 },
] as const;
type TempoId = (typeof TEMPOS)[number]["id"];

const TEMPO_KEY = "shoot_suffer_pushup_tempo";
const MODE_KEY = "shoot_suffer_pushup_count_mode";

interface PushupCounterModalProps {
  isOpen: boolean;
  playerName: string;
  total: number;
  /** Called once all reps are done; should mark the push-ups as paid. */
  onComplete: () => Promise<void>;
  onClose: () => void;
}

/**
 * Live push-up counter: the announcer counts every rep out loud (auto tempo),
 * or the player taps once per push-up. Finishing marks the debt as paid.
 */
export function PushupCounterModal({ isOpen, playerName, total, onComplete, onClose }: PushupCounterModalProps) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [tempo, setTempo] = useState<TempoId>("normal");
  const [countMode, setCountMode] = useState<CountMode>("auto");
  const [error, setError] = useState<string | null>(null);
  const completedRef = useRef(false);

  // Reset + load preferences whenever the modal opens
  useEffect(() => {
    if (!isOpen) return;
    setPhase("intro");
    setCount(0);
    setCountdown(3);
    setError(null);
    completedRef.current = false;
    try {
      const t = localStorage.getItem(TEMPO_KEY);
      if (t === "slow" || t === "normal" || t === "fast") setTempo(t);
      const m = localStorage.getItem(MODE_KEY);
      if (m === "auto" || m === "tap") setCountMode(m);
    } catch {
      // Ignore
    }
    sounds.announcePushupStart(playerName, total);
  }, [isOpen, playerName, total]);

  const finish = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase("saving");
    sounds.announcePushupDone(playerName);
    sounds.playVictory();
    try {
      await onComplete();
      setPhase("done");
    } catch {
      setError("Gagal menyimpan status lunas. Coba lagi.");
      completedRef.current = false;
      setPhase("paused");
    }
  }, [onComplete, playerName]);

  const addRep = useCallback(() => {
    if (count >= total) return;
    const next = count + 1;
    setCount(next);
    sounds.playPushup();
    sounds.haptic("light");
    sounds.announcePushupCount(next, total);
  }, [count, total]);

  // 3-2-1 countdown
  useEffect(() => {
    if (!isOpen || phase !== "countdown") return;
    if (countdown <= 0) {
      sounds.announcePushupReady();
      setPhase("counting");
      return;
    }
    sounds.playClick();
    sounds.haptic("medium");
    const t = setTimeout(() => setCountdown((c) => c - 1), 900);
    return () => clearTimeout(t);
  }, [isOpen, phase, countdown]);

  // Auto tempo counting
  useEffect(() => {
    if (!isOpen || phase !== "counting" || countMode !== "auto" || count >= total) return;
    const ms = TEMPOS.find((t) => t.id === tempo)?.ms ?? 1600;
    // First rep waits for "Ready... go!" to finish
    const t = setTimeout(addRep, count === 0 ? 1200 : ms);
    return () => clearTimeout(t);
  }, [isOpen, phase, countMode, count, total, tempo, addRep]);

  // Completion
  useEffect(() => {
    if (isOpen && phase === "counting" && count >= total) {
      const t = setTimeout(finish, 500);
      return () => clearTimeout(t);
    }
  }, [isOpen, phase, count, total, finish]);

  if (!isOpen) return null;

  const progress = total > 0 ? count / total : 0;
  const radius = 88;
  const circumference = 2 * Math.PI * radius;

  const chooseTempo = (id: TempoId) => {
    setTempo(id);
    try {
      localStorage.setItem(TEMPO_KEY, id);
    } catch {
      // Ignore
    }
  };
  const chooseMode = (m: CountMode) => {
    setCountMode(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      // Ignore
    }
  };

  const canTap = phase === "counting" && countMode === "tap" && count < total;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 bg-black/85 backdrop-blur-md"
        onClick={phase === "counting" || phase === "countdown" ? undefined : onClose}
      />
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 24, stiffness: 300 }}
        className="relative z-10 w-full max-w-sm max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-victim-red/40 bg-surface p-6 shadow-2xl space-y-5 text-center"
      >
        <button
          type="button"
          onClick={() => {
            window.speechSynthesis?.cancel();
            onClose();
          }}
          className="absolute top-4 right-4 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-victim-red/15 border border-victim-red/30 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-rose-300">
            <Dumbbell className="w-3.5 h-3.5" /> Push-up Counter
          </p>
          <h2 className="mt-2 text-2xl font-black uppercase tracking-tight text-white">{playerName}</h2>
          <p className="text-xs text-gray-400">{total} push-up harus dibayar</p>
        </div>

        {/* Progress ring + big number */}
        <button
          type="button"
          onClick={canTap ? addRep : undefined}
          disabled={!canTap}
          className={`relative mx-auto block h-52 w-52 rounded-full ${canTap ? "cursor-pointer active:scale-95" : "cursor-default"} transition-transform`}
          aria-label={canTap ? "Tambah satu push-up" : undefined}
        >
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
            <motion.circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={phase === "done" ? "#10b981" : "#ef4444"}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset: circumference * (1 - progress) }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="popLayout">
              {phase === "countdown" ? (
                <motion.span
                  key={`cd-${countdown}`}
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="text-7xl font-black text-hoop-amber"
                >
                  {countdown > 0 ? countdown : "GO!"}
                </motion.span>
              ) : phase === "done" ? (
                <motion.span
                  key="done"
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className="flex flex-col items-center text-emerald-400"
                >
                  <CheckCircle2 className="w-16 h-16" />
                  <span className="mt-1 text-xl font-black uppercase">Lunas!</span>
                </motion.span>
              ) : (
                <motion.span
                  key={`n-${count}`}
                  initial={{ scale: 1.6, opacity: 0.4 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  className="text-7xl font-black text-white tabular-nums"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
            {phase !== "done" && phase !== "countdown" && (
              <span className="text-xs font-bold text-gray-400">/ {total}</span>
            )}
            {canTap && (
              <span className="mt-1 text-[10px] font-black uppercase tracking-wider text-hoop-amber animate-pulse">
                Tap tiap push-up
              </span>
            )}
          </div>
        </button>

        {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

        {/* Controls */}
        {phase === "intro" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(["auto", "tap"] as CountMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => chooseMode(m)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black uppercase tracking-wider transition-all ${
                    countMode === m
                      ? "bg-hoop-orange text-white shadow-md"
                      : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                  }`}
                >
                  {m === "auto" ? <Timer className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5" />}
                  {m === "auto" ? "Auto Hitung" : "Tap Manual"}
                </button>
              ))}
            </div>
            {countMode === "auto" && (
              <div className="grid grid-cols-3 gap-2">
                {TEMPOS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => chooseTempo(t.id)}
                    className={`rounded-xl py-1.5 text-[11px] font-black uppercase transition-all ${
                      tempo === t.id
                        ? "bg-hoop-amber text-black"
                        : "border border-white/10 bg-white/5 text-gray-400 hover:bg-white/10"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              onClick={() => {
                setCountdown(3);
                setPhase("countdown");
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-victim-red to-hoop-orange py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-victim-red/30"
            >
              💪 Mulai Push-up
            </motion.button>
          </div>
        )}

        {(phase === "counting" || phase === "paused") && (
          <div className="grid grid-cols-2 gap-2">
            {countMode === "auto" ? (
              <button
                type="button"
                onClick={() => setPhase(phase === "counting" ? "paused" : "counting")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-black uppercase text-gray-200 hover:bg-white/10"
              >
                {phase === "counting" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {phase === "counting" ? "Jeda" : "Lanjut"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCount((c) => Math.max(0, c - 1))}
                className="rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-black uppercase text-gray-200 hover:bg-white/10"
              >
                −1 Koreksi
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                // Jump to the end; the completion effect then marks it paid
                setCount(total);
                setPhase("counting");
              }}
              className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 py-3 text-xs font-black uppercase text-emerald-300 hover:bg-emerald-500/30"
            >
              ✓ Sudah Selesai
            </button>
          </div>
        )}

        {phase === "saving" && <p className="text-xs text-gray-400">Menyimpan…</p>}

        {phase === "done" && (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-emerald-500 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg"
          >
            Tutup
          </button>
        )}
      </motion.div>
    </div>
  );
}
