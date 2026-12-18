import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Gauge,
  Globe2,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Trash2
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { askSaathiAssistant } from '../services/aiAssistantService';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import {
  getLanguageProfile,
  getPriorityAudioLanguages
} from '../services/languageService';
import {
  speechRecognitionService,
  type RecognitionEngine,
  type SpeechRecognitionStatus
} from '../services/speechRecognitionService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import {
  ConversationMessage,
  type SaathiChatMessage
} from './ConversationMessage';
import { MicrophoneButton } from './MicrophoneButton';
import { SpeakerButton } from './SpeakerButton';
import { VoiceStatus, type VoiceUiState } from './VoiceStatus';

interface VoiceAssistantProps {
  initialTopic?: string;
}

export function VoiceAssistant({ initialTopic }: VoiceAssistantProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const audioState = useAudioPlayer();

  const [messages, setMessages] = useState<SaathiChatMessage[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [recognisedDraft, setRecognisedDraft] = useState('');
  const [micStatus, setMicStatus] = useState<SpeechRecognitionStatus>('idle');
  const [recognitionMode, setRecognitionMode] = useState<RecognitionEngine>(() =>
    speechRecognitionService.isBrowserSpeechSupported() ? 'browser' : 'cloud'
  );
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [canOfferCloudRetry, setCanOfferCloudRetry] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const priorityLanguages = getPriorityAudioLanguages();
  const starterQuestions = t('saathi.starterQuestions', {
    returnObjects: true
  }) as string[];

  useEffect(() => {
    return () => {
      speechRecognitionService.stopListening(true);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const latestAssistantMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  const handleSpeedChange = (nextSpeed: AudioSpeed) => {
    audioPlayerService.setSpeed(nextSpeed);
  };

  const handlePlayAudio = async (
    clipId: string,
    textToSpeak: string,
    langCode: string
  ) => {
    setErrorMsg(null);
    const result = await speakText({
      text: textToSpeak,
      languageCode: langCode,
      speed: audioState.speed,
      activeId: clipId
    });
    if (!result.ok && result.errorMessage) {
      setErrorMsg(result.errorMessage);
    }
  };

  const handleSpeakLatest = async () => {
    const targetText = latestAssistantMsg
      ? [
          latestAssistantMsg.spokenSummary || latestAssistantMsg.text,
          ...(latestAssistantMsg.steps || []),
          latestAssistantMsg.safetyNote || ''
        ]
          .filter(Boolean)
          .join('. ')
      : t('saathi.greetingBanner');
    const targetLang = latestAssistantMsg?.languageCode ?? currentLanguage.code;
    const clipId = latestAssistantMsg
      ? `msg-${latestAssistantMsg.id}`
      : 'saathi-greeting';

    if (audioState.activeId === clipId && audioState.status === 'playing') {
      pauseSpeaking();
      return;
    }
    if (audioState.activeId === clipId && audioState.status === 'paused') {
      resumeSpeaking();
      return;
    }
    await handlePlayAudio(clipId, targetText, targetLang);
  };

  const handleRepeatLatest = async () => {
    if (!latestAssistantMsg) {
      await handleSpeakLatest();
      return;
    }
    const textToSpeak = [
      latestAssistantMsg.spokenSummary || latestAssistantMsg.text,
      ...(latestAssistantMsg.steps || []),
      latestAssistantMsg.safetyNote || ''
    ]
      .filter(Boolean)
      .join('. ');
    await handlePlayAudio(
      `msg-${latestAssistantMsg.id}`,
      textToSpeak,
      latestAssistantMsg.languageCode
    );
  };

  const handleMicToggle = async () => {
    setErrorMsg(null);
    setCanOfferCloudRetry(false);

    if (micStatus === 'listening') {
      speechRecognitionService.stopListening(false);
      return;
    }

    stopSpeaking();
    setRecognisedDraft('');

    await speechRecognitionService.startListening({
      languageCode: currentLanguage.code,
      preferCloud: recognitionMode === 'cloud',
      onStatusChange: (nextStatus) => {
        setMicStatus(nextStatus);
      },
      onInterimResult: (interim) => {
        setRecognisedDraft(interim);
      },
      onFinalResult: (transcript) => {
        setRecognisedDraft(transcript);
      },
      onError: (message, canUseCloud) => {
        setErrorMsg(message);
        setCanOfferCloudRetry(canUseCloud && recognitionMode !== 'cloud');
      }
    });
  };

  const submitQuestion = async (rawText: string) => {
    const question = rawText.trim();
    if (!question || isThinking) return;

    setErrorMsg(null);
    setRecognisedDraft('');
    setTypedInput('');
    stopSpeaking();

    const userMsg: SaathiChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: question,
      languageCode: currentLanguage.code
    };

    const nextHistory = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.text
    }));

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      const result = await askSaathiAssistant({
        message: question,
        languageCode: currentLanguage.code,
        history: nextHistory.slice(0, -1),
        contextTopic: initialTopic
      });

      const assistantMsg: SaathiChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: result.reply,
        spokenSummary: result.spokenSummary,
        steps: result.steps,
        safetyNote: result.safetyNote,
        suggestedFollowUps: result.suggestedFollowUps,
        languageCode: result.languageCode
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Automatically narrate the answer after an explicit question submit
      const spokenText = [
        result.spokenSummary || result.reply,
        ...result.steps,
        result.safetyNote || ''
      ]
        .filter(Boolean)
        .join('. ');

      const speakRes = await speakText({
        text: spokenText,
        languageCode: result.languageCode,
        speed: audioState.speed,
        activeId: `msg-${assistantMsg.id}`
      });
      if (!speakRes.ok && speakRes.errorMessage) {
        setErrorMsg(speakRes.errorMessage);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach FinSuraksha Saathi right now.'
      );
    } finally {
      setIsThinking(false);
    }
  };

  const handleClearConversation = () => {
    speechRecognitionService.stopListening(true);
    stopSpeaking();
    setMessages([]);
    setRecognisedDraft('');
    setTypedInput('');
    setErrorMsg(null);
  };

  const activeProfile = getLanguageProfile(currentLanguage.code);

  let uiState: VoiceUiState = 'ready';
  let uiMessage = t('saathi.statusReady');
  if (errorMsg || audioState.status === 'error') {
    uiState = 'error';
    uiMessage = errorMsg || audioState.errorMessage || t('saathi.statusUnavailable');
  } else if (micStatus === 'requesting-mic') {
    uiState = 'requesting-mic';
    uiMessage = t('saathi.statusRequestingMic');
  } else if (micStatus === 'listening') {
    uiState = 'listening';
    uiMessage = t('saathi.statusListening');
  } else if (micStatus === 'transcribing') {
    uiState = 'transcribing';
    uiMessage = t('saathi.statusTranscribing');
  } else if (isThinking) {
    uiState = 'thinking';
    uiMessage = t('saathi.statusThinking');
  } else if (audioState.status === 'playing' || audioState.status === 'loading') {
    uiState = 'speaking';
    uiMessage = t('saathi.statusSpeaking');
  } else if (audioState.status === 'paused') {
    uiState = 'paused';
    uiMessage = t('saathi.statusPaused');
  }

  return (
    <div className="space-y-6">
      {/* Control Deck: Language, Speed, Voice Input Mode, Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-emerald-700">
              {t('saathi.kicker')}
            </p>
            <h1 className="headline-balance mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
              {t('saathi.title')}
            </h1>
            <p className="mt-2 text-base leading-relaxed text-slate-600">
              {t('saathi.subtitle')}
            </p>
          </div>

          {/* Language Selector + Speed Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">
              <Globe2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
              <select
                aria-label={t('common.languageLabel')}
                value={currentLanguage.code}
                onChange={(e) =>
                  changeLanguage(e.target.value as typeof currentLanguage.code)
                }
                className="cursor-pointer bg-transparent pr-1 font-bold text-slate-900 focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </label>

            <div
              className="inline-flex items-center rounded-xl border border-slate-300 bg-slate-50 p-1"
              role="group"
              aria-label={t('audioControls.speedLabel')}
            >
              <Gauge className="mx-2 h-4 w-4 text-slate-600" aria-hidden="true" />
              <button
                type="button"
                onClick={() => handleSpeedChange('normal')}
                aria-pressed={audioState.speed === 'normal'}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  audioState.speed === 'normal'
                    ? 'bg-[#164b78] text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {t('audioControls.speedNormal')}
              </button>
              <button
                type="button"
                onClick={() => handleSpeedChange('slow')}
                aria-pressed={audioState.speed === 'slow'}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  audioState.speed === 'slow'
                    ? 'bg-[#164b78] text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {t('audioControls.speedSlow')}
              </button>
            </div>
          </div>
        </div>

        {/* All 22 Eighth Schedule Languages + English Quick Selector */}
        <div className="mt-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>22 Eighth Schedule Languages + English ({priorityLanguages.length})</span>
          </div>
          <div
            className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1 sm:max-h-none"
            role="group"
            aria-label={t('common.languageLabel')}
          >
            {priorityLanguages.map((lang) => {
              const selected = lang.code === currentLanguage.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  title={`${lang.englishName} (${lang.nativeName})`}
                  onClick={() => changeLanguage(lang.code)}
                  aria-pressed={selected}
                  className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors sm:text-sm ${
                    selected
                      ? 'border-[#164b78] bg-[#164b78] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
                  }`}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>

          {speechRecognitionService.isBrowserSpeechSupported() &&
            speechRecognitionService.isCloudRecordingSupported() && (
              <div
                className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
                role="group"
                aria-label="Voice input engine"
              >
                <button
                  type="button"
                  onClick={() => setRecognitionMode('browser')}
                  aria-pressed={recognitionMode === 'browser'}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    recognitionMode === 'browser'
                      ? 'bg-white text-[#164b78] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t('saathi.voiceModeBrowser')}
                </button>
                <button
                  type="button"
                  onClick={() => setRecognitionMode('cloud')}
                  aria-pressed={recognitionMode === 'cloud'}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    recognitionMode === 'cloud'
                      ? 'bg-white text-[#164b78] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t('saathi.voiceModeCloud')}
                </button>
              </div>
            )}
        </div>

        {/* Friendly Guidance + Large Primary Voice Controls */}
        <p className="mt-5 text-base font-semibold text-slate-800">
          {t('saathi.friendlyHint')}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <MicrophoneButton
            status={micStatus}
            idleLabel={t('saathi.micIdle')}
            listeningLabel={t('saathi.micListening')}
            requestingLabel={t('saathi.micRequesting')}
            transcribingLabel={t('saathi.micTranscribing')}
            onClick={handleMicToggle}
            disabled={isThinking}
          />

          <SpeakerButton
            status={audioState.status}
            isActive={
              audioState.activeId ===
              (latestAssistantMsg
                ? `msg-${latestAssistantMsg.id}`
                : 'saathi-greeting')
            }
            idleLabel={t('saathi.speakerPlay')}
            loadingLabel={t('audioControls.loadingAudio')}
            playingLabel={t('saathi.speakerReading')}
            pausedLabel={t('audioControls.resume')}
            onClick={handleSpeakLatest}
          />
        </div>

        {/* Secondary Audio Playback & Clear Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRepeatLatest}
            disabled={isThinking}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78] hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
            <span>{t('saathi.repeatBtn')}</span>
          </button>

          {audioState.status === 'playing' && (
            <button
              type="button"
              onClick={pauseSpeaking}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>{t('audioControls.pause')}</span>
            </button>
          )}

          {audioState.status === 'paused' && (
            <button
              type="button"
              onClick={resumeSpeaking}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{t('audioControls.resume')}</span>
            </button>
          )}

          {(audioState.status === 'playing' ||
            audioState.status === 'paused' ||
            audioState.status === 'loading') && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-900 hover:bg-rose-100"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>{t('audioControls.stop')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClearConversation}
            disabled={messages.length === 0 && !recognisedDraft && !typedInput}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-800 disabled:opacity-45"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('saathi.clearBtn')}</span>
          </button>
        </div>

        <div className="mt-4">
          <VoiceStatus
            state={uiState}
            message={uiMessage}
            languageLabel={`${activeProfile.nativeName} · ${activeProfile.bcp47}`}
          />
        </div>

        {canOfferCloudRetry && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                setRecognitionMode('cloud');
                setErrorMsg(null);
                setCanOfferCloudRetry(false);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#164b78] bg-sky-50 px-4 py-2 text-sm font-semibold text-[#164b78] hover:bg-sky-100"
            >
              <span>{t('saathi.voiceModeCloud')}</span>
            </button>
          </div>
        )}

        {/* Recognised Speech Review & Edit Box */}
        {recognisedDraft && (
          <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4">
            <label className="block text-sm font-bold text-[#123f65]">
              {t('saathi.recognisedLabel')}
              <textarea
                rows={2}
                value={recognisedDraft}
                onChange={(e) => setRecognisedDraft(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 focus:border-[#164b78]"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => submitQuestion(recognisedDraft)}
                disabled={isThinking || !recognisedDraft.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#164b78] px-5 py-2 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t('saathi.sendRecognised')}</span>
              </button>
              <button
                type="button"
                onClick={handleMicToggle}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('saathi.tryAgainMic')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Privacy Reminder */}
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>{t('saathi.privacyNote')}</span>
        </p>
      </section>

      {/* Conversation Area */}
      <section aria-label="Conversation" className="space-y-4">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">
              {t('saathi.emptyTitle')}
            </h2>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-600">
              {t('saathi.emptyDesc')}
            </p>

            <p className="mt-6 text-sm font-bold text-slate-800">
              {t('saathi.starterLabel')}
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.isArray(starterQuestions) &&
                starterQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitQuestion(q)}
                    disabled={isThinking}
                    className="min-h-[48px] rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-sm font-semibold text-[#164b78] transition-colors hover:border-[#164b78] hover:bg-white disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <ConversationMessage
                key={msg.id}
                message={msg}
                audioStatus={audioState.status}
                activeAudioId={audioState.activeId}
                onPlayAudio={handlePlayAudio}
                onPauseAudio={pauseSpeaking}
                onResumeAudio={resumeSpeaking}
                onSelectFollowUp={(q) => submitQuestion(q)}
              />
            ))}
            <div ref={chatEndRef} />
          </div>
        )}
      </section>

      {/* Text Input Fallback Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(typedInput);
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={t('saathi.inputPlaceholder')}
            aria-label={t('saathi.inputPlaceholder')}
            className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-[#164b78] focus:bg-white"
          />
          <button
            type="submit"
            disabled={isThinking || !typedInput.trim()}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#164b78] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#113a5e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{t('saathi.sendBtn')}</span>
          </button>
        </div>

        {errorMsg && (
          <p className="mt-3 flex items-start gap-2 text-sm font-medium text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </p>
        )}
      </form>
    </div>
  );
}
