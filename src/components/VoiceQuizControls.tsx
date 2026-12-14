import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  Volume2
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import {
  speechRecognitionService,
  type SpeechRecognitionStatus
} from '../services/speechRecognitionService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';

interface VoiceQuizControlsProps {
  track: 'cyber' | 'banking';
  questionIndex: number;
  questionText: string;
  options: string[];
  explanationText?: string;
  checked: boolean;
  onSelectOptionByVoice: (optionIndex: number) => void;
}

const OPTION_KEYWORDS: Record<number, string[]> = {
  0: [
    '1',
    'one',
    'first',
    'option 1',
    'option one',
    'a',
    '१',
    'एक',
    'पहला',
    '೧',
    'ಒಂದು',
    'ಮೊದಲ',
    'ఒకటి',
    'మొదటి',
    'ஒன்று',
    'முதல்',
    'ഒന്ന്',
    'ആദ്യത്തെ'
  ],
  1: [
    '2',
    'two',
    'second',
    'option 2',
    'option two',
    'b',
    '२',
    'दो',
    'दूसरा',
    '೨',
    'ಎರಡು',
    'ಎರಡನೇ',
    'రెండు',
    'రెండవ',
    'இரண்டு',
    'இரண்டாவது',
    'രണ്ട്',
    'രണ്ടാമത്തെ'
  ],
  2: [
    '3',
    'three',
    'third',
    'option 3',
    'option three',
    'c',
    '३',
    'तीन',
    'तीसरा',
    '೩',
    'ಮೂರು',
    'ಮೂರನೇ',
    'మూడు',
    'మూడవ',
    'மூன்று',
    'மூன்றாவது',
    'മൂന്ന്',
    'മൂന്നാമത്തെ'
  ],
  3: ['4', 'four', 'fourth', 'option 4', 'd', '४', 'चार', '೪', 'ನಾಲ್ಕು']
};

function matchSpokenOptionIndex(transcript: string, options: string[]): number | null {
  const clean = transcript.toLowerCase().trim();
  if (!clean) return null;

  for (let idx = 0; idx < options.length; idx += 1) {
    const keywords = OPTION_KEYWORDS[idx] ?? [];
    for (const kw of keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex =
        kw.length <= 2
          ? new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i')
          : new RegExp(escaped, 'i');
      if (regex.test(clean)) {
        return idx;
      }
    }
  }

  for (let idx = 0; idx < options.length; idx += 1) {
    const optLower = options[idx].toLowerCase();
    const words = optLower.split(/\s+/).filter((w) => w.length >= 4);
    const matches = words.filter((w) => clean.includes(w));
    if (matches.length >= 2 || (words.length === 1 && matches.length === 1)) {
      return idx;
    }
  }

  return null;
}

export function VoiceQuizControls({
  track,
  questionIndex,
  questionText,
  options,
  explanationText,
  checked,
  onSelectOptionByVoice
}: VoiceQuizControlsProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const audioState = useAudioPlayer();

  const [micStatus, setMicStatus] = useState<SpeechRecognitionStatus>('idle');
  const [voiceFeedback, setVoiceFeedback] = useState<{
    type: 'info' | 'matched' | 'error';
    text: string;
  } | null>(null);

  const clipPrefix = `quiz-${track}-q${questionIndex}`;
  const isQuizAudioActive = Boolean(
    audioState.activeId && audioState.activeId.startsWith(clipPrefix)
  );
  const isPlaying = isQuizAudioActive && audioState.status === 'playing';
  const isPaused = isQuizAudioActive && audioState.status === 'paused';
  const isLoading = isQuizAudioActive && audioState.status === 'loading';

  useEffect(() => {
    setVoiceFeedback(null);
    speechRecognitionService.stopListening(true);
    setMicStatus('idle');
    const snap = audioPlayerService.getSnapshot();
    if (snap.activeId && snap.activeId.startsWith(`quiz-`)) {
      stopSpeaking();
    }
  }, [track, questionIndex]);

  useEffect(() => {
    return () => {
      speechRecognitionService.stopListening(true);
      const snap = audioPlayerService.getSnapshot();
      if (snap.activeId && snap.activeId.startsWith('quiz-')) {
        stopSpeaking();
      }
    };
  }, []);

  const handleReadQuestion = async () => {
    setVoiceFeedback(null);
    const optionsNarration = options
      .map((opt, idx) => `${idx + 1}. ${opt}`)
      .join('. ');
    const fullText = `${questionText}. ${optionsNarration}`;

    const res = await speakText({
      text: fullText,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: `${clipPrefix}-question`
    });
    if (!res.ok && res.errorMessage) {
      setVoiceFeedback({ type: 'error', text: res.errorMessage });
    }
  };

  const handleReadExplanation = async () => {
    if (!explanationText) return;
    setVoiceFeedback(null);
    const res = await speakText({
      text: explanationText,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: `${clipPrefix}-explanation`
    });
    if (!res.ok && res.errorMessage) {
      setVoiceFeedback({ type: 'error', text: res.errorMessage });
    }
  };

  const handleVoiceAnswer = async () => {
    if (micStatus === 'listening') {
      speechRecognitionService.stopListening(false);
      return;
    }

    stopSpeaking();
    setVoiceFeedback({ type: 'info', text: t('voiceQuiz.listeningChoice') });

    await speechRecognitionService.startListening({
      languageCode: currentLanguage.code,
      preferCloud: !speechRecognitionService.isBrowserSpeechSupported(),
      onStatusChange: (nextStatus) => {
        setMicStatus(nextStatus);
      },
      onFinalResult: (transcript) => {
        const matchedIdx = matchSpokenOptionIndex(transcript, options);
        if (matchedIdx !== null) {
          onSelectOptionByVoice(matchedIdx);
          setVoiceFeedback({
            type: 'matched',
            text: t('voiceQuiz.voiceMatched', { number: matchedIdx + 1 })
          });
        } else {
          setVoiceFeedback({
            type: 'error',
            text: `${t('voiceQuiz.voiceUnmatched')} ("${transcript}")`
          });
        }
      },
      onError: (msg) => {
        setVoiceFeedback({ type: 'error', text: msg });
      }
    });
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReadQuestion}
            disabled={isLoading}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#164b78] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#113a5e] disabled:opacity-60 sm:text-sm"
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isLoading
                ? t('audioControls.loadingAudio')
                : t('voiceQuiz.readQuestionOptions')}
            </span>
          </button>

          {checked && explanationText && (
            <button
              type="button"
              onClick={handleReadExplanation}
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-60 sm:text-sm"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('voiceQuiz.readExplanation')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleVoiceAnswer}
            disabled={micStatus === 'transcribing' || micStatus === 'requesting-mic'}
            aria-pressed={micStatus === 'listening'}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
              micStatus === 'listening'
                ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-800'
                : 'border-slate-300 bg-white text-slate-800 hover:border-[#164b78]'
            }`}
          >
            {micStatus === 'listening' ? (
              <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
            )}
            <span>
              {micStatus === 'listening'
                ? t('saathi.micListening')
                : t('voiceQuiz.answerByVoice')}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlaying && (
            <button
              type="button"
              onClick={pauseSpeaking}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('audioControls.pause')}</span>
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={resumeSpeaking}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('audioControls.resume')}</span>
            </button>
          )}

          {(isPlaying || isPaused || isLoading) && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t('audioControls.stop')}</span>
            </button>
          )}

          <div
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5"
            role="group"
            aria-label={t('audioControls.speedLabel')}
          >
            <Gauge className="mx-1.5 h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleSpeedChange('normal')}
              aria-pressed={audioState.speed === 'normal'}
              className={`min-h-[32px] rounded px-2 py-1 text-xs font-semibold ${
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
              className={`min-h-[32px] rounded px-2 py-1 text-xs font-semibold ${
                audioState.speed === 'slow'
                  ? 'bg-[#164b78] text-white'
                  : 'text-slate-700'
              }`}
            >
              {t('audioControls.speedSlow')}
            </button>
          </div>
        </div>
      </div>

      {voiceFeedback && (
        <p
          role="status"
          className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
            voiceFeedback.type === 'matched'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : voiceFeedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-sky-200 bg-sky-50 text-[#123f65]'
          }`}
        >
          {voiceFeedback.type === 'matched' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{voiceFeedback.text}</span>
        </p>
      )}
    </div>
  );
}
