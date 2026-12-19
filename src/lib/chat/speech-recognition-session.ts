/** Pause without speech before auto-stopping continuous recognition (ms). */
export const VOICE_SILENCE_TIMEOUT_MS = 9000;

export type SpeechRecognitionResultItem = {
  isFinal: boolean;
  0?: { transcript: string };
};

export type SpeechRecognitionResultEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultItem>;
};

/** Append only new finals from this event; keep the latest interim hypothesis. */
export function processSpeechRecognitionResultEvent(
  spokenFinal: string,
  event: SpeechRecognitionResultEventLike
): { spokenFinal: string; interim: string } {
  let deltaFinal = '';
  let interim = '';
  for (let i = event.resultIndex; i < event.results.length; i += 1) {
    const r = event.results[i];
    const t = r[0]?.transcript ?? '';
    if (!t) continue;
    if (r.isFinal) {
      deltaFinal += t;
    } else {
      interim = t;
    }
  }
  const merged = `${spokenFinal}${deltaFinal}`.replace(/\s+/g, ' ').trim();
  return {
    spokenFinal: merged,
    interim: interim.replace(/\s+/g, ' ').trim(),
  };
}

export function mergeVoiceIntoComposer(
  basePrefix: string,
  spokenFinal: string,
  interim: string,
  maxLength?: number
): string {
  const spoken = [spokenFinal, interim]
    .filter((part) => part.trim().length > 0)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  let combined = basePrefix;
  if (spoken) {
    combined = basePrefix.trim()
      ? `${basePrefix.trimEnd()} ${spoken}`
      : spoken;
  }
  if (maxLength !== undefined && combined.length > maxLength) {
    return combined.slice(0, maxLength);
  }
  return combined;
}

export function shouldAutoRestartRecognition(userRequestedStop: boolean): boolean {
  return !userRequestedStop;
}