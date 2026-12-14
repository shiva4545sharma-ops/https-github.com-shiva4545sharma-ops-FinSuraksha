import { Loader2, Pause, Volume2 } from 'lucide-react';
import type { AudioPlaybackStatus } from '../services/audioPlayerService';

interface SpeakerButtonProps {
  status: AudioPlaybackStatus;
  isActive: boolean;
  idleLabel: string;
  loadingLabel?: string;
  playingLabel?: string;
  pausedLabel?: string;
  onClick: () => void;
  disabled?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
}

export function SpeakerButton({
  status,
  isActive,
  idleLabel,
  loadingLabel,
  playingLabel,
  pausedLabel,
  onClick,
  disabled = false,
  compact = false,
  iconOnly = false
}: SpeakerButtonProps) {
  const isLoading = isActive && status === 'loading';
  const isPlaying = isActive && status === 'playing';
  const isPaused = isActive && status === 'paused';

  const label = isLoading
    ? loadingLabel || idleLabel
    : isPlaying
      ? playingLabel || idleLabel
      : isPaused
        ? pausedLabel || idleLabel
        : idleLabel;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      aria-label={label}
      aria-pressed={isPlaying}
      title={label}
      className={`inline-flex items-center justify-center gap-2.5 rounded-xl border font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164b78] disabled:cursor-not-allowed disabled:opacity-55 ${
        iconOnly
          ? 'min-h-[44px] min-w-[44px] p-2.5'
          : compact
            ? 'min-h-[44px] px-4 py-2 text-sm'
            : 'min-h-[64px] px-6 py-4 text-base sm:min-h-[68px]'
      } ${
        isPlaying
          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
          : isPaused
            ? 'border-amber-600 bg-amber-50 text-amber-900 hover:bg-amber-100'
            : 'border-slate-300 bg-white text-[#164b78] hover:border-[#164b78] hover:bg-slate-50'
      }`}
    >
      {isLoading ? (
        <Loader2
          className={`${compact || iconOnly ? 'h-4 w-4' : 'h-6 w-6'} shrink-0 animate-spin`}
          aria-hidden="true"
        />
      ) : isPlaying ? (
        <Pause
          className={`${compact || iconOnly ? 'h-4 w-4' : 'h-6 w-6'} shrink-0`}
          aria-hidden="true"
        />
      ) : (
        <Volume2
          className={`${compact || iconOnly ? 'h-4 w-4' : 'h-6 w-6'} shrink-0`}
          aria-hidden="true"
        />
      )}
      {!iconOnly && <span>{label}</span>}
    </button>
  );
}
