import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Mic, X } from 'lucide-react';

interface VoicePlaceholderModalProps {
  open: boolean;
  onClose: () => void;
}

export function VoicePlaceholderModal({ open, onClose }: VoicePlaceholderModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const plannedPoints = t('voiceModal.plannedPoints', {
    returnObjects: true
  }) as string[];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-modal-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#164b78]">
            <Mic className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-emerald-700">
            {t('nav.voiceBadge')}
          </span>
        </div>

        <h2
          id="voice-modal-title"
          className="mt-4 text-2xl font-bold text-slate-900"
        >
          {t('voiceModal.title')}
        </h2>

        <p className="mt-2 text-base leading-relaxed text-slate-600">
          {t('voiceModal.desc')}
        </p>

        <h3 className="mt-5 text-sm font-bold text-slate-900">
          {t('voiceModal.plannedTitle')}
        </h3>

        <ul className="mt-3 space-y-2.5">
          {Array.isArray(plannedPoints) &&
            plannedPoints.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
        </ul>

        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          {t('voiceModal.note')}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[44px] w-full rounded-lg bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e]"
        >
          {t('voiceModal.closeBtn')}
        </button>
      </div>
    </div>
  );
}
