"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";

export type ChoiceAccent = "orange" | "amber" | "red" | "emerald" | "purple";

// Static class strings so Tailwind keeps them in the build.
const ACCENTS: Record<
  ChoiceAccent,
  { selected: string; glow: string; iconBg: string; tag: string; check: string }
> = {
  orange: {
    selected: "border-hoop-orange shadow-lg shadow-hoop-orange/25",
    glow: "from-hoop-orange/25 via-hoop-orange/10 to-transparent",
    iconBg: "from-hoop-orange to-hoop-amber shadow-hoop-orange/40",
    tag: "bg-hoop-orange text-white",
    check: "bg-hoop-orange",
  },
  amber: {
    selected: "border-hoop-amber shadow-lg shadow-hoop-amber/25",
    glow: "from-hoop-amber/25 via-hoop-amber/10 to-transparent",
    iconBg: "from-hoop-amber to-yellow-300 shadow-hoop-amber/40",
    tag: "bg-hoop-amber text-black",
    check: "bg-hoop-amber",
  },
  red: {
    selected: "border-victim-red shadow-lg shadow-victim-red/25",
    glow: "from-victim-red/25 via-victim-red/10 to-transparent",
    iconBg: "from-victim-red to-rose-400 shadow-victim-red/40",
    tag: "bg-victim-red text-white",
    check: "bg-victim-red",
  },
  emerald: {
    selected: "border-emerald-500 shadow-lg shadow-emerald-500/25",
    glow: "from-emerald-500/25 via-emerald-500/10 to-transparent",
    iconBg: "from-emerald-500 to-teal-300 shadow-emerald-500/40",
    tag: "bg-emerald-500 text-white",
    check: "bg-emerald-500",
  },
  purple: {
    selected: "border-purple-500 shadow-lg shadow-purple-500/25",
    glow: "from-purple-500/25 via-purple-500/10 to-transparent",
    iconBg: "from-purple-500 to-fuchsia-400 shadow-purple-500/40",
    tag: "bg-purple-500 text-white",
    check: "bg-purple-500",
  },
};

interface ChoiceCardProps {
  selected: boolean;
  onClick: () => void;
  icon: LucideIcon;
  accent: ChoiceAccent;
  title: ReactNode;
  tag?: ReactNode;
  desc?: ReactNode;
  /** Extra visual under the text (e.g. a mini chart). */
  children?: ReactNode;
  /** Position in its group, used to stagger the entrance animation. */
  index?: number;
  size?: "md" | "lg";
}

/**
 * Selectable card with an animated icon: staggered entrance, hover lift with a
 * shine sweep, a glowing background and a bouncing icon while selected.
 */
export function ChoiceCard({
  selected,
  onClick,
  icon: Icon,
  accent,
  title,
  tag,
  desc,
  children,
  index = 0,
  size = "md",
}: ChoiceCardProps) {
  const a = ACCENTS[accent];
  const isLarge = size === "lg";
  const tagPill = (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider transition-colors sm:text-[10px] ${
        selected ? a.tag : "bg-white/10 text-gray-400"
      }`}
    >
      {tag}
    </span>
  );

  // MotionConfig honours the OS "reduce motion" setting without a server/client markup mismatch
  return (
    <MotionConfig reducedMotion="user">
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.06, type: "spring", stiffness: 260, damping: 22 }}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl text-left transition-colors ${
        isLarge ? "p-5" : "p-4"
      } ${
        selected
          ? `border-2 ${a.selected}`
          : "border border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
      }`}
    >
      {/* Selected glow */}
      <AnimatePresence>
        {selected && (
          <motion.span
            key="glow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${a.glow}`}
          />
        )}
      </AnimatePresence>

      {/* Large cards: big slowly-spinning watermark of the icon */}
      {isLarge && (
        <motion.span
          className={`pointer-events-none absolute -bottom-6 -right-6 transition-opacity ${
            selected ? "opacity-[0.14]" : "opacity-[0.06]"
          }`}
          animate={{ rotate: 360 }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        >
          <Icon className="h-32 w-32 text-white" strokeWidth={1.5} />
        </motion.span>
      )}

      {/* Shine sweep on hover */}
      <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100" />

      <div className="relative flex items-start justify-between gap-2">
        {/* Animated icon */}
        <motion.span
          animate={selected ? { rotate: [0, -12, 12, 0], scale: [1, 1.18, 1] } : { y: [0, -3, 0] }}
          transition={
            selected
              ? { duration: 0.8, repeat: Infinity, repeatDelay: 1.4 }
              : { duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: index * 0.2 }
          }
          className={`flex flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg ${a.iconBg} ${
            isLarge ? "h-12 w-12" : "h-10 w-10"
          } ${selected ? "" : "opacity-80 grayscale-[35%] group-hover:opacity-100 group-hover:grayscale-0"}`}
        >
          <Icon className={isLarge ? "h-6 w-6" : "h-5 w-5"} style={{ color: "#fff" }} strokeWidth={2.5} />
        </motion.span>

        <div className="flex items-center gap-1.5">
          {/* Large cards have room for the tag next to the icon; small cards show it above the title */}
          {tag && isLarge && tagPill}
          <AnimatePresence>
            {selected && (
              <motion.span
                key="check"
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, rotate: 90 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                className={`flex h-5 w-5 items-center justify-center rounded-full ${a.check}`}
              >
                <Check className="h-3 w-3" style={{ color: "#fff" }} strokeWidth={3.5} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative mt-3">
        {tag && !isLarge && <div className="mb-1.5">{tagPill}</div>}
        <p
          className={`font-black uppercase tracking-tight text-white ${
            isLarge ? "text-lg sm:text-xl" : "text-base sm:text-lg"
          }`}
        >
          {title}
        </p>
        {desc && <p className="mt-1 text-[11px] leading-snug text-gray-400 sm:text-xs">{desc}</p>}
      </div>

      {children && <div className="relative mt-3">{children}</div>}
    </motion.button>
    </MotionConfig>
  );
}
