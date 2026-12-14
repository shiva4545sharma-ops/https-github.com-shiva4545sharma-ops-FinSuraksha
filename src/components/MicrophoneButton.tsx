import { Loader2, Mic, Square } from 'lucide-react';
import type { SpeechRecognitionStatus } from '../services/speechRecognitionService';

interface MicrophoneButtonProps {
  status: SpeechRecognitionStatus;
  idleLabel: string;
  listeningLabel: string;
  requestingLabel: string;
  transcribingLabel: string;
  onClick: () => void;
  disabled?: boolean;
  compact?: boolean;
}

export function MicrophoneButton({
  status,
  idleLabel,
  listeningLabel,
  requestingLabel,
  transcribingLabel,
  onClick,
  disabled = false,
  compact = false
}: MicrophoneButtonProps) {
  const isListening = status === 'listening';
  const isBusy = status === 'requesting-mic' || status === 'transcribing';

  const label = isListening
    ? listeningLabel
    : status === 'requesting-mic'
      ? requestingLabel
      : status === 'transcribing'
        ? transcribingLabel
        : idleLabel;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isBusy}
      aria-pressed={isListening}
      aria-label={label}
      className={`inline-flex items-center justify-center gap-3 rounded-2xl font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164b78] disabled:cursor-not-allowed disabled:opacity-55 ${
        compact
          ? 'min-h-[48px] px-4 py-2.5 text-sm'
          : 'min-h-[64px] px-6 py-4 text-base sm:min-h-[68px]'
      } ${
        isListening
          ? 'bg-rose-700 text-white shadow-sm hover:bg-rose-800'
          : 'bg-[#164b78] text-white shadow-sm hover:bg-[#113a5e]'
      }`}
    >
      {isBusy ? (
        <Loader2
          className={`${compact ? 'h-5 w-5' : 'h-6 w-6'} shrink-0 animate-spin`}
          aria-hidden="true"
        />
      ) : isListening ? (
        <Square
          className={`${compact ? 'h-4 w-4' : 'h-5 w-5'} shrink-0 fill-current`}
          aria-hidden="true"
        />
      ) : (
        <Mic className={`${compact ? 'h-5 w-5' : 'h-6 w-6'} shrink-0`} aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}
