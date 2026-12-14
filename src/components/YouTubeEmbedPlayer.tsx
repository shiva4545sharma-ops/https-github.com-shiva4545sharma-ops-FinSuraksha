import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ExternalLink,
  Languages,
  Play,
  Volume2
} from 'lucide-react';
import type { VideoCatalogEntry, VideoLanguageCode } from '../types/videoLearning';
import {
  buildSafeYouTubeEmbedUrl,
  buildSafeYouTubeWatchUrl
} from '../services/videoValidation';
import { LessonThumbnail } from './AnimatedLessonPreviewThumb';

interface YouTubeEmbedPlayerProps {
  entry: VideoCatalogEntry;
  localizedTitle: string;
  selectedLanguageCode: VideoLanguageCode;
  languageNames: Record<VideoLanguageCode, string>;
  onListenRegionalNarration: () => void;
}

export function YouTubeEmbedPlayer({
  entry,
  localizedTitle,
  selectedLanguageCode,
  languageNames,
  onListenRegionalNarration
}: YouTubeEmbedPlayerProps) {
  const { t } = useTranslation();
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const [embedErrored, setEmbedErrored] = useState(false);

  const videoId = entry.youtubeVideoId ?? '';
  const embedUrl = buildSafeYouTubeEmbedUrl(videoId, selectedLanguageCode);
  const watchUrl = buildSafeYouTubeWatchUrl(videoId) || entry.sourceUrl;

  const originalLangName = languageNames[entry.originalLanguage] ?? entry.originalLanguage;
  const selectedLangName = languageNames[selectedLanguageCode] ?? selectedLanguageCode;
  const isDifferentAudio = entry.originalLanguage !== selectedLanguageCode;
  const hasOfficialSubtitlesInSelected =
    entry.officialSubtitlesLanguages.includes(selectedLanguageCode);

  return (
    <div className="space-y-4">
      {/* Honest Language & Audio Disclosure */}
      <div
        className={`rounded-xl border p-3.5 text-sm ${
          isDifferentAudio
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-emerald-200 bg-emerald-50 text-emerald-950'
        }`}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Languages className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">
                {isDifferentAudio
                  ? t('videoCenter.originalAudioNotice', {
                      original: originalLangName,
                      selected: selectedLangName
                    })
                  : t('videoCenter.matchingAudioNotice', {
                      language: originalLangName
                    })}
              </p>
              <p className="mt-0.5 text-xs opacity-90">
                {hasOfficialSubtitlesInSelected
                  ? t('videoCenter.subtitlesAvailable', { language: selectedLangName })
                  : t('videoCenter.captionsAndVoiceNote', { language: selectedLangName })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onListenRegionalNarration}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#164b78] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#113a5e]"
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {t('videoCenter.listenRegionalBtn', { language: selectedLangName })}
            </span>
          </button>
        </div>
      </div>

      {/* Responsive 16:9 Player Stage (Never Autoplays on Open) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        {!playerLoaded ? (
          <div className="relative">
            <LessonThumbnail
              entry={entry}
              title={localizedTitle}
              showPlayOverlay={false}
              className="rounded-none"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/55 p-4 text-center">
              <button
                type="button"
                onClick={() => setPlayerLoaded(true)}
                className="inline-flex min-h-[56px] items-center gap-2.5 rounded-xl bg-white px-6 py-3.5 text-base font-extrabold text-[#164b78] shadow-lg transition-transform hover:scale-[1.02]"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>{t('videoCenter.loadVideoPlayer')}</span>
              </button>
              <p className="max-w-md text-xs font-medium text-slate-200">
                {t('videoCenter.privacyEmbedHint')}
              </p>
            </div>
          </div>
        ) : embedUrl && !embedErrored ? (
          <div className="aspect-video w-full">
            <iframe
              src={embedUrl}
              title={localizedTitle}
              className="h-full w-full border-0"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => setEmbedErrored(true)}
            />
          </div>
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-slate-900 p-6 text-center text-white">
            <AlertTriangle className="h-8 w-8 text-amber-400" aria-hidden="true" />
            <p className="max-w-md text-sm font-semibold">
              {t('videoCenter.embedBlockedFallback')}
            </p>
            <a
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#164b78]"
            >
              <span>{t('videoCenter.watchOnYouTube')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      {/* Always-accessible YouTube Direct Link & Credit */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {t('videoCenter.sourceLabel')}:{' '}
          <strong className="text-slate-900">{entry.sourceName}</strong>
        </span>
        <a
          href={watchUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[#164b78] hover:underline"
        >
          <span>{t('videoCenter.watchOnYouTube')}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
