import { ArrowRight, type LucideIcon } from 'lucide-react';

interface TopicCardProps {
  icon: LucideIcon;
  toneClass: string;
  meta: string;
  title: string;
  description: string;
  actionLabel: string;
  onSelect: () => void;
}

export function TopicCard({
  icon: Icon,
  toneClass,
  meta,
  title,
  description,
  actionLabel,
  onSelect
}: TopicCardProps) {
  return (
    <article className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${toneClass}`}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-right text-xs font-medium text-slate-500">
            {meta}
          </span>
        </div>

        <h3 className="mt-5 text-xl font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-base leading-relaxed text-slate-600">
          {description}
        </p>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onSelect}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#164b78] transition-colors duration-150 hover:border-[#164b78] hover:bg-[#164b78] hover:text-white"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
