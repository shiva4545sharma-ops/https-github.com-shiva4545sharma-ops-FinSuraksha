import { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CreditCard,
  Landmark,
  Lock,
  PiggyBank,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet
} from 'lucide-react';
import type { AnimationSceneId, VideoCatalogEntry } from '../types/videoLearning';
import { buildSafeYouTubeThumbnailUrl } from '../services/videoValidation';

const SCENE_THEMES: Record<
  AnimationSceneId,
  {
    bgClass: string;
    iconBgClass: string;
    icon: typeof Landmark;
    accentIcon: typeof ShieldCheck;
  }
> = {
  'bank-account-works': {
    bgClass: 'from-sky-50 via-white to-emerald-50',
    iconBgClass: 'bg-[#164b78] text-white',
    icon: Landmark,
    accentIcon: Banknote
  },
  'deposit-withdraw': {
    bgClass: 'from-emerald-50 via-white to-sky-50',
    iconBgClass: 'bg-emerald-700 text-white',
    icon: Building2,
    accentIcon: Banknote
  },
  'atm-transactions': {
    bgClass: 'from-slate-100 via-white to-sky-50',
    iconBgClass: 'bg-[#164b78] text-white',
    icon: CreditCard,
    accentIcon: Lock
  },
  'upi-payments': {
    bgClass: 'from-emerald-50 via-white to-teal-50',
    iconBgClass: 'bg-emerald-700 text-white',
    icon: Smartphone,
    accentIcon: ShieldCheck
  },
  'suspicious-requests': {
    bgClass: 'from-amber-50 via-white to-rose-50',
    iconBgClass: 'bg-rose-700 text-white',
    icon: AlertTriangle,
    accentIcon: ShieldAlert
  },
  'monthly-budget': {
    bgClass: 'from-amber-50 via-white to-emerald-50',
    iconBgClass: 'bg-amber-700 text-white',
    icon: Wallet,
    accentIcon: PiggyBank
  },
  'how-savings-work': {
    bgClass: 'from-emerald-50 via-white to-amber-50',
    iconBgClass: 'bg-emerald-700 text-white',
    icon: PiggyBank,
    accentIcon: Banknote
  },
  'online-scams-trick': {
    bgClass: 'from-rose-50 via-white to-amber-50',
    iconBgClass: 'bg-rose-700 text-white',
    icon: ShieldAlert,
    accentIcon: AlertTriangle
  },
  'protect-personal-info': {
    bgClass: 'from-sky-50 via-white to-teal-50',
    iconBgClass: 'bg-[#164b78] text-white',
    icon: Lock,
    accentIcon: ShieldCheck
  }
};

interface LessonThumbnailProps {
  entry: VideoCatalogEntry;
  title: string;
  showPlayOverlay?: boolean;
  className?: string;
}

export function LessonThumbnail({
  entry,
  title,
  showPlayOverlay = true,
  className = ''
}: LessonThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const thumbUrl =
    entry.provider === 'youtube' && entry.youtubeVideoId
      ? buildSafeYouTubeThumbnailUrl(entry.youtubeVideoId)
      : null;

  if (thumbUrl && !imgFailed) {
    return (
      <div
        className={`relative aspect-video w-full overflow-hidden rounded-t-xl bg-slate-900 ${className}`}
      >
        <img
          src={thumbUrl}
          alt={title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
        {showPlayOverlay && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/25">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#164b78] shadow-md">
              <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
            </span>
          </div>
        )}
      </div>
    );
  }

  const sceneKey: AnimationSceneId = entry.animationSceneId ?? 'bank-account-works';
  const theme = SCENE_THEMES[sceneKey];
  const MainIcon = theme.icon;
  const AccentIcon = theme.accentIcon;

  return (
    <div
      className={`relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-t-xl border-b border-slate-200 bg-gradient-to-br ${theme.bgClass} p-4 ${className}`}
      role="img"
      aria-label={title}
    >
      {/* Subtle geometric classroom rings */}
      <svg
        viewBox="0 0 320 180"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        aria-hidden="true"
      >
        <circle cx="48" cy="36" r="46" fill="#0f4c81" fillOpacity="0.12" />
        <circle cx="272" cy="144" r="56" fill="#0d9488" fillOpacity="0.14" />
        <path
          d="M28 145 Q160 110 292 40"
          fill="none"
          stroke="#0f4c81"
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeOpacity="0.35"
        />
      </svg>

      <div className="relative z-10 flex items-center gap-4">
        <span
          className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm ${theme.iconBgClass}`}
        >
          <MainIcon className="h-8 w-8" aria-hidden="true" />
        </span>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs">
          <AccentIcon className="h-6 w-6" aria-hidden="true" />
        </span>
      </div>

      {showPlayOverlay && (
        <div className="pointer-events-none absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#164b78] shadow-sm">
          <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
