import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bot,
  Eraser,
  Info,
  Loader2,
  Mic,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { DEFAULT_AI_SETTINGS } from '../../../data/sampleData';
import { useSettings } from '../../../hooks/useSettings';
import {
  fetchDishBundle,
  saveAiSettings,
  subscribeToAdminDishes,
  subscribeToCategories,
} from '../../../services/adminService';
import {
  buildCompactMenuContext,
  streamChatReply,
  type ChatTurn,
} from '../../../services/aiService';
import { localize } from '../../../services/settingsService';
import type {
  AiSettings,
  Category,
  Dish,
  DishBundle,
  Language,
} from '../../../types';
import {
  validateMaxLength,
  validateNumberRange,
  validateRequiredEnglish,
} from '../../../utils/adminValidation';
import { SaveCancelBar, useAdminToast } from '../AdminFeedback';
import { LocalizedField } from '../LocalizedField';

export interface AiSettingsSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

const MAX_EXTRA_INSTRUCTIONS = 4000;

const TEST_LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'om', label: 'Afaan Oromo' },
];

const QUICK_SAMPLE_QUESTIONS: Record<Language, string[]> = {
  en: [
    'What fasting or plant-based dishes do you serve?',
    'Which dish has the most protein?',
    'Is any dish spicy or unsuitable for allergies?',
  ],
  am: [
    'የጾም ወይም የእፅዋት ምግቦች የትኞቹ ናቸው?',
    'ከፍተኛ ፕሮቲን ያለው ምግብ የቱ ነው?',
  ],
  om: [
    'Nyaanni soomaa ykn biqilootaa kam faʼi?',
    'Nyaanni pirootiinii olaanaa qabu isa kami?',
  ],
};

function normalizeAiDraft(source: AiSettings): AiSettings {
  const rawLang = source.defaultLanguage;
  const defaultLanguage: Language =
    rawLang === 'en' || rawLang === 'am' || rawLang === 'om' ? rawLang : 'en';
  const maxMessageLength =
    typeof source.maxMessageLength === 'number' &&
    Number.isFinite(source.maxMessageLength)
      ? Math.max(50, Math.min(2000, Math.round(source.maxMessageLength)))
      : DEFAULT_AI_SETTINGS.maxMessageLength ?? 600;

  return {
    enabled: Boolean(source.enabled),
    assistantName: {
      en: source.assistantName?.en ?? DEFAULT_AI_SETTINGS.assistantName.en,
      am: source.assistantName?.am ?? '',
      om: source.assistantName?.om ?? '',
    },
    greeting: {
      en: source.greeting?.en ?? DEFAULT_AI_SETTINGS.greeting.en,
      am: source.greeting?.am ?? '',
      om: source.greeting?.om ?? '',
    },
    extraInstructions: source.extraInstructions ?? '',
    allowVoiceInput: source.allowVoiceInput !== false,
    allowSpokenReplies: source.allowSpokenReplies !== false,
    defaultLanguage,
    maxMessageLength,
  };
}

function aiEquals(a: AiSettings, b: AiSettings): boolean {
  return (
    a.enabled === b.enabled &&
    (a.assistantName.en ?? '').trim() === (b.assistantName.en ?? '').trim() &&
    (a.assistantName.am ?? '').trim() === (b.assistantName.am ?? '').trim() &&
    (a.assistantName.om ?? '').trim() === (b.assistantName.om ?? '').trim() &&
    (a.greeting.en ?? '').trim() === (b.greeting.en ?? '').trim() &&
    (a.greeting.am ?? '').trim() === (b.greeting.am ?? '').trim() &&
    (a.greeting.om ?? '').trim() === (b.greeting.om ?? '').trim() &&
    (a.extraInstructions ?? '').trim() === (b.extraInstructions ?? '').trim() &&
    (a.allowVoiceInput !== false) === (b.allowVoiceInput !== false) &&
    (a.allowSpokenReplies !== false) === (b.allowSpokenReplies !== false) &&
    (a.defaultLanguage ?? 'en') === (b.defaultLanguage ?? 'en') &&
    Number(a.maxMessageLength ?? 600) === Number(b.maxMessageLength ?? 600)
  );
}

interface TestChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export function AiSettingsSection({
  onDirtyChange,
  isOffline = false,
}: AiSettingsSectionProps) {
  const { labels } = useAdminLanguage();
  const { ai: savedAi, branding } = useSettings();
  const { showToast } = useAdminToast();

  const savedSnapshot = useMemo(() => normalizeAiDraft(savedAi), [savedAi]);
  const [draft, setDraft] = useState<AiSettings>(savedSnapshot);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const dirty = useMemo(() => !aiEquals(draft, savedSnapshot), [draft, savedSnapshot]);

  useEffect(() => {
    if (!dirty) {
      setDraft(savedSnapshot);
    }
  }, [savedSnapshot, dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const nameError =
    validateRequiredEnglish(draft.assistantName, 'Assistant Name') ||
    validateMaxLength(draft.assistantName.en, 100, 'Assistant Name');
  const greetingError = validateMaxLength(draft.greeting.en, 1000, 'Greeting');
  const instructionsError = validateMaxLength(
    draft.extraInstructions,
    MAX_EXTRA_INSTRUCTIONS,
    'Extra instructions'
  );
  const maxLenError = validateNumberRange(
    draft.maxMessageLength ?? 600,
    50,
    2000,
    'Max message length'
  );

  const hasValidationErrors = Boolean(
    nameError || greetingError || instructionsError || maxLenError
  );

  const handleSave = async () => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving AI settings.', 'error');
      return;
    }
    if (hasValidationErrors) {
      showToast(
        nameError ||
          greetingError ||
          instructionsError ||
          maxLenError ||
          'Please resolve validation errors first.',
        'error'
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await saveAiSettings(draft);
      showToast('AI Assistant settings saved.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save AI settings.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(savedSnapshot);
  };

  // ---------------------------------------------------------------------------
  // Live Saved Catalog Data for the "Test the assistant" Panel
  // ---------------------------------------------------------------------------
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [testTargetDishId, setTestTargetDishId] = useState<string>('');
  const [selectedDishBundle, setSelectedDishBundle] = useState<DishBundle | null>(
    null
  );
  const [testLang, setTestLang] = useState<Language>(
    savedSnapshot.defaultLanguage ?? 'en'
  );
  const userPickedTestLangRef = useRef(false);
  const [testInput, setTestInput] = useState('');
  const [testMessages, setTestMessages] = useState<TestChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!userPickedTestLangRef.current && savedSnapshot.defaultLanguage) {
      setTestLang(savedSnapshot.defaultLanguage);
    }
  }, [savedSnapshot.defaultLanguage]);

  useEffect(() => {
    const unsubDishes = subscribeToAdminDishes(
      (list) => setDishes(list),
      () => {}
    );
    const unsubCats = subscribeToCategories(
      (list) => setCategories(list),
      () => {}
    );
    return () => {
      unsubDishes();
      unsubCats();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!testTargetDishId) {
      setSelectedDishBundle(null);
      return;
    }
    void fetchDishBundle(testTargetDishId)
      .then((bundle) => {
        if (active) setSelectedDishBundle(bundle);
      })
      .catch(() => {
        if (active) setSelectedDishBundle(null);
      });
    return () => {
      active = false;
    };
  }, [testTargetDishId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [testMessages, streaming]);

  const savedAssistantName = localize(savedSnapshot.assistantName, testLang);
  const savedGreeting = localize(savedSnapshot.greeting, testLang);
  const savedMaxLen = savedSnapshot.maxMessageLength ?? 600;
  const availableDishes = useMemo(
    () => dishes.filter((d) => d.available),
    [dishes]
  );

  const sendTestQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || streaming) return;
    if (isOffline) {
      setTestError('Cannot reach the AI endpoint while offline.');
      return;
    }
    if (trimmed.length > savedMaxLen) {
      setTestError(
        `Question exceeds the saved max message length (${savedMaxLen} characters).`
      );
      return;
    }

    setTestError(null);
    setTestInput('');

    const userMsg: TestChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const modelMsgId = `m-${Date.now() + 1}`;
    const historyTurns: ChatTurn[] = testMessages
      .filter((m) => m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setTestMessages((prev) => [
      ...prev,
      userMsg,
      { id: modelMsgId, role: 'model', text: '' },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);

    try {
      const targetDish = selectedDishBundle?.dish ?? null;
      const menuContext = buildCompactMenuContext({
        dishes,
        categories,
        defaultCurrency: branding.defaultCurrency || 'ETB',
        language: testLang,
        currentDish: targetDish,
        ingredients: selectedDishBundle?.ingredients ?? [],
        healthAspects: selectedDishBundle?.healthAspects ?? [],
        avoidWith: selectedDishBundle?.avoidWith ?? [],
      });

      await streamChatReply({
        message: trimmed,
        history: historyTurns,
        language: testLang,
        assistantName: savedAssistantName,
        hotelName: localize(branding.hotelName, testLang),
        extraInstructions: savedSnapshot.extraInstructions,
        maxMessageLength: savedMaxLen,
        routeContext: targetDish
          ? {
              page: 'dish-choice',
              path: `/dish/${targetDish.id}`,
              currentDishId: targetDish.id,
            }
          : {
              page: 'menu',
              path: '/menu',
            },
        menuContext,
        signal: controller.signal,
        onChunk: (delta) => {
          setTestMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsgId ? { ...m, text: m.text + delta } : m
            )
          );
        },
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      const message =
        err instanceof Error ? err.message : 'Assistant request failed.';
      setTestError(message);
      setTestMessages((prev) =>
        prev.filter((m) => !(m.id === modelMsgId && m.text.trim() === ''))
      );
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleTestSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendTestQuestion(testInput);
  };

  const handleClearTestChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setTestMessages([]);
    setTestError(null);
  };

  const instructionsLength = draft.extraInstructions.length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.ai.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.ai.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Configuration Form */}
        <div className="space-y-5 xl:col-span-7">
          {/* Status & Voice Toggles Card */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              {labels.sections.ai.availabilityHeading}
            </h2>

            {/* Master Enable Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
              <div className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Bot className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Enable AI Assistant on customer site</span>
                </span>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Shows the floating concierge button on the menu and dish screens (never on the Welcome screen).
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="h-5 w-5 shrink-0 accent-[var(--accent-primary)]"
              />
            </label>

            {/* Voice Input Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
              <div className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Mic className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Allow voice input</span>
                </span>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Lets guests speak questions into the microphone for transcription.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.allowVoiceInput !== false}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    allowVoiceInput: e.target.checked,
                  }))
                }
                className="h-5 w-5 shrink-0 accent-[var(--accent-primary)]"
              />
            </label>

            {/* Spoken Replies Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
              <div className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Allow spoken replies</span>
                </span>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Enables text-to-speech playback and the auto-read toggle on answers.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.allowSpokenReplies !== false}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    allowSpokenReplies: e.target.checked,
                  }))
                }
                className="h-5 w-5 shrink-0 accent-[var(--accent-primary)]"
              />
            </label>

            {/* Default Language & Max Message Length */}
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ai-default-language"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)] sm:text-sm"
                >
                  Default Assistant Language
                </label>
                <select
                  id="ai-default-language"
                  value={draft.defaultLanguage ?? 'en'}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultLanguage: e.target.value as Language,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="en">English (EN)</option>
                  <option value="am">Amharic (አማርኛ)</option>
                  <option value="om">Afaan Oromo (OM)</option>
                </select>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Fallback language when no guest language is chosen.
                </p>
              </div>

              <div>
                <label
                  htmlFor="ai-max-message-length"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)] sm:text-sm"
                >
                  Max Guest Message Length
                </label>
                <input
                  id="ai-max-message-length"
                  type="number"
                  min={50}
                  max={2000}
                  step={50}
                  value={draft.maxMessageLength ?? 600}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxMessageLength: Number(e.target.value),
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {maxLenError ? (
                  <p className="mt-1 text-xs text-[var(--status-danger)]">
                    {maxLenError}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Allowed range: 50 – 2,000 characters.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Assistant Name & Greeting */}
          <LocalizedField
            label="Assistant Name"
            value={draft.assistantName}
            onChange={(next) =>
              setDraft((prev) => ({ ...prev, assistantName: next }))
            }
            required
            maxLength={100}
            error={nameError}
            helperText="Displayed in the floating button and chat drawer header."
            context="Digital dining assistant display name"
            disabled={saving}
          />

          <LocalizedField
            label="Welcome Greeting"
            value={draft.greeting}
            onChange={(next) =>
              setDraft((prev) => ({ ...prev, greeting: next }))
            }
            required={false}
            multiline
            rows={2}
            maxLength={1000}
            error={greetingError}
            helperText="Shown at the top of the assistant panel before the guest sends a question."
            context="Hotel dining assistant greeting message"
            disabled={saving}
          />

          {/* Extra Instructions */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="ai-extra-instructions"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Hotel-Specific Instructions
              </label>
              <span
                className={`font-mono text-xs ${
                  instructionsLength > MAX_EXTRA_INSTRUCTIONS
                    ? 'font-semibold text-[var(--status-danger)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {instructionsLength} / {MAX_EXTRA_INSTRUCTIONS}
              </span>
            </div>

            <textarea
              id="ai-extra-instructions"
              rows={6}
              maxLength={MAX_EXTRA_INSTRUCTIONS}
              value={draft.extraInstructions}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  extraInstructions: e.target.value,
                }))
              }
              disabled={saving}
              placeholder="e.g., Wednesday & Friday are Ethiopian fasting days with expanded vegan options. Mild spice adjustments are available upon request. Please inform your server of severe nut or shellfish allergies."
              className="mt-2.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            />
            {instructionsError && (
              <p className="mt-1.5 text-xs text-[var(--status-danger)]">
                {instructionsError}
              </p>
            )}

            <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Info className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{labels.sections.ai.tipsHeading}</span>
              </p>
              <ul className="mt-1.5 space-y-1 pl-4">
                <li>• Hotel policies: room-service hours, halal/kosher prep, or shared kitchen cross-contact rules.</li>
                <li>• Spice levels: clarify which dishes can be prepared mild or extra hot upon request.</li>
                <li>• Fasting-day info: note Wednesday/Friday fasting specials or dairy/meat-free substitutions.</li>
              </ul>
            </div>
          </section>

          <SaveCancelBar
            dirty={dirty}
            saving={saving}
            disabled={hasValidationErrors || isOffline}
            onSave={() => void handleSave()}
            onCancel={handleDiscard}
          />
        </div>

        {/* Test the Assistant Panel (Text Only, uses CURRENT saved settings & data) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] xl:sticky xl:top-20 xl:col-span-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {labels.sections.ai.testHeading}
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {labels.sections.ai.testSubtitle}
              </p>
            </div>

            {testMessages.length > 0 && (
              <button
                type="button"
                onClick={handleClearTestChat}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{labels.sections.dishes.clearSelection}</span>
              </button>
            )}
          </div>

          {!savedSnapshot.enabled && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                The assistant is currently <strong>disabled</strong> on the customer site, though you can still test responses here.
              </span>
            </div>
          )}

          {dirty && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>
                You have unsaved edits in the form. Save changes first if you want the test panel to reflect them.
              </span>
            </div>
          )}

          {/* Language & Dish Context Controls */}
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Test Language
              </span>
              <div
                role="group"
                aria-label="Test assistant language"
                className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
              >
                {TEST_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      userPickedTestLangRef.current = true;
                      setTestLang(opt.code);
                    }}
                    className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                      testLang === opt.code
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="ai-test-dish-context"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Simulated Page Context
              </label>
              <select
                id="ai-test-dish-context"
                value={testTargetDishId}
                onChange={(e) => setTestTargetDishId(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
              >
                <option value="">Menu Page (All {availableDishes.length} live dishes)</option>
                {availableDishes.map((d) => (
                  <option key={d.id} value={d.id}>
                    Dish View: {localize(d.name, testLang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Chat Thread */}
          <div
            ref={chatScrollRef}
            className="mt-4 h-72 space-y-3 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
          >
            {/* Saved Greeting Banner */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3">
              <p className="text-[11px] font-semibold text-[var(--accent-primary)]">
                {savedAssistantName}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {savedGreeting || 'Ask me anything about our hotel menu.'}
              </p>
            </div>

            {testMessages.length === 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Try a quick question:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SAMPLE_QUESTIONS[testLang].map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={streaming || isOffline}
                      onClick={() => void sendTestQuestion(q)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {testMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap sm:text-sm ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  {msg.text || (
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Thinking...</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {testError && (
            <p role="alert" className="mt-2.5 text-xs text-[var(--status-danger)]">
              {testError}
            </p>
          )}

          {/* Text-only Input Form */}
          <form onSubmit={handleTestSubmit} className="mt-3 flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="ai-test-input" className="sr-only">
                Ask a test question
              </label>
              <input
                id="ai-test-input"
                type="text"
                value={testInput}
                maxLength={savedMaxLen}
                onChange={(e) => setTestInput(e.target.value)}
                disabled={streaming || isOffline}
                placeholder={`Ask ${savedAssistantName} in ${
                  TEST_LANG_OPTIONS.find((l) => l.code === testLang)?.label
                }...`}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={streaming || isOffline || testInput.trim().length === 0}
              aria-label="Send test question"
              className="inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {streaming ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Ask</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
