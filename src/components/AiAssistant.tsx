import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  Loader2,
  MessageCircle,
  Mic,
  Play,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { SUPPORTED_LANGUAGES, useLanguage } from '../contexts/LanguageContext';
import { useCategories } from '../hooks/useCategories';
import { useDish } from '../hooks/useDish';
import { useDishes } from '../hooks/useDishes';
import { useSettings } from '../hooks/useSettings';
import {
  AiApiError,
  buildCompactMenuContext,
  requestSpeechAudio,
  streamChatReply,
  transcribeAudio,
  type ChatTurn,
  type RouteContextPayload,
} from '../services/aiService';
import type { Language } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

function parseRouteContext(pathname: string): RouteContextPayload {
  const match = pathname.match(/^\/dish\/([^/]+)(?:\/(ingredients|benefits))?/);
  if (!match) {
    return { page: 'menu', path: pathname };
  }
  const currentDishId = decodeURIComponent(match[1]);
  const section = match[2];
  if (section === 'ingredients') {
    return { page: 'dish-ingredients', path: pathname, currentDishId };
  }
  if (section === 'benefits') {
    return { page: 'dish-benefits', path: pathname, currentDishId };
  }
  return { page: 'dish-choice', path: pathname, currentDishId };
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function browserLocaleForLanguage(lang: Language): string {
  switch (lang) {
    case 'am':
      return 'am-ET';
    case 'om':
      return 'om-ET';
    default:
      return 'en-US';
  }
}

export function AiAssistant() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const { language, setLanguage } = useLanguage();
  const { ai, branding, t, l } = useSettings();

  const routeContext = useMemo(
    () => parseRouteContext(location.pathname),
    [location.pathname]
  );

  const { dishes } = useDishes();
  const { visibleCategories } = useCategories();
  const {
    dish: currentDish,
    ingredients,
    healthAspects,
    avoidWith,
  } = useDish(routeContext.currentDishId);

  const menuContext = useMemo(
    () =>
      buildCompactMenuContext({
        dishes,
        categories: visibleCategories,
        defaultCurrency: branding.defaultCurrency,
        language,
        currentDish,
        ingredients,
        healthAspects,
        avoidWith,
      }),
    [
      dishes,
      visibleCategories,
      branding.defaultCurrency,
      language,
      currentDish,
      ingredients,
      healthAspects,
      avoidWith,
    ]
  );

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [autoRead, setAutoRead] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fabRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef(true);
  const recordingCancelledRef = useRef(false);

  const assistantName = l(ai.assistantName).trim() || t('ai.defaultName');
  const greetingText = l(ai.greeting);
  const allowVoiceInput = ai.allowVoiceInput !== false;
  const allowSpokenReplies = ai.allowSpokenReplies !== false;
  const maxMessageChars =
    typeof ai.maxMessageLength === 'number' && Number.isFinite(ai.maxMessageLength)
      ? Math.max(50, Math.min(2000, Math.round(ai.maxMessageLength)))
      : 600;

  const hasActiveCurrentDish = Boolean(
    routeContext.currentDishId && currentDish && currentDish.available !== false
  );

  const suggestedChips = useMemo(() => {
    if (hasActiveCurrentDish) {
      return [
        t('ai.suggestDish1'),
        t('ai.suggestDish2'),
        t('ai.suggestDish3'),
      ];
    }
    return [t('ai.suggestMenu1'), t('ai.suggestMenu2'), t('ai.suggestMenu3')];
  }, [hasActiveCurrentDish, t]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [messages, typing, open, prefersReducedMotion]);

  const stopSpeechPlayback = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      mountedRef.current = false;
      recordingCancelledRef.current = true;
      abortRef.current?.abort();
      stopSpeechPlayback();
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore stop race on unmount
        }
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
  }, [stopSpeechPlayback]);

  useEffect(() => {
    if (!allowSpokenReplies) {
      stopSpeechPlayback();
      setAutoRead(false);
    }
  }, [allowSpokenReplies, stopSpeechPlayback]);

  useEffect(() => {
    if (!allowVoiceInput) {
      recordingCancelledRef.current = true;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore recorder stop race
        }
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setRecording(false);
    }
  }, [allowVoiceInput]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'input:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.setTimeout(() => {
        if (fabRef.current?.isConnected) {
          fabRef.current.focus();
        }
      }, 40);
    };
  }, [open]);

  const speakWithBrowserFallback = useCallback(
    (text: string, msgId: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatusNotice(t('ai.ttsUnavailable'));
        setSpeakingMessageId(null);
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();

      const voices = synth.getVoices();
      const targetLocale = browserLocaleForLanguage(language);
      const langPrefix = language;
      const matchingVoice = voices.find(
        (v) =>
          v.lang.toLowerCase() === targetLocale.toLowerCase() ||
          v.lang.toLowerCase().startsWith(`${langPrefix}-`) ||
          v.lang.toLowerCase() === langPrefix
      );

      if (!matchingVoice && language !== 'en') {
        setStatusNotice(t('ai.ttsUnavailable'));
        setSpeakingMessageId(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLocale;
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => {
        setSpeakingMessageId(null);
        setStatusNotice(t('ai.ttsUnavailable'));
      };
      setStatusNotice(t('ai.voiceFallbackNotice'));
      setSpeakingMessageId(msgId);
      synth.speak(utterance);
    },
    [language, t]
  );

  const speakMessage = useCallback(
    async (msgId: string, text: string) => {
      if (!text.trim()) return;
      if (speakingMessageId === msgId) {
        stopSpeechPlayback();
        return;
      }

      stopSpeechPlayback();
      setStatusNotice(null);
      setSpeakingMessageId(msgId);

      // Afaan Oromo is not natively supported by Gemini TTS; try Gemini for en/am and fall back gracefully
      if (language === 'om') {
        speakWithBrowserFallback(text, msgId);
        return;
      }

      try {
        const result = await requestSpeechAudio({ text, language });
        if (result.fallbackToBrowser || !result.audioBase64) {
          speakWithBrowserFallback(text, msgId);
          return;
        }

        const audio = new Audio(
          `data:${result.mimeType || 'audio/wav'};base64,${result.audioBase64}`
        );
        activeAudioRef.current = audio;
        audio.onended = () => {
          activeAudioRef.current = null;
          setSpeakingMessageId(null);
        };
        audio.onerror = () => {
          activeAudioRef.current = null;
          speakWithBrowserFallback(text, msgId);
        };
        await audio.play();
      } catch {
        speakWithBrowserFallback(text, msgId);
      }
    },
    [language, speakingMessageId, speakWithBrowserFallback, stopSpeechPlayback]
  );

  const sendMessageText = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      if (trimmed.length > maxMessageChars) {
        setStatusNotice(t('ai.errorTooLong'));
        return;
      }

      setStatusNotice(null);
      setInput('');
      setSending(true);
      setTyping(true);

      const userMsgId = `u-${Date.now()}`;
      const modelMsgId = `m-${Date.now() + 1}`;
      const historyPayload: ChatTurn[] = messages.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text: trimmed }]);

      const controller = new AbortController();
      abortRef.current = controller;
      let accumulated = '';
      let modelMsgCreated = false;

      try {
        await streamChatReply({
          message: trimmed,
          history: historyPayload,
          language,
          assistantName,
          hotelName: l(branding.hotelName),
          extraInstructions: ai.extraInstructions,
          maxMessageLength: maxMessageChars,
          routeContext,
          menuContext,
          signal: controller.signal,
          onChunk: (delta) => {
            accumulated += delta;
            if (!modelMsgCreated) {
              modelMsgCreated = true;
              setTyping(false);
              setMessages((prev) => [
                ...prev,
                { id: modelMsgId, role: 'model', text: accumulated },
              ]);
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelMsgId ? { ...m, text: accumulated } : m
                )
              );
            }
          },
        });

        if (!modelMsgCreated || !accumulated.trim()) {
          setStatusNotice(t('ai.errorNetwork'));
        } else if (allowSpokenReplies && autoRead) {
          void speakMessage(modelMsgId, accumulated);
        }
      } catch (error) {
        if ((error as { name?: string }).name === 'AbortError') return;
        if (error instanceof AiApiError && error.status === 429) {
          setStatusNotice(t('ai.errorRateLimit'));
        } else if (error instanceof AiApiError && error.code === 'MESSAGE_TOO_LONG') {
          setStatusNotice(t('ai.errorTooLong'));
        } else {
          setStatusNotice(t('ai.errorNetwork'));
        }
      } finally {
        if (mountedRef.current) {
          setTyping(false);
          setSending(false);
        }
        abortRef.current = null;
      }
    },
    [
      ai.extraInstructions,
      allowSpokenReplies,
      assistantName,
      autoRead,
      branding.hotelName,
      l,
      language,
      maxMessageChars,
      menuContext,
      messages,
      routeContext,
      sending,
      speakMessage,
      t,
    ]
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessageText(input);
  };

  const stopRecordingAndTranscribe = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setRecording(false);
  }, []);

  const handleMicToggle = async () => {
    if (recording) {
      stopRecordingAndTranscribe();
      return;
    }

    setStatusNotice(null);

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setStatusNotice(t('ai.micInsecure'));
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatusNotice(t('ai.micNotFound'));
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setStatusNotice(t('ai.micNotFound'));
      return;
    }

    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      recordingCancelledRef.current = false;

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stream?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        audioChunksRef.current = [];
        if (mountedRef.current) {
          setRecording(false);
          setStatusNotice(t('ai.micNotFound'));
        }
      };

      recorder.onstop = async () => {
        stream?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;

        if (recordingCancelledRef.current || !mountedRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        if (audioBlob.size < 400) {
          setStatusNotice(t('ai.micEmpty'));
          return;
        }

        setTranscribing(true);
        try {
          const transcript = await transcribeAudio({
            audioBlob,
            mimeType,
            language,
          });
          if (!mountedRef.current || recordingCancelledRef.current) return;
          if (!transcript) {
            setStatusNotice(t('ai.micEmpty'));
            return;
          }
          await sendMessageText(transcript);
        } catch (error) {
          if (!mountedRef.current) return;
          if (error instanceof AiApiError && error.status === 429) {
            setStatusNotice(t('ai.errorRateLimit'));
          } else {
            setStatusNotice(t('ai.errorNetwork'));
          }
        } finally {
          if (mountedRef.current) {
            setTranscribing(false);
          }
        }
      };

      recorder.start();
      setRecording(true);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      const errName = error instanceof Error ? error.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setStatusNotice(t('ai.micDenied'));
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setStatusNotice(t('ai.micNotFound'));
      } else {
        setStatusNotice(t('ai.micDenied'));
      }
    }
  };

  const handleClearChat = () => {
    recordingCancelledRef.current = true;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore recorder stop race
      }
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    abortRef.current?.abort();
    stopSpeechPlayback();
    setMessages([]);
    setRecording(false);
    setTranscribing(false);
    setTyping(false);
    setSending(false);
    setStatusNotice(null);
  };

  return (
    <>
      {/* Floating Animated Assistant Trigger */}
      <AnimatePresence>
        {!open && (
          <motion.button
            ref={fabRef}
            key="ai-fab"
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t('ai.openAria')}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    scale: 1,
                    boxShadow: [
                      'var(--accent-glow-soft)',
                      'var(--accent-glow-strong)',
                      'var(--accent-glow-soft)',
                    ],
                  }
            }
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            transition={{
              boxShadow: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
              duration: 0.2,
            }}
            className="fixed right-4 bottom-4 z-40 flex h-14 min-w-[56px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] sm:right-6 sm:bottom-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">{assistantName}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Panel: Bottom Sheet on Mobile, Side Panel on Desktop */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="ai-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-none sm:pointer-events-none"
          >
            <motion.section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={assistantName}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 28, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 24, scale: 0.98 }
              }
              transition={{
                duration: prefersReducedMotion ? 0 : 0.24,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(event) => event.stopPropagation()}
              className="pointer-events-auto fixed inset-x-0 bottom-0 flex max-h-[85vh] flex-col overflow-hidden rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[min(640px,84vh)] sm:w-[420px] sm:rounded-2xl"
            >
              {/* Mobile drag affordance */}
              <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
              </div>

              {/* Panel Header */}
              <header className="border-b border-[var(--border-subtle)] px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <MessageCircle
                      className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <h2 className="font-display truncate text-base font-semibold text-[var(--text-primary)]">
                      {assistantName}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {allowSpokenReplies && (
                      <button
                        type="button"
                        onClick={() => {
                          setAutoRead((prev) => {
                            if (prev) stopSpeechPlayback();
                            return !prev;
                          });
                        }}
                        aria-pressed={autoRead}
                        aria-label={t('ai.autoRead')}
                        title={t('ai.autoRead')}
                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                          autoRead
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        {autoRead ? (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <VolumeX className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">{t('ai.autoRead')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleClearChat}
                      aria-label={t('ai.clearChat')}
                      title={t('ai.clearChat')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only sm:not-sr-only">{t('ai.clearChat')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label={t('ai.closeAria')}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Synced Language Selector */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-surface)] p-1 sm:flex-nowrap">
                  {SUPPORTED_LANGUAGES.map((code) => {
                    const active = language === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLanguage(code)}
                        aria-pressed={active}
                        className={`min-h-[44px] flex-auto rounded-lg px-2 py-2 text-[11px] font-medium whitespace-nowrap transition-colors sm:flex-1 sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                          active
                            ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t(`lang.${code}`)}
                      </button>
                    );
                  })}
                </div>
              </header>

              {/* Scrollable Message Thread */}
              <div
                aria-live="polite"
                aria-relevant="additions"
                className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4"
              >
                {greetingText && (
                  <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
                    {greetingText}
                  </div>
                )}

                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isSpeaking = speakingMessageId === msg.id;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.18,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'rounded-tr-sm bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                            : 'rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {allowSpokenReplies && !isUser && msg.text.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => void speakMessage(msg.id, msg.text)}
                          aria-label={isSpeaking ? t('ai.stopAria') : t('ai.playAria')}
                          className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                        >
                          {isSpeaking ? (
                            <>
                              <Square className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                              <span>{t('ai.stopAria')}</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('ai.playAria')}</span>
                            </>
                          )}
                        </button>
                      )}
                    </motion.div>
                  );
                })}

                {typing && (
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>{t('ai.thinking')}</span>
                  </div>
                )}

                {transcribing && (
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>{t('ai.transcribing')}</span>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>

              {/* Suggested Question Chips (change per page) */}
              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-4 py-2.5">
                  {suggestedChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sending || recording || transcribing}
                      onClick={() => void sendMessageText(chip)}
                      className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Status / Voice / Error Notice */}
              {statusNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--text-secondary)]"
                >
                  {statusNotice}
                </div>
              )}

              {/* Recording Waveform Bar */}
              {allowVoiceInput && recording && (
                <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--accent-soft)] px-4 py-2">
                  <span className="text-xs font-medium text-[var(--accent-primary)]">
                    {t('ai.listening')}
                  </span>
                  <div className="flex h-5 items-center gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <motion.span
                        key={bar}
                        className="w-1 rounded-full bg-[var(--accent-primary)]"
                        animate={
                          prefersReducedMotion
                            ? { height: 10 }
                            : { height: [6, 18, 8, 16, 6] }
                        }
                        transition={{
                          duration: 0.9,
                          delay: bar * 0.12,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Input & Push-to-Talk Mic Bar */}
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
              >
                {allowVoiceInput && (
                  <button
                    type="button"
                    onClick={() => void handleMicToggle()}
                    disabled={sending || transcribing}
                    aria-label={
                      recording ? t('ai.micStopAria') : t('ai.micStartAria')
                    }
                    aria-pressed={recording}
                    className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                      recording
                        ? 'border-[var(--status-danger)] bg-[var(--status-danger)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {recording ? (
                      <Square className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Mic className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    )}
                  </button>
                )}

                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  maxLength={maxMessageChars}
                  disabled={sending || recording || transcribing}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={t('ai.inputPlaceholder')}
                  aria-label={t('ai.inputPlaceholder')}
                  className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/25 disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || sending || recording || transcribing}
                  aria-label={t('ai.sendAria')}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
