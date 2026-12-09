"use client";

/**
 * Voice announcer settings + phrase book.
 * The browser's Web Speech API provides the voices, so which voices exist
 * depends on the device/browser (e.g. Chrome ships "Google Bahasa Indonesia").
 */

export type VoiceLang = "id" | "en";

export const VOICE_LANGS: Array<{ id: VoiceLang; label: string; bcp47: string }> = [
  { id: "id", label: "Bahasa Indonesia", bcp47: "id-ID" },
  { id: "en", label: "English", bcp47: "en-US" },
];

export interface VoiceSettings {
  lang: VoiceLang;
  /** SpeechSynthesisVoice.voiceURI, or "auto" to pick the best voice for the language. */
  voiceURI: string;
  /** Speed multiplier applied on top of each line's own pace (0.7 – 1.5). */
  rate: number;
}

const KEYS = {
  lang: "shoot_suffer_voice_lang",
  voice: "shoot_suffer_voice_uri",
  rate: "shoot_suffer_voice_rate",
};

// English stays the default so existing devices keep sounding the same until changed in Settings
export const DEFAULT_VOICE_SETTINGS: VoiceSettings = { lang: "en", voiceURI: "auto", rate: 1 };

export function getVoiceSettings(): VoiceSettings {
  if (typeof window === "undefined") return DEFAULT_VOICE_SETTINGS;
  try {
    const lang = localStorage.getItem(KEYS.lang);
    const rate = parseFloat(localStorage.getItem(KEYS.rate) || "");
    return {
      lang: lang === "en" || lang === "id" ? lang : DEFAULT_VOICE_SETTINGS.lang,
      voiceURI: localStorage.getItem(KEYS.voice) || "auto",
      rate: !isNaN(rate) && rate >= 0.7 && rate <= 1.5 ? rate : 1,
    };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

export function saveVoiceSettings(settings: VoiceSettings) {
  try {
    localStorage.setItem(KEYS.lang, settings.lang);
    localStorage.setItem(KEYS.voice, settings.voiceURI);
    localStorage.setItem(KEYS.rate, String(settings.rate));
  } catch {
    // Storage unavailable
  }
}

export function langToBcp47(lang: VoiceLang): string {
  return VOICE_LANGS.find((l) => l.id === lang)?.bcp47 ?? "en-US";
}

export function listVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const v = window.speechSynthesis.getVoices();
  return Array.isArray(v) ? v : [];
}

/** Voices whose language matches (e.g. "id-ID", "in-ID" on some Android builds). */
export function voicesForLang(lang: VoiceLang, voices = listVoices()): SpeechSynthesisVoice[] {
  const prefixes = lang === "id" ? ["id", "in"] : ["en"];
  return voices.filter((v) => prefixes.some((p) => v.lang?.toLowerCase().startsWith(p)));
}

/** Chosen voice if still installed; otherwise the best-sounding voice for the language. */
export function pickVoice(settings: VoiceSettings): SpeechSynthesisVoice | null {
  const voices = listVoices();
  if (settings.voiceURI !== "auto") {
    const chosen = voices.find((v) => v.voiceURI === settings.voiceURI);
    if (chosen) return chosen;
  }
  const matching = voicesForLang(settings.lang, voices);
  return (
    matching.find((v) => /Google|Natural|Neural|Online/i.test(v.name)) ||
    matching[0] ||
    null
  );
}

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

/** Every line the announcer can say, per language. */
export const VOICE_LINES: Record<
  VoiceLang,
  {
    active: string;
    test: string;
    roundTurn: (round: number, name: string) => string;
    nextShooter: (name: string) => string;
    hit: () => string;
    miss: () => string;
    suddenDeath: string;
    suddenDeathTurn: (round: number, name: string) => string;
    victory: (winners: string, losers: string) => string;
    pushupStart: (name: string, total: number) => string;
    pushupReady: string;
    pushupCount: (n: number) => string;
    pushupHalf: string;
    pushupLastFive: string;
    pushupDone: (name: string) => string;
  }
> = {
  id: {
    active: "Announcer aktif! Siap bertanding!",
    test: "Halo! Ini suara announcer Shoot and Suffer. Ayo masukkan bolanya!",
    roundTurn: (round, name) => `Ronde ${round}! Giliran ${name}!`,
    nextShooter: (name) => `Penembak berikutnya: ${name}! Tunjukkan kemampuanmu!`,
    hit: () => pick(["Masuk!", "Swish!", "Mantap!", "Bersih tanpa sentuh ring!", "Keren banget!", "Cetak angka!"]),
    miss: () => pick(["Meleset!", "Brick!", "Kena ring!", "Aduh, gagal!", "Belum beruntung!", "Waduh!"]),
    suddenDeath: "Sudden death! Satu tembakan penentu! Masuk atau push-up!",
    suddenDeathTurn: (round, name) => `Sudden death ronde ${round}! ${name}, masukkan bolanya!`,
    victory: (w, l) => `Game selesai! ${w} jadi juara! ${l} bayar push-up!`,
    pushupStart: (name, total) => `${name}, saatnya bayar ${total} push-up!`,
    pushupReady: "Siap... mulai!",
    pushupCount: (n) => String(n),
    pushupHalf: "Setengah jalan! Terus!",
    pushupLastFive: "Lima lagi!",
    pushupDone: (name) => `Lunas! Kerja bagus, ${name}!`,
  },
  en: {
    active: "Voice announcer active!",
    test: "Hey! This is your Shoot and Suffer announcer. Let's see some buckets!",
    roundTurn: (round, name) => `Round ${round}! Up next: ${name}!`,
    nextShooter: (name) => `Next shooter: ${name}! Let's see it!`,
    hit: () => pick(["Swish!", "Splash!", "Nothing but net!", "Bucket!", "Pure silk!", "That's cash!"]),
    miss: () => pick(["Airball!", "Brick!", "Clank!", "Off the iron!", "No good!", "Ouch, that hurts!"]),
    suddenDeath: "Sudden death! All or nothing! One shot to survive!",
    suddenDeathTurn: (round, name) => `Sudden Death round ${round}! ${name}, make this shot!`,
    victory: (w, l) => `Game over! ${w} takes the crown! ${l} pays the push-up tax!`,
    pushupStart: (name, total) => `${name}, time to pay ${total} push-ups!`,
    pushupReady: "Ready... go!",
    pushupCount: (n) => String(n),
    pushupHalf: "Halfway there! Keep going!",
    pushupLastFive: "Five more!",
    pushupDone: (name) => `Paid in full! Great job, ${name}!`,
  },
};
