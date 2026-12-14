import { AlertTriangle, CheckCircle2, Loader2, Mic, Pause, Volume2 } from 'lucide-react';

export type VoiceUiState =
  | 'ready'
  | 'requesting-mic'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'speaking'
  | 'paused'
  | 'error';

interface VoiceStatusProps {
  state: VoiceUiState;
  message: string;
  languageLabel: string;
}

export function VoiceStatus({ state, message, languageLabel }: VoiceUiStatePropsCompat) {
  const toneClasses =
    state === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-900'
      : state === 'listening'
        ? 'border-sky-300 bg-sky-50 text-[#123f65]'
        : state === 'speaking'
          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
          : state === 'paused'
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-slate-200 bg-slate-50 text-slate-800';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${toneClasses}`}
    >
      <div className="flex items-center gap-2.5">
        {state === 'listening' ? (
          <Mic className="h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
        ) : state === 'requesting-mic' || state === 'transcribing' || state === 'thinking' ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : state === 'speaking' ? (
          <Volume2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        ) : state === 'paused' ? (
          <Pause className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        ) : state === 'error' ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        )}
        <span>{message}</span>
      </div>

      <span className="text-xs font-semibold opacity-80">{languageLabel}</span>
    </div>
  );
}

type VoiceUiStatePropsCompat = VoiceStatusProps;
