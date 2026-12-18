import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Ban,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Gauge,
  HelpCircle,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  X,
  XCircle
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import {
  getAlertLocalizedContent,
  isValidHttpAdvisoryUrl
} from '../services/cyberAlertsService';
import { getLanguageProfile } from '../services/languageService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import type { CyberAlertRecord } from '../types/cyberAlerts';
import type { PageId } from '../types/navigation';
import { VoiceQuizControls } from './VoiceQuizControls';

interface AlertDetailModalProps {
  alert: CyberAlertRecord;
  onClose: () => void;
  onNavigate: (page: PageId, topic?: string) => void;
  autoSpeakOnOpen?: boolean;
}

export function AlertDetailModal({
  alert,
  onClose,
  onNavigate,
  autoSpeakOnOpen = false
}: AlertDetailModalProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const { isAlertQuizCompleted, markAlertQuizComplete } = useProgress();
  const audioState = useAudioPlayer();

  const {
    content: loc,
    displayedLanguage,
    isFallback,
    reviewedLanguages
  } = getAlertLocalizedContent(alert, currentLanguage.code);

  const [showTranscript, setShowTranscript] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const clipId = `cyber-alert-${alert.id}`;
  const isThisPlaying = audioState.activeId === clipId && audioState.status === 'playing';
  const isThisPaused = audioState.activeId === clipId && audioState.status === 'paused';
  const isThisLoading = audioState.activeId === clipId && audioState.status === 'loading';

  useEffect(() => {
    setQIndex(0);
    setSelectedOpt(null);
    setChecked(false);
    setScore(0);
    setFinished(false);
    setVoiceError(null);
  }, [alert.id]);

  useEffect(() => {
    if (autoSpeakOnOpen) {
      void handleListenAlert();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert.id, autoSpeakOnOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (audioPlayerService.getSnapshot().activeId === clipId) {
        stopSpeaking();
      }
    };
  }, [clipId, onClose]);

  const handleListenAlert = async () => {
    if (isThisPlaying) {
      pauseSpeaking();
      return;
    }
    if (isThisPaused) {
      resumeSpeaking();
      return;
    }
    setVoiceError(null);
    const fullText = `${loc.voiceScript} ${loc.recommendedSafetyActions.join(' ')}`;
    const res = await speakText({
      text: fullText,
      languageCode: displayedLanguage,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleReplayAlert = async () => {
    stopSpeaking();
    setVoiceError(null);
    const fullText = `${loc.voiceScript} ${loc.recommendedSafetyActions.join(' ')}`;
    const res = await speakText({
      text: fullText,
      languageCode: displayedLanguage,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  const questions = loc.quiz ?? [];
  const activeQ = questions[qIndex];
  const isCorrect = checked && activeQ && selectedOpt === activeQ.correct;
  const quizCompleted = isAlertQuizCompleted(alert.id);

  const severityMeta =
    alert.severity === 'high'
      ? {
          label: t('cyberAlerts.severity.high'),
          cls: 'border-rose-300 bg-rose-50 text-rose-900',
          icon: AlertOctagon
        }
      : alert.severity === 'medium'
        ? {
            label: t('cyberAlerts.severity.medium'),
            cls: 'border-amber-300 bg-amber-50 text-amber-900',
            icon: AlertTriangle
          }
        : {
            label: t('cyberAlerts.severity.awareness'),
            cls: 'border-sky-300 bg-sky-50 text-sky-900',
            icon: Info
          };
  const SevIcon = severityMeta.icon;

  const relatedLabels: Record<PageId, string> = {
    home: t('nav.home'),
    dashboard: t('nav.dashboard', { defaultValue: 'My Dashboard' }),
    banking: t('nav.banking'),
    'digital-payments': t('nav.digitalPayments'),
    'financial-literacy': t('nav.financialLiteracy'),
    'cyber-safety': t('nav.cyberSafety'),
    'learn-to-earn': t('nav.learnToEarn'),
    'watch-and-learn': t('nav.watchAndLearn'),
    'voice-assistant': t('nav.saathi'),
    'cyber-alerts': t('nav.cyberAlerts'),
    about: t('nav.aboutUs')
  };

  const safeAdvisoryUrl = isValidHttpAdvisoryUrl(alert.originalSourceUrl)
    ? alert.originalSourceUrl
    : 'https://cybercrime.gov.in/';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-5"
      role="presentation"
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-detail-title"
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label={t('common.close')}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Metadata Header (Clean unboxed typography + explicit severity icon/label) */}
        <div className="space-y-3 pr-10">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${severityMeta.cls}`}
            >
              <SevIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{severityMeta.label}</span>
            </span>

            <span className="text-slate-600">
              {t(`cyberAlerts.categories.${alert.category}`)}
            </span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t('cyberAlerts.verifiedBadge')}</span>
            </span>
          </div>

          <h2
            id="alert-detail-title"
            className="headline-balance text-2xl font-extrabold text-slate-900 sm:text-3xl"
          >
            {loc.title}
          </h2>

          <p className="text-base leading-relaxed text-slate-700">
            {loc.shortDescription}
          </p>

          {/* Source & Date Record */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-slate-200 py-3 text-xs text-slate-600">
            <span>
              <strong className="text-slate-800">{t('cyberAlerts.sourceLabel')}:</strong>{' '}
              {alert.originalSource}
            </span>
            <span className="tabular-nums">
              <strong className="text-slate-800">{t('cyberAlerts.publishedLabel')}:</strong>{' '}
              {alert.publishedDate}
            </span>
            <span className="tabular-nums">
              <strong className="text-slate-800">{t('cyberAlerts.retrievedLabel')}:</strong>{' '}
              {alert.retrievedDate.slice(0, 10)}
            </span>
            {alert.lastUpdatedDate && (
              <span className="tabular-nums">
                <strong className="text-slate-800">{t('cyberAlerts.updatedLabel')}:</strong>{' '}
                {alert.lastUpdatedDate}
              </span>
            )}
            <span>
              <strong className="text-slate-800">{t('cyberAlerts.languagesAvailLabel')}:</strong>{' '}
              {reviewedLanguages.map((c) => getLanguageProfile(c).nativeName).join(', ')}
            </span>
          </div>

          {isFallback && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <span>
                {t('cyberAlerts.translationFallbackNotice', {
                  selected: currentLanguage.nativeName,
                  displayed: getLanguageProfile(displayedLanguage).nativeName
                })}
              </span>
            </div>
          )}
        </div>

        {/* Section 9: Listen to Safety Alert (Phase 3 Voice Integration) */}
        <section
          aria-labelledby="listen-alert-heading"
          className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 id="listen-alert-heading" className="text-sm font-extrabold text-slate-900">
                {t('cyberAlerts.listenHeading')}
              </h3>
              <p className="text-xs text-slate-600">{t('cyberAlerts.listenSubtitle')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleListenAlert()}
                disabled={isThisLoading}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
                  isThisPlaying
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-[#164b78] text-white hover:bg-[#113a5e]'
                }`}
              >
                {isThisPlaying ? (
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : isThisPaused ? (
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isThisLoading
                    ? t('audioControls.loadingAudio')
                    : isThisPlaying
                      ? t('audioControls.pause')
                      : isThisPaused
                        ? t('audioControls.resume')
                        : t('cyberAlerts.listenBtn')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleReplayAlert()}
                disabled={isThisLoading}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#164b78]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('videoCenter.replayBtn')}</span>
              </button>

              {(isThisPlaying || isThisPaused) && (
                <button
                  type="button"
                  onClick={() => stopSpeaking()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-900 hover:bg-rose-100"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{t('audioControls.stop')}</span>
                </button>
              )}

              <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white p-1">
                <Gauge className="mx-1.5 h-4 w-4 text-slate-600" aria-hidden="true" />
                {(['normal', 'slow'] as AudioSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => handleSpeedChange(spd)}
                    aria-pressed={audioState.speed === spd}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      audioState.speed === spd
                        ? 'bg-[#164b78] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {spd === 'normal'
                      ? t('audioControls.speedNormal')
                      : t('audioControls.speedSlow')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                aria-expanded={showTranscript}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#164b78]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{t('videoCenter.transcriptToggle')}</span>
              </button>
            </div>
          </div>

          {voiceError && (
            <div
              role="status"
              className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <div>
                <p>{voiceError}</p>
                <p className="mt-1 text-slate-700">{t('cyberAlerts.writtenStillAvailable')}</p>
              </div>
            </div>
          )}

          {showTranscript && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold text-slate-700">
                {t('videoCenter.captionsHeading')}
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-800">
                {loc.captions.map((cap) => (
                  <li key={cap}>{cap}</li>
                ))}
              </ul>
              <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
                {loc.voiceScript}
              </p>
            </div>
          )}
        </section>

        {/* Section 10: Structured Cyber Safety Learning Breakdown */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-rose-700" aria-hidden="true" />
              <span>{t('cyberAlerts.whatIsThreatTitle')}</span>
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{loc.whatIsThreat}</p>
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              {loc.fictionalExample}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Eye className="h-5 w-5 text-amber-700" aria-hidden="true" />
              <span>{t('cyberAlerts.howToRecognizeTitle')}</span>
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              {loc.howToRecognize.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <span>{t('cyberAlerts.whatToDoTitle')}</span>
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-emerald-950">
              {loc.whatUsersShouldDo.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-rose-950">
              <Ban className="h-5 w-5 text-rose-700" aria-hidden="true" />
              <span>{t('cyberAlerts.neverShareTitle')}</span>
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm font-semibold leading-relaxed text-rose-950">
              {loc.neverShare.map((secret) => (
                <li key={secret}>{secret}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Links to Original Official Advisory, Related Lesson & FinSuraksha Saathi */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={safeAdvisoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#164b78] bg-white px-4 py-2 text-sm font-bold text-[#164b78] hover:bg-sky-50"
            >
              <span>{t('cyberAlerts.viewOriginalAdvisoryBtn')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
                onNavigate(alert.relatedPage);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78]"
            >
              <BookOpen className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
              <span>
                {t('cyberAlerts.relatedLessonBtn')}: {relatedLabels[alert.relatedPage]}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
              onNavigate('voice-assistant', loc.title);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <span>{t('cyberAlerts.askSaathiAboutAlert')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Short Alert Awareness Quiz */}
        {questions.length > 0 && (
          <section
            aria-labelledby="alert-quiz-heading"
            className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                <h3 id="alert-quiz-heading" className="text-lg font-extrabold text-slate-900">
                  {t('cyberAlerts.quizHeading')}
                </h3>
              </div>

              <div className="flex items-center gap-3 text-xs font-bold">
                {quizCompleted && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {t('progress.completedBadge')}
                  </span>
                )}
                <span className="tabular-nums text-slate-600">
                  {t('cyberSafety.questionLabel')} {qIndex + 1} {t('cyberSafety.of')}{' '}
                  {questions.length}
                </span>
              </div>
            </div>

            {finished ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-5">
                <p className="tabular-nums text-xl font-extrabold text-slate-900">
                  {t('cyberSafety.scoreSummary')}: {score} / {questions.length}
                </p>
                <p className="mt-1 text-sm font-medium text-emerald-800">
                  {t('cyberAlerts.quizSavedNote')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQIndex(0);
                    setSelectedOpt(null);
                    setChecked(false);
                    setScore(0);
                    setFinished(false);
                  }}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white hover:bg-[#113a5e]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t('cyberSafety.retakeQuiz')}</span>
                </button>
              </div>
            ) : (
              activeQ && (
                <div className="mt-4">
                  <VoiceQuizControls
                    track="cyber"
                    questionIndex={qIndex}
                    questionText={activeQ.q}
                    options={activeQ.options}
                    explanationText={checked ? activeQ.explanation : undefined}
                    checked={checked}
                    onSelectOptionByVoice={(idx) => {
                      if (!checked && idx >= 0 && idx < activeQ.options.length) {
                        setSelectedOpt(idx);
                      }
                    }}
                  />

                  <p className="text-base font-bold text-slate-900">{activeQ.q}</p>
                  <div className="mt-3 space-y-2" role="radiogroup" aria-label={activeQ.q}>
                    {activeQ.options.map((opt, idx) => {
                      const selected = selectedOpt === idx;
                      const right = checked && idx === activeQ.correct;
                      const wrong = checked && selected && idx !== activeQ.correct;

                      let optClass =
                        'border-slate-300 bg-white text-slate-800 hover:border-[#164b78]';
                      if (right) {
                        optClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                      } else if (wrong) {
                        optClass = 'border-rose-600 bg-rose-50 text-rose-950';
                      } else if (selected) {
                        optClass = 'border-[#164b78] bg-sky-50 text-[#113a5e]';
                      }

                      return (
                        <button
                          key={`${qIndex}-${opt}`}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={checked}
                          onClick={() => setSelectedOpt(idx)}
                          className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl border-2 px-4 py-2.5 text-left text-sm font-semibold transition-colors ${optClass}`}
                        >
                          <span className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                            {idx + 1}
                          </span>
                          <span className="flex-1">{opt}</span>
                          {right && (
                            <CheckCircle2
                              className="h-5 w-5 shrink-0 text-emerald-700"
                              aria-hidden="true"
                            />
                          )}
                          {wrong && (
                            <XCircle
                              className="h-5 w-5 shrink-0 text-rose-700"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {checked && (
                    <div
                      role="status"
                      className={`mt-3 rounded-xl border p-3.5 text-sm ${
                        isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : 'border-amber-300 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <p className="font-bold">
                        {isCorrect
                          ? t('videoCenter.quizCorrect')
                          : t('videoCenter.quizIncorrect')}
                      </p>
                      <p className="mt-1">{activeQ.explanation}</p>
                    </div>
                  )}

                  <div className="mt-4">
                    {!checked ? (
                      <button
                        type="button"
                        disabled={selectedOpt === null}
                        onClick={() => {
                          if (selectedOpt === null) return;
                          setChecked(true);
                          if (selectedOpt === activeQ.correct) {
                            setScore((s) => s + 1);
                          }
                          if (qIndex >= questions.length - 1) {
                            markAlertQuizComplete(alert.id);
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-45"
                      >
                        {t('cyberSafety.checkAnswer')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (qIndex + 1 < questions.length) {
                            setQIndex((i) => i + 1);
                            setSelectedOpt(null);
                            setChecked(false);
                          } else {
                            markAlertQuizComplete(alert.id);
                            setFinished(true);
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                      >
                        {qIndex + 1 < questions.length
                          ? t('cyberSafety.nextQuestion')
                          : t('videoCenter.finishQuizBtn')}
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </section>
        )}
      </div>
    </div>
  );
}
