'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { resolveSpeechLocale } from '@/lib/i18n/onboarding-languages';
import { Button } from '@/components/ui/button';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { cn } from '@/lib/utils';
import {
  mergeVoiceIntoComposer,
  processSpeechRecognitionResultEvent,
  shouldAutoRestartRecognition,
  VOICE_SILENCE_TIMEOUT_MS,
} from '@/lib/chat/speech-recognition-session';

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0?: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function canUseMediaRecorder(): boolean {
  return typeof window !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

/**
 * Voice controls for onboarding/owner chat.
 * Continuous Web Speech: finals accumulate through pauses; interim updates live in the composer.
 */
export function VoiceChatControls({
  languageCode,
  customLocale,
  composerValue,
  onComposerChange,
  maxLength,
  speakEnabled,
  onSpeakEnabledChange,
  lastAssistantText,
  unavailableHint,
}: {
  languageCode: string;
  customLocale?: string;
  composerValue: string;
  onComposerChange: (value: string) => void;
  /** Hard cap while dictating (e.g. logo notes). */
  maxLength?: number;
  speakEnabled: boolean;
  onSpeakEnabledChange: (v: boolean) => void;
  lastAssistantText?: string;
  unavailableHint?: string;
}) {
  const [speechReady, setSpeechReady] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const userWantsListeningRef = useRef(false);
  const basePrefixRef = useRef('');
  const spokenFinalRef = useRef('');
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composerValueRef = useRef(composerValue);
  const onComposerChangeRef = useRef(onComposerChange);
  const maxLengthRef = useRef(maxLength);
  const startRecognitionInstanceRef = useRef<(Ctor: SpeechRecognitionCtor) => void>(() => {});

  useEffect(() => {
    composerValueRef.current = composerValue;
    onComposerChangeRef.current = onComposerChange;
    maxLengthRef.current = maxLength;
  }, [composerValue, onComposerChange, maxLength]);

  const redetect = useCallback(() => {
    setSpeechReady(Boolean(getRecognition()));
    setMediaReady(canUseMediaRecorder());
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => redetect(), 0);
    if (typeof document === 'undefined') return () => window.clearTimeout(id);
    const onVis = () => redetect();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [redetect]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const pushComposerFromVoice = useCallback((spokenFinal: string, interim: string) => {
    const next = mergeVoiceIntoComposer(
      basePrefixRef.current,
      spokenFinal,
      interim,
      maxLengthRef.current
    );
    onComposerChangeRef.current(next);
  }, []);

  const armSilenceTimeout = useCallback(
    (stopFn: () => void) => {
      clearSilenceTimer();
      silenceTimerRef.current = setTimeout(() => {
        if (userWantsListeningRef.current) stopFn();
      }, VOICE_SILENCE_TIMEOUT_MS);
    },
    [clearSilenceTimer]
  );

  const stopListening = useCallback(() => {
    userWantsListeningRef.current = false;
    clearSilenceTimer();
    try {
      recRef.current?.stop();
    } catch {
      // already stopped
    }
    recRef.current = null;
    setListening(false);
  }, [clearSilenceTimer]);

  const startRecognitionInstance = useCallback(
    (Ctor: SpeechRecognitionCtor) => {
      const rec = new Ctor();
      recRef.current = rec;
      rec.lang = resolveSpeechLocale(languageCode, customLocale);
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        if (!userWantsListeningRef.current) return;
        const { spokenFinal, interim } = processSpeechRecognitionResultEvent(
          spokenFinalRef.current,
          event
        );
        spokenFinalRef.current = spokenFinal;
        pushComposerFromVoice(spokenFinal, interim);
        armSilenceTimeout(stopListening);
      };

      rec.onerror = (ev) => {
        if (ev.error === 'no-speech' || ev.error === 'aborted') return;
        userWantsListeningRef.current = false;
        clearSilenceTimer();
        setListening(false);
      };

      rec.onend = () => {
        if (!userWantsListeningRef.current) {
          setListening(false);
          return;
        }
        if (!shouldAutoRestartRecognition(false)) return;
        try {
          const NextCtor = getRecognition();
          if (!NextCtor || !userWantsListeningRef.current) {
            setListening(false);
            return;
          }
          startRecognitionInstanceRef.current(NextCtor);
          armSilenceTimeout(stopListening);
        } catch {
          setListening(false);
          userWantsListeningRef.current = false;
        }
      };

      try {
        rec.start();
        setListening(true);
        armSilenceTimeout(stopListening);
      } catch {
        userWantsListeningRef.current = false;
        setListening(false);
        setNotice(uiString(languageCode, 'micUnavailableTooltip'));
      }
    },
    [
      armSilenceTimeout,
      clearSilenceTimer,
      customLocale,
      languageCode,
      pushComposerFromVoice,
      stopListening,
    ]
  );

  useEffect(() => {
    startRecognitionInstanceRef.current = startRecognitionInstance;
  }, [startRecognitionInstance]);

  const tooltip =
    speechReady
      ? listening
        ? uiString(languageCode, 'voiceListeningStop')
        : 'Speak your answer'
      : mediaReady
        ? recording
          ? 'Stop recording'
          : unavailableHint ||
            `${uiString(languageCode, 'micUnavailableTooltip')} (record only — no auto-transcribe)`
        : unavailableHint || uiString(languageCode, 'micUnavailableTooltip');

  const stopMedia = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }, []);

  const toggleListen = useCallback(async () => {
    redetect();
    const Ctor = getRecognition();
    if (Ctor) {
      if (listening || userWantsListeningRef.current) {
        stopListening();
        return;
      }
      basePrefixRef.current = composerValueRef.current;
      spokenFinalRef.current = '';
      userWantsListeningRef.current = true;
      setNotice(null);
      startRecognitionInstance(Ctor);
      return;
    }

    if (canUseMediaRecorder()) {
      if (recording) {
        stopMedia();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          setNotice(uiString(languageCode, 'micRecordNoTranscribe'));
        };
        recorder.start();
        setRecording(true);
        setNotice(null);
      } catch {
        setNotice(uiString(languageCode, 'micUnavailableTooltip'));
      }
      return;
    }

    setNotice(unavailableHint || uiString(languageCode, 'micUnavailableTooltip'));
  }, [
    languageCode,
    listening,
    recording,
    redetect,
    startRecognitionInstance,
    stopListening,
    stopMedia,
    unavailableHint,
  ]);

  useEffect(() => {
    return () => {
      userWantsListeningRef.current = false;
      clearSilenceTimer();
      try {
        recRef.current?.stop();
      } catch {
        /* noop */
      }
    };
  }, [clearSilenceTimer]);

  useEffect(() => {
    if (!speakEnabled || !lastAssistantText || typeof window === 'undefined') return;
    const utter = new SpeechSynthesisUtterance(lastAssistantText.replace(/\*\*/g, ''));
    utter.lang = resolveSpeechLocale(languageCode, customLocale);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, [customLocale, languageCode, lastAssistantText, speakEnabled]);

  const active = listening || recording;
  const micActionable = speechReady || mediaReady;

  return (
    <div
      className="relative flex shrink-0 flex-col items-end gap-1"
      data-voice-chat-controls=""
    >
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          title={tooltip}
          aria-label={speechReady ? uiString(languageCode, 'voiceListeningStop') : 'Microphone'}
          aria-pressed={listening}
          data-testid="onboarding-voice-mic"
          onClick={() => void toggleListen()}
          className={cn(
            'h-11 w-11 shrink-0 p-0',
            active && 'border-amber-700 bg-amber-100 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50',
            !micActionable && 'opacity-80'
          )}
        >
          {active ? <MicOff className="h-4 w-4" aria-hidden /> : <Mic className="h-4 w-4" aria-hidden />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-11 w-11 shrink-0 p-0"
          title="Read replies aloud"
          aria-label={uiString(languageCode, 'readRepliesAloudAria')}
          onClick={() => onSpeakEnabledChange(!speakEnabled)}
        >
          {speakEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden />
          )}
        </Button>
      </div>
      {listening && (
        <p
          role="status"
          aria-live="polite"
          data-testid="voice-listening-status"
          className="max-w-[11rem] rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 sm:max-w-none dark:bg-amber-950 dark:text-amber-50"
        >
          {uiString(languageCode, 'voiceListeningLabel')}
        </p>
      )}
      {notice && !listening && (
        <span className="max-w-[12rem] truncate text-[10px] text-[var(--muted)] sm:max-w-none sm:text-xs">
          {notice}
        </span>
      )}
    </div>
  );
}