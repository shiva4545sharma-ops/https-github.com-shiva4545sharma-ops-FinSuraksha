import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, X } from 'lucide-react';
import type { LessonItem } from '../types/navigation';

interface LessonModalProps {
  lesson: LessonItem | null;
  onClose: () => void;
}

export function LessonModal({ lesson, onClose }: LessonModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!lesson) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson, onClose]);

  if (!lesson) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lesson-modal-title"
        className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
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

        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <span>{lesson.category}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.time}</span>
        </div>

        <h2
          id="lesson-modal-title"
          className="mt-2 pr-10 text-2xl font-bold text-slate-900"
        >
          {lesson.title}
        </h2>

        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {lesson.desc}
        </p>

        <h3 className="mt-6 text-base font-bold text-slate-900">
          {t('banking.modalRemember')}
        </h3>

        <ul className="mt-3 space-y-3">
          {lesson.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[44px] w-full rounded-lg bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e]"
        >
          {t('common.gotIt')}
        </button>
      </div>
    </div>
  );
}
