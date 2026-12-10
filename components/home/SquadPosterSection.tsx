"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Maximize2, X } from "lucide-react";

/** Place the official squad poster at public/images/squad-poster.jpg */
export const SQUAD_POSTER_SRC = "/images/squad-poster.jpg";

const TAGS = ["Play", "Train", "Compete", "Together"];

/** Official squad poster: shown only once the image exists, opens full screen on click. */
export function SquadPosterSection() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLoaded(true);
    img.src = SQUAD_POSTER_SRC;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!loaded) return null;

  return (
    <MotionConfig reducedMotion="user">
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-surface via-surface-light to-surface p-5 sm:p-8 shadow-2xl"
      >
        <div className="absolute -top-20 left-1/3 h-72 w-72 rounded-full bg-hoop-orange/15 blur-3xl" />

        <div className="relative z-10 grid items-center gap-6 md:grid-cols-[minmax(0,340px)_1fr]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group relative mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border-2 border-white/15 shadow-2xl shadow-black/60"
            aria-label="Lihat poster squad"
          >
            <motion.img
              src={SQUAD_POSTER_SRC}
              alt="HTA Basketball Squad poster"
              className="block h-auto w-full select-none"
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.4 }}
            />
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold uppercase opacity-0 transition-opacity group-hover:opacity-100" style={{ color: "#fff" }}>
              <Maximize2 className="w-3 h-3" /> Perbesar
            </span>
          </button>

          <div className="space-y-4 text-center md:text-left">
            <span className="inline-flex rounded-full border border-hoop-orange/30 bg-hoop-orange/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-hoop-amber">
              Official Poster
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase leading-none text-white">
              HTA Basketball
              <span className="block bg-gradient-to-r from-hoop-orange to-hoop-amber bg-clip-text text-transparent">
                Squad
              </span>
            </h2>
            <p className="text-sm sm:text-base text-gray-300 max-w-md mx-auto md:mx-0">
              Satu kantor, satu ring, satu hukuman. Tembak tiga bola, yang meleset bayar push-up.
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {TAGS.map((tag, i) => (
                <motion.span
                  key={tag}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.1 }}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-black uppercase tracking-[0.2em] text-gray-200"
                >
                  {tag}
                </motion.span>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.img
              src={SQUAD_POSTER_SRC}
              alt="HTA Basketball Squad poster"
              className="max-h-[92vh] max-w-full rounded-2xl shadow-2xl"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 22 }}
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 rounded-full bg-white/10 p-2 hover:bg-white/20"
              style={{ color: "#fff" }}
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
