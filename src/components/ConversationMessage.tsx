import { useTranslation } from 'react-i18next';
import { CheckCircle2, ShieldAlert, User, Volume2 } from 'lucide-react';
import type { AudioPlaybackStatus } from '../services/audioPlayerService';

export interface SaathiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenSummary?: string;
  steps?: string[];
  safetyNote?: string;
  suggestedFollowUps?: string[];
  languageCode: string;
}

interface ConversationMessageProps {
  message: SaathiChatMessage;
  audioStatus: AudioPlaybackStatus;
  activeAudioId: string | null;
  onPlayAudio: (clipId: string, textToSpeak: string, langCode: string) => void;
  onPauseAudio: () => void;
  onResumeAudio: () => void;
  onSelectFollowUp: (question: string) => void;
}

export function ConversationMessage({
  message,
  audioStatus,
  activeAudioId,
  onPlayAudio,
  onPauseAudio,
  onResumeAudio,
  onSelectFollowUp
}: ConversationMessageProps) {
  const { t } = useTranslation();

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-xl items-start gap-2.5 rounded-2xl bg-[#164b78] px-4 py-3 text-white">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-sky-200" aria-hidden="true" />
          <p className="text-base leading-relaxed">{message.text}</p>
        </div>
      </div>
    );
  }

  const clipId = `msg-${message.id}`;
  const isThisActive = activeAudioId === clipId;
  const isPlaying = isThisActive && audioStatus === 'playing';
  const isPaused = isThisActive && audioStatus === 'paused';

  const fullSpokenText = [
    message.spokenSummary || message.text,
    ...(message.steps || []),
    message.safetyNote || ''
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <span className="text-sm font-bold text-[#164b78]">
          {t('nav.saathi')}
        </span>

        <button
          type="button"
          onClick={() => {
            if (isPlaying) {
              onPauseAudio();
            } else if (isPaused) {
              onResumeAudio();
            } else {
              onPlayAudio(clipId, fullSpokenText, message.languageCode);
            }
          }}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            isPlaying
              ? 'border-emerald-700 bg-emerald-700 text-white'
              : 'border-slate-300 bg-slate-50 text-[#164b78] hover:border-[#164b78]'
          }`}
        >
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isPlaying
              ? t('audioControls.pause')
              : isPaused
                ? t('audioControls.resume')
                : t('saathi.speakerPlay')}
          </span>
        </button>
      </div>

      <p className="mt-3 text-base leading-relaxed text-slate-800">{message.text}</p>

      {Array.isArray(message.steps) && message.steps.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
          <p className="text-xs font-bold text-slate-600">
            {t('saathi.stepsTitle')}
          </p>
          <ol className="space-y-2">
            {message.steps.map((step, idx) => {
              const stepClipId = `msg-${message.id}-step-${idx}`;
              const stepPlaying =
                activeAudioId === stepClipId && audioStatus === 'playing';
              return (
                <li
                  key={`${step}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{step}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayAudio(stepClipId, step, message.languageCode)}
                    aria-label={`${t('audioControls.listenStep')}: ${step}`}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      stepPlaying
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-white text-[#164b78] hover:border-[#164b78]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {message.safetyNote && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>{message.safetyNote}</span>
        </div>
      )}

      {Array.isArray(message.suggestedFollowUps) &&
        message.suggestedFollowUps.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-bold text-slate-600">
              {t('saathi.followUpsTitle')}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {message.suggestedFollowUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => onSelectFollowUp(followUp)}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-left text-xs font-semibold text-[#164b78] transition-colors hover:border-[#164b78] hover:bg-white"
                >
                  {followUp}
                </button>
              ))}
            </div>
          </div>
        )}
    </article>
  );
}
