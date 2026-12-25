/** Client-safe helpers for spoken questions and spoken answers. No keys and no network. */

/** A speechSynthesis voice whose language is Persian (`fa` or `fa-IR`). */
export function isPersianVoiceLang(lang: string): boolean {
  const value = lang.trim().toLowerCase().replace(/_/g, "-");
  return value === "fa" || value.startsWith("fa-");
}

export function pickPersianVoice<T extends { lang: string }>(voices: readonly T[]): T | null {
  return voices.find((voice) => isPersianVoiceLang(voice.lang)) ?? null;
}

export function isEnglishVoiceLang(lang: string): boolean {
  const value = lang.trim().toLowerCase().replace(/_/g, "-");
  return value === "en" || value.startsWith("en-");
}

export function pickEnglishVoice<T extends { lang: string }>(voices: readonly T[]): T | null {
  return voices.find((voice) => isEnglishVoiceLang(voice.lang)) ?? null;
}

export function pickVoiceForLang<T extends { lang: string }>(voices: readonly T[], lang: "fa" | "en"): T | null {
  return lang === "en" ? pickEnglishVoice(voices) : pickPersianVoice(voices);
}

/** Drops markdown the model uses, so playback reads the words. */
export function plainSpeechText(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*\|?\s*:?-{3,}[:|\-\s]*$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

/**
 * Puts a transcript into the question box. Existing text is kept so the user
 * can correct the result. Nothing here sends the question.
 */
export function joinTranscript(current: string, transcript: string): string {
  const next = transcript.replace(/\s+/g, " ").trim();
  if (!next) return current;
  if (!current.trim()) return next;
  return `${current.replace(/\s+$/, "")} ${next}`;
}
