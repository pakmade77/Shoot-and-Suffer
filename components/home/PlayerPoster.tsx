"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Users } from "lucide-react";

interface PosterPlayer {
  id: string;
  name: string;
  avatar?: string | null;
}

function isPhoto(avatar?: string | null) {
  return (
    !!avatar &&
    (avatar.startsWith("data:image/") ||
      avatar.startsWith("/") ||
      avatar.startsWith("http://") ||
      avatar.startsWith("https://"))
  );
}

const SPOTLIGHT_MS = 4000;

/**
 * Cinematic hero backdrop: a slowly scrolling wall of every player with a photo,
 * plus a rotating spotlight portrait on wide screens. Fills its (relative) parent.
 */
export function PlayerPoster() {
  const [players, setPlayers] = useState<PosterPlayer[]>([]);
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const [spot, setSpot] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/players")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PosterPlayer[]) => {
        if (cancelled || !Array.isArray(data)) return;
        const withPhotos = data.filter((p) => isPhoto(p.avatar));
        // Shuffle so the wall and spotlight start differently each visit
        for (let i = withPhotos.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [withPhotos[i], withPhotos[j]] = [withPhotos[j], withPhotos[i]];
        }
        setPlayers(withPhotos);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = players.filter((p) => !broken.has(p.id));

  useEffect(() => {
    if (shown.length < 2) return;
    const t = setInterval(() => setSpot((s) => s + 1), SPOTLIGHT_MS);
    return () => clearInterval(t);
  }, [shown.length]);

  if (shown.length === 0) return null;

  const markBroken = (id: string) => setBroken((prev) => new Set(prev).add(id));
  // Repeat the list so the wall is always wider than the banner, then double it for a seamless loop
  const base = Array.from({ length: Math.max(1, Math.ceil(10 / shown.length)) }, () => shown).flat();
  const wall = [...base, ...base];
  const star = shown[spot % shown.length];

  return (
    <MotionConfig reducedMotion="user">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
        {/* Scrolling photo wall */}
        <motion.div
          className="absolute left-0 top-0 flex h-[58%] md:-top-[10%] md:h-[120%]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, x: ["0%", "-50%"] }}
          transition={{
            opacity: { duration: 1.2 },
            x: { duration: base.length * 6, ease: "linear", repeat: Infinity },
          }}
        >
          {wall.map((p, i) => (
            <div
              key={`${p.id}-${i}`}
              className="relative h-full w-[110px] sm:w-[170px] flex-shrink-0 -skew-x-[8deg] overflow-hidden border-r-2 border-[#06080d]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.avatar!}
                alt=""
                onError={() => markBroken(p.id)}
                className="absolute inset-0 h-full w-full scale-[1.3] skew-x-[8deg] object-cover object-[center_20%]"
                style={{ filter: "grayscale(0.4) contrast(1.15) brightness(0.7)" }}
              />
            </div>
          ))}
        </motion.div>

        {/* Readability + drama layers */}
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(90deg, #06080d 0%, rgba(6,8,13,0.94) 28%, rgba(6,8,13,0.55) 55%, rgba(6,8,13,0.2) 100%)",
          }}
        />
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(6,8,13,0) 0%, rgba(6,8,13,0.15) 25%, rgba(6,8,13,0.8) 50%, #06080d 60%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 hidden h-1/2 md:block"
          style={{ background: "linear-gradient(0deg, #06080d 10%, rgba(6,8,13,0) 100%)" }}
        />
        <div
          className="absolute inset-0 mix-blend-overlay"
          style={{
            background:
              "radial-gradient(ellipse at 80% 30%, rgba(255,106,0,0.55), transparent 55%), radial-gradient(ellipse at 10% 100%, rgba(225,29,72,0.35), transparent 50%)",
          }}
        />
        {/* Light sweep */}
        <motion.div
          className="absolute inset-y-0 w-1/3"
          style={{
            background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.09), transparent)",
          }}
          initial={{ left: "-40%" }}
          animate={{ left: ["-40%", "130%"] }}
          transition={{ duration: 3.5, ease: "easeInOut", repeat: Infinity, repeatDelay: 4 }}
        />
        {/* Vignette */}
        <div className="absolute inset-0" style={{ boxShadow: "inset 0 0 140px 30px rgba(0,0,0,0.85)" }} />
      </div>

      {/* Spotlight portrait (wide screens) */}
      <div className="pointer-events-none absolute bottom-0 right-6 top-6 z-[5] hidden w-[300px] md:block lg:right-14 lg:w-[340px]" aria-hidden>
        <div
          className="absolute inset-x-0 bottom-0 top-1/4 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(255,106,0,0.45), transparent 70%)" }}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={star.id + spot}
            className="absolute inset-x-6 bottom-24 top-4 overflow-hidden rounded-[28px]"
            style={{
              boxShadow: "0 0 0 2px rgba(255,140,40,0.55), 0 30px 80px rgba(0,0,0,0.8), 0 0 60px rgba(255,106,0,0.35)",
            }}
            initial={{ opacity: 0, scale: 1.08, x: 40, rotate: 3 }}
            animate={{ opacity: 1, scale: 1, x: 0, rotate: -2 }}
            exit={{ opacity: 0, scale: 0.94, x: -30, rotate: -6 }}
            transition={{ type: "spring", stiffness: 120, damping: 18 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={star.avatar!}
              alt=""
              onError={() => markBroken(star.id)}
              className="h-full w-full object-cover object-top"
              style={{ filter: "contrast(1.1) saturate(1.1)" }}
            />
            <div
              className="absolute inset-x-0 bottom-0 px-4 pb-3 pt-14"
              style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.9), transparent)" }}
            >
              <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#ffb347" }}>
                Spotlight
              </p>
              <p className="truncate text-2xl font-black uppercase leading-tight" style={{ color: "#fff" }}>
                {star.name}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Squad count */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest backdrop-blur"
        style={{ background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,140,40,0.45)", color: "#ffb347" }}
      >
        <Users className="w-3 h-3" />
        The Squad · {shown.length} Shooters
      </motion.div>
    </MotionConfig>
  );
}
