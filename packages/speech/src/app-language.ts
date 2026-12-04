// Speech follows the app language (Mac, 25 Nov 2026): the language picked in Settings → Language, or the
// phone's or computer's language, is the default for dictation and spoken replies. A choice the person made
// in voice settings wins. PURE, so mobile and desktop give the same answer.

import { runtimeVoiceLanguage, type RuntimeSpeechVoice, type SpeechLanguage } from './catalog.js';

const primary = (code: string): string => code.trim().toLowerCase().replace(/_/g, '-').split('-')[0] ?? '';

/**
 * The transcription language to use: the person's own pick when the model accepts it; else the app
 * language when the model accepts it; else auto-detect when the model offers it; else the model's only
 * language (an English-only model).
 */
export function transcriptionLanguageFor(
  appCode: string,
  languages: readonly SpeechLanguage[],
  picked?: string | null,
): string {
  const accepts = (code: string): boolean =>languages.some((language) => language.code === code);
  if (picked && accepts(picked)) return picked;
  const app = primary(appCode);
  if (accepts(app)) return app;
  if (accepts('auto')) return 'auto';
  return languages[0]?.code ?? 'en';
}

/** True when dictation in this app language needs a multilingual model (every language but English). */
export function needsMultilingualSpeech(appCode: string): boolean {
  return primary(appCode) !== 'en';
}

/**
 * The Whisper model id the quick download offers: the English-only build (`base.en`) for an English app,
 * the multilingual one (`base`) for every other language.
 */
export function whisperModelFor(appCode: string, size = 'base'): string {
  return needsMultilingualSpeech(appCode) ? size : `${size}.en`;
}

/**
 * The first voice that speaks the app language, in the runtime's order; undefined when none does.
 * Matches on the language alone, so app `en` takes an `en-US` voice and app `pt` a `pt-BR` one.
 */
export function voiceForAppLanguage<T extends RuntimeSpeechVoice>(
  voices: readonly T[],
  appCode: string,
): T | undefined {
  const app = primary(appCode);
  return voices.find((voice) => {
    const code = runtimeVoiceLanguage(voice)?.code;
    return code !== undefined && primary(code) === app;
  });
}
