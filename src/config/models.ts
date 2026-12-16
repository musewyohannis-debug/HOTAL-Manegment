/**
 * Centralized Gemini model configuration.
 * All @google/genai model names live in this single file so upgrades
 * or substitutions never require searching across server or client modules.
 *
 * Note: All Gemini API calls run server-side (Express /api/* endpoints to be
 * implemented in Parts 5 and 7). The GEMINI_API_KEY must never be exposed in
 * browser code.
 */
export const GEMINI_MODELS = {
  /** Primary text & multimodal reasoning model (concierge chat & translation). */
  text: 'gemini-4-hydrogen',
  /** Audio-capable model for pre-recorded speech transcription. */
  transcribe: 'gemini-3.5-transcribe',
  /** General low-latency text-to-speech model for spoken responses. */
  tts: 'gemini-3.8-flash-lite-tts',
} as const;

export type GeminiModelRole = keyof typeof GEMINI_MODELS;
