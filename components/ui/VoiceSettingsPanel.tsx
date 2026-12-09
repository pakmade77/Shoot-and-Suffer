"use client";

import { useEffect, useState } from "react";
import { Languages, Mic, Gauge, Play } from "lucide-react";
import { sounds } from "@/lib/sound";
import {
  getVoiceSettings,
  saveVoiceSettings,
  listVoices,
  voicesForLang,
  VOICE_LANGS,
  type VoiceLang,
  type VoiceSettings,
} from "@/lib/voice";

/** Pick the announcer's language, voice and speed. Voices come from this device's browser. */
export function VoiceSettingsPanel() {
  const [settings, setSettings] = useState<VoiceSettings>({ lang: "en", voiceURI: "auto", rate: 1 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSettings(getVoiceSettings());
    if (!("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    // Voices load asynchronously in most browsers
    const load = () => setVoices(listVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  const update = (patch: Partial<VoiceSettings>, preview = true) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveVoiceSettings(next);
    if (preview) sounds.previewVoice(next);
  };

  const langVoices = voicesForLang(settings.lang, voices);
  const rateLabel = settings.rate < 0.9 ? "Santai" : settings.rate > 1.15 ? "Cepat" : "Normal";

  if (!supported) {
    return (
      <p className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 text-xs text-gray-400">
        Browser ini tidak mendukung suara announcer.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 space-y-4">
      {/* Language */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-gray-300">
          <Languages className="w-3.5 h-3.5 text-hoop-orange" /> Bahasa Announcer
        </p>
        <div className="grid grid-cols-2 gap-2">
          {VOICE_LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => update({ lang: l.id as VoiceLang, voiceURI: "auto" })}
              className={`rounded-xl px-3 py-2.5 text-xs font-black uppercase tracking-wider transition-all active:scale-95 ${
                settings.lang === l.id
                  ? "bg-hoop-orange text-white shadow-md shadow-hoop-orange/30"
                  : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
              }`}
            >
              {l.id === "id" ? "🇮🇩" : "🇬🇧"} {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Voice */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-gray-300">
          <Mic className="w-3.5 h-3.5 text-hoop-orange" /> Suara
        </p>
        <select
          value={settings.voiceURI}
          onChange={(e) => update({ voiceURI: e.target.value })}
          className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm font-semibold text-white focus:border-hoop-orange focus:outline-none"
        >
          <option value="auto">Otomatis (suara terbaik)</option>
          {langVoices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
          {/* Other languages' voices are still selectable (they will read the chosen language's lines) */}
          {voices.length > langVoices.length && (
            <optgroup label="Suara bahasa lain">
              {voices
                .filter((v) => !langVoices.includes(v))
                .map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
            </optgroup>
          )}
        </select>
        {voices.length > 0 && langVoices.length === 0 && (
          <p className="text-[11px] text-amber-300">
            Perangkat ini belum punya suara {settings.lang === "id" ? "Bahasa Indonesia" : "English"}. Coba Chrome,
            atau pasang paket bahasa di pengaturan perangkat.
          </p>
        )}
        <p className="text-[11px] text-gray-500">
          Pilihan suara tergantung browser &amp; HP masing-masing, dan tersimpan di perangkat ini saja.
        </p>
      </div>

      {/* Speed */}
      <div className="space-y-2">
        <p className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-gray-300">
          <span className="flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-hoop-orange" /> Kecepatan
          </span>
          <span className="text-hoop-amber">{rateLabel}</span>
        </p>
        <input
          type="range"
          min={0.7}
          max={1.5}
          step={0.05}
          value={settings.rate}
          onChange={(e) => update({ rate: parseFloat(e.target.value) }, false)}
          onPointerUp={() => sounds.previewVoice(settings)}
          className="w-full accent-[var(--hoop-orange)]"
        />
      </div>

      <button
        type="button"
        onClick={() => sounds.previewVoice(settings)}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-hoop-orange to-hoop-amber py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-md active:scale-95 transition-all"
      >
        <Play className="w-3.5 h-3.5 fill-white" /> Tes Suara
      </button>
    </div>
  );
}
