/** Browser recording stops at this length. The server enforces the byte ceiling below. */
export const MAX_RECORD_MS = 60_000;

/** Decoded audio ceiling: about one minute of speech at a modest bitrate. */
export const MAX_AUDIO_BYTES = 1_500_000;

/** Base64 length of MAX_AUDIO_BYTES (the byte count is divisible by 3). */
export const MAX_AUDIO_BASE64 = 2_000_000;

/** Same ceiling as a chat message, so a transcript still fits the question box. */
export const MAX_TRANSCRIPT_CHARS = 8_000;

/** JSON wrapper around the base64 audio. */
export const MAX_TRANSCRIBE_BODY = MAX_AUDIO_BASE64 + 10_000;
