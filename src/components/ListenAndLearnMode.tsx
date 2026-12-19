import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Globe2,
  Landmark,
  MessageSquare,
  Pause,
  PhoneCall,
  PiggyBank,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Square,
  Volume2,
  X
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { askSaathiAssistant } from '../services/aiAssistantService';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import { getPriorityAudioLanguages } from '../services/languageService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';

interface ListenTopicCategory {
  id: 'banking' | 'upi' | 'savings' | 'earn' | 'safety' | 'emergency';
  title: string;
  shortCaption: string;
  steps: string[];
}

interface ListenAndLearnModeProps {
  onClose: () => void;
  onAskSaathi: (topic?: string) => void;
}

const TOPIC_VISUALS: Record<
  ListenTopicCategory['id'],
  { icon: typeof Landmark; badgeClass: string; borderClass: string }
> = {
  banking: {
    icon: Landmark,
    badgeClass: 'bg-sky-100 text-[#164b78]',
    borderClass: 'hover:border-[#164b78]'
  },
  upi: {
    icon: Smartphone,
    badgeClass: 'bg-emerald-100 text-emerald-800',
    borderClass: 'hover:border-emerald-700'
  },
  savings: {
    icon: PiggyBank,
    badgeClass: 'bg-amber-100 text-amber-800',
    borderClass: 'hover:border-amber-700'
  },
  earn: {
    icon: Briefcase,
    badgeClass: 'bg-indigo-100 text-indigo-800',
    borderClass: 'hover:border-indigo-700'
  },
  safety: {
    icon: ShieldCheck,
    badgeClass: 'bg-teal-100 text-teal-800',
    borderClass: 'hover:border-teal-700'
  },
  emergency: {
    icon: PhoneCall,
    badgeClass: 'bg-rose-100 text-rose-800',
    borderClass: 'hover:border-rose-700'
  }
};

export function ListenAndLearnMode({
  onClose,
  onAskSaathi
}: ListenAndLearnModeProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const { learningLevel } = useProgress();
  const audioState = useAudioPlayer();

  const [selectedTopicId, setSelectedTopicId] = useState<
    ListenTopicCategory['id'] | null
  >(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quickQuestion, setQuickQuestion] = useState('');
  const [quickAnswer, setQuickAnswer] = useState<{ text: string; spoken: string } | null>(null);
  const [askingQuick, setAskingQuick] = useState(false);
  const seqCancelledRef = useRef(false);

  const priorityLanguages = getPriorityAudioLanguages();
  const rawCategories = t('listenMode.categories', {
    returnObjects: true
  }) as ListenTopicCategory[];
  const categories = Array.isArray(rawCategories) ? rawCategories : [];
  const activeTopic =
    categories.find((cat) => cat.id === selectedTopicId) ?? null;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        seqCancelledRef.current = true;
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      seqCancelledRef.current = true;
      stopSpeaking();
    };
  }, [onClose]);

  const speakStepAt = async (
    topic: ListenTopicCategory,
    idx: number,
    autoAdvance: boolean
  ) => {
    const safeIdx = Math.max(0, Math.min(idx, topic.steps.length - 1));
    setStepIndex(safeIdx);
    setErrorMsg(null);
    seqCancelledRef.current = false;

    const text =
      safeIdx === 0
        ? `${topic.title}. ${topic.steps[safeIdx]}`
        : topic.steps[safeIdx];

    const res = await speakText({
      text,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: `listen-mode-${topic.id}-${safeIdx}`,
      onEnded: () => {
        if (
          autoAdvance &&
          !seqCancelledRef.current &&
          safeIdx + 1 < topic.steps.length
        ) {
          void speakStepAt(topic, safeIdx + 1, true);
        }
      }
    });

    if (!res.ok && res.errorMessage) {
      setErrorMsg(res.errorMessage);
    }
  };

  const handleOpenTopic = (topic: ListenTopicCategory) => {
    setSelectedTopicId(topic.id);
    setStepIndex(0);
    void speakStepAt(topic, 0, false);
  };

  const handleBackToTopics = () => {
    seqCancelledRef.current = true;
    stopSpeaking();
    setSelectedTopicId(null);
    setStepIndex(0);
    setErrorMsg(null);
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  const isModeAudioActive = Boolean(
    audioState.activeId && audioState.activeId.startsWith('listen-mode-')
  );
  const isPlaying = isModeAudioActive && audioState.status === 'playing';
  const isPaused = isModeAudioActive && audioState.status === 'paused';
  const isLoading = isModeAudioActive && audioState.status === 'loading';

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="listen-mode-heading"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Bar: Title, Language Selector, Speed, Exit */}
        <header className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {t('saathi.kicker')}
            </p>
            <h2
              id="listen-mode-heading"
              className="mt-0.5 text-2xl font-extrabold text-slate-900 sm:text-3xl"
            >
              {t('listenMode.title')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {t('listenMode.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800">
              <Globe2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
              <select
                aria-label={t('common.languageLabel')}
                value={currentLanguage.code}
                onChange={(e) => {
                  seqCancelledRef.current = true;
                  stopSpeaking();
                  changeLanguage(
                    e.target.value as typeof currentLanguage.code
                  );
                }}
                className="cursor-pointer bg-transparent font-bold text-slate-900 focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <div
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white p-1"
              role="group"
              aria-label={t('audioControls.speedLabel')}
            >
              <Gauge className="mx-1.5 h-4 w-4 text-slate-600" aria-hidden="true" />
              <button
                type="button"
                onClick={() => handleSpeedChange('normal')}
                aria-pressed={audioState.speed === 'normal'}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  audioState.speed === 'normal'
                    ? 'bg-[#164b78] text-white'
                    : 'text-slate-700'
                }`}
              >
                {t('audioControls.speedNormal')}
              </button>
              <button
                type="button"
                onClick={() => handleSpeedChange('slow')}
                aria-pressed={audioState.speed === 'slow'}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  audioState.speed === 'slow'
                    ? 'bg-[#164b78] text-white'
                    : 'text-slate-700'
                }`}
              >
                {t('audioControls.speedSlow')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                seqCancelledRef.current = true;
                stopSpeaking();
                onClose();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t('listenMode.exitBtn')}</span>
            </button>
          </div>
        </header>

        {/* Quick 23-Language Selector (22 Eighth Schedule Languages + English) */}
        <div className="border-b border-slate-200 bg-white px-5 py-3 sm:px-8">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>22 Eighth Schedule Languages + English ({priorityLanguages.length})</span>
          </div>
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1 sm:max-h-none">
            {priorityLanguages.map((lang) => {
              const active = lang.code === currentLanguage.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  title={`${lang.englishName} (${lang.nativeName})`}
                  onClick={() => {
                    seqCancelledRef.current = true;
                    stopSpeaking();
                    changeLanguage(lang.code);
                  }}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? 'border-[#164b78] bg-[#164b78] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
                  }`}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-8">
          {!activeTopic ? (
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {t('listenMode.chooseTopic')}
              </h3>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const visual = TOPIC_VISUALS[cat.id] ?? TOPIC_VISUALS.banking;
                  const Icon = visual.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleOpenTopic(cat)}
                      className={`flex min-h-[168px] flex-col items-start justify-between rounded-2xl border-2 border-slate-200 bg-slate-50 p-6 text-left transition-all duration-150 hover:bg-white hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164b78] ${visual.borderClass}`}
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <span
                          className={`flex h-16 w-16 items-center justify-center rounded-2xl ${visual.badgeClass}`}
                        >
                          <Icon className="h-8 w-8" aria-hidden="true" />
                        </span>
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#164b78] shadow-xs">
                          <Volume2 className="h-6 w-6" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="mt-4">
                        <span className="block text-xl font-extrabold text-slate-900">
                          {cat.title}
                        </span>
                        <span className="mt-1 block text-sm font-medium text-slate-600">
                          {cat.shortCaption}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBackToTopics}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#164b78] hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t('listenMode.chooseTopic')}</span>
                </button>

                <span className="tabular-nums text-sm font-bold text-slate-700">
                  {t('audioControls.stepOf', {
                    current: stepIndex + 1,
                    total: activeTopic.steps.length
                  })}
                </span>
              </div>

              {/* Single-Step Audio Focus Card */}
              {(() => {
                const visual =
                  TOPIC_VISUALS[activeTopic.id] ?? TOPIC_VISUALS.banking;
                const Icon = visual.icon;
                const currentText =
                  activeTopic.steps[stepIndex] ?? activeTopic.title;

                return (
                  <div className="rounded-2xl border-2 border-[#164b78]/25 bg-slate-50 p-6 sm:p-8">
                    <div className="flex items-center gap-4">
                      <span
                        className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${visual.badgeClass}`}
                      >
                        <Icon className="h-8 w-8" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-2xl font-extrabold text-slate-900">
                          {activeTopic.title}
                        </h3>
                        <p className="mt-0.5 text-sm text-slate-600">
                          {activeTopic.shortCaption}
                        </p>
                      </div>
                    </div>

                    <p className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
                      {currentText}
                    </p>

                    {/* Giant Voice & Step Controls */}
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlaying) {
                            seqCancelledRef.current = true;
                            pauseSpeaking();
                            return;
                          }
                          if (isPaused) {
                            resumeSpeaking();
                            return;
                          }
                          void speakStepAt(activeTopic, stepIndex, true);
                        }}
                        disabled={isLoading}
                        className={`flex min-h-[60px] items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-base font-bold text-white transition-colors ${
                          isPlaying
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-[#164b78] hover:bg-[#113a5e]'
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-5 w-5" aria-hidden="true" />
                        ) : isPaused ? (
                          <Play className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-5 w-5" aria-hidden="true" />
                        )}
                        <span>
                          {isLoading
                            ? t('audioControls.loadingAudio')
                            : isPlaying
                              ? t('audioControls.pause')
                              : isPaused
                                ? t('audioControls.resume')
                                : t('listenMode.playTopic')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void speakStepAt(activeTopic, stepIndex, false)
                        }
                        disabled={isLoading}
                        className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78]"
                      >
                        <RotateCcw className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                        <span>{t('audioControls.repeatStep')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void speakStepAt(
                            activeTopic,
                            Math.max(0, stepIndex - 1),
                            false
                          )
                        }
                        disabled={stepIndex === 0 || isLoading}
                        className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78] disabled:opacity-45"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                        <span>{t('audioControls.prevStep')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void speakStepAt(
                            activeTopic,
                            Math.min(activeTopic.steps.length - 1, stepIndex + 1),
                            false
                          )
                        }
                        disabled={
                          stepIndex >= activeTopic.steps.length - 1 || isLoading
                        }
                        className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78] disabled:opacity-45"
                      >
                        <span>{t('audioControls.nextStep')}</span>
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    {(isPlaying || isPaused || isLoading) && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => {
                            seqCancelledRef.current = true;
                            stopSpeaking();
                          }}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-5 py-2.5 text-sm font-bold text-rose-900 hover:bg-rose-100"
                        >
                          <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                          <span>{t('audioControls.stop')}</span>
                        </button>
                      </div>
                    )}

                    {errorMsg && (
                      <p
                        role="alert"
                        className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const q = quickQuestion.trim();
                          if (!q || askingQuick) return;
                          setAskingQuick(true);
                          setErrorMsg(null);
                          void askSaathiAssistant({
                            message: q,
                            languageCode: currentLanguage.code,
                            history: [],
                            contextTopic: activeTopic.title,
                            learningLevel
                          })
                            .then((res) => {
                              setQuickAnswer({
                                text: res.reply,
                                spoken: res.spokenSummary || res.reply
                              });
                              setQuickQuestion('');
                              void speakText({
                                text: res.spokenSummary || res.reply,
                                languageCode: res.languageCode,
                                speed: audioPlayerService.getSnapshot().speed,
                                activeId: `listen-quick-${Date.now()}`
                              });
                            })
                            .catch((err) => {
                              setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Saathi.');
                            })
                            .finally(() => setAskingQuick(false));
                        }}
                        className="flex flex-col gap-2 sm:flex-row"
                      >
                        <input
                          type="text"
                          value={quickQuestion}
                          onChange={(e) => setQuickQuestion(e.target.value)}
                          placeholder={`Ask a question about ${activeTopic.title} in ${currentLanguage.nativeName}...`}
                          className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={askingQuick || !quickQuestion.trim()}
                          className="min-h-[46px] shrink-0 rounded-xl bg-[#164b78] px-5 py-2 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-50"
                        >
                          {askingQuick ? 'Thinking...' : 'Ask & Listen'}
                        </button>
                      </form>

                      {quickAnswer && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-900">
                          <p className="leading-relaxed">{quickAnswer.text}</p>
                          <button
                            type="button"
                            onClick={() =>
                              void speakText({
                                text: quickAnswer.spoken,
                                languageCode: currentLanguage.code,
                                speed: audioPlayerService.getSnapshot().speed,
                                activeId: `listen-quick-replay-${activeTopic.id}`
                              })
                            }
                            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Replay Answer</span>
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onAskSaathi(activeTopic.title)}
                        className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-emerald-700 px-6 py-3 text-base font-bold text-white hover:bg-emerald-800"
                      >
                        <MessageSquare className="h-5 w-5" aria-hidden="true" />
                        <span>{t('listenMode.askSaathiTopic')}</span>
                      </button>

                      {activeTopic.id === 'emergency' && (
                        <a
                          href="tel:1930"
                          className="inline-flex min-h-[52px] items-center gap-2.5 rounded-xl bg-rose-700 px-6 py-3 text-base font-bold text-white hover:bg-rose-800"
                        >
                          <PhoneCall className="h-5 w-5" aria-hidden="true" />
                          <span>{t('listenMode.helplineCall')}</span>
                        </a>
                      )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
