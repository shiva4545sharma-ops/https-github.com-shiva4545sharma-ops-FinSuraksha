import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import { BUILT_IN_VIDEO_CATALOG } from '../data/videoCatalog';
import {
  createAdminVideo,
  deleteAdminVideo,
  fetchAdminStatus,
  fetchAdminVideos,
  loginAdmin,
  logoutAdmin,
  mergeVideoCatalog,
  setAdminVideoPublishStatus,
  setupFirstRunAdmin,
  updateAdminVideo,
  type AdminStatusResponse,
  type CmsFeedResponse
} from '../services/videoCmsService';
import { extractYouTubeId, isSafeHttpUrl } from '../services/videoValidation';
import {
  VIDEO_CATEGORIES,
  VIDEO_LANGUAGE_CODES,
  type DifficultyLevel,
  type PublishStatus,
  type VideoCatalogEntry,
  type VideoCategoryId,
  type VideoLanguageCode
} from '../types/videoLearning';

interface AdminVideoManagerProps {
  onClose: () => void;
  onCatalogUpdated: () => void;
}

const LANGUAGE_LABELS: Record<VideoLanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  kn: 'ಕನ್ನಡ (Kannada)',
  te: 'తెలుగు (Telugu)',
  ta: 'தமிழ் (Tamil)',
  ml: 'മലയാളം (Malayalam)',
  mr: 'मराठी (Marathi)',
  or: 'ଓଡ଼ିଆ (Odia)'
};

export function AdminVideoManager({
  onClose,
  onCatalogUpdated
}: AdminVideoManagerProps) {
  const { t } = useTranslation();

  // Bearer token stored ONLY in React memory (never persisted in browser storage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<AdminStatusResponse | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminFeed, setAdminFeed] = useState<CmsFeedResponse>({
    customEntries: [],
    builtInOverrides: {}
  });
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Add / Edit Form State
  const [editingEntry, setEditingEntry] = useState<VideoCatalogEntry | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [shortDescEn, setShortDescEn] = useState('');
  const [category, setCategory] = useState<VideoCategoryId>('banking-basics');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [duration, setDuration] = useState('3 min');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [isBeginnerRecommended, setIsBeginnerRecommended] = useState(true);
  const [sourceName, setSourceName] = useState('Reserve Bank of India (RBI)');
  const [sourceUrl, setSourceUrl] = useState('');
  const [originalLanguage, setOriginalLanguage] = useState<VideoLanguageCode>('en');
  const [supportedLanguages, setSupportedLanguages] = useState<VideoLanguageCode[]>([
    'en',
    'hi',
    'kn',
    'te',
    'ta',
    'ml'
  ]);
  const [subtitleLanguages, setSubtitleLanguages] = useState<VideoLanguageCode[]>(['en']);
  const [publishStatus, setPublishStatus] = useState<PublishStatus>('published');
  const [narrationScript, setNarrationScript] = useState('');
  const [captionsText, setCaptionsText] = useState('');
  const [transcript, setTranscript] = useState('');

  // Optional regional language override fields
  const [regionalLang, setRegionalLang] = useState<VideoLanguageCode>('hi');
  const [regionalTitle, setRegionalTitle] = useState('');
  const [regionalDesc, setRegionalDesc] = useState('');
  const [regionalNarration, setRegionalNarration] = useState('');

  useEffect(() => {
    void fetchAdminStatus()
      .then(setStatusInfo)
      .catch(() =>
        setAuthError(t('videoAdmin.statusLoadError'))
      );
  }, [t]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const loadAdminCatalog = async (token: string) => {
    const feed = await fetchAdminVideos(token);
    setAdminFeed(feed);
  };

  const resetForm = () => {
    setEditingEntry(null);
    setTitleEn('');
    setShortDescEn('');
    setCategory('banking-basics');
    setYoutubeInput('');
    setDuration('3 min');
    setDifficulty('beginner');
    setIsBeginnerRecommended(true);
    setSourceName('Reserve Bank of India (RBI)');
    setSourceUrl('');
    setOriginalLanguage('en');
    setSupportedLanguages(['en', 'hi', 'kn', 'te', 'ta', 'ml']);
    setSubtitleLanguages(['en']);
    setPublishStatus('published');
    setNarrationScript('');
    setCaptionsText('');
    setTranscript('');
    setRegionalTitle('');
    setRegionalDesc('');
    setRegionalNarration('');
  };

  const startEditing = (entry: VideoCatalogEntry) => {
    setEditingEntry(entry);
    setTitleEn(entry.localized.en.title);
    setShortDescEn(entry.localized.en.shortDesc);
    setCategory(entry.category);
    setYoutubeInput(entry.youtubeVideoId ?? '');
    setDuration(entry.duration);
    setDifficulty(entry.difficulty);
    setIsBeginnerRecommended(entry.isBeginnerRecommended);
    setSourceName(entry.sourceName);
    setSourceUrl(entry.sourceUrl);
    setOriginalLanguage(entry.originalLanguage);
    setSupportedLanguages(entry.supportedExplanationLanguages);
    setSubtitleLanguages(entry.officialSubtitlesLanguages);
    setPublishStatus(entry.status);
    setNarrationScript(entry.localized.en.narrationScript);
    setCaptionsText(entry.localized.en.captions.join('\n'));
    setTranscript(entry.localized.en.transcript);
    const reg = entry.localized[regionalLang];
    setRegionalTitle(reg?.title ?? '');
    setRegionalDesc(reg?.shortDesc ?? '');
    setRegionalNarration(reg?.narrationScript ?? '');
    setFeedback(null);
  };

  const handleRegionalTabChange = (nextLang: VideoLanguageCode) => {
    setRegionalLang(nextLang);
    if (editingEntry) {
      const reg = editingEntry.localized[nextLang];
      setRegionalTitle(reg?.title ?? '');
      setRegionalDesc(reg?.shortDesc ?? '');
      setRegionalNarration(reg?.narrationScript ?? '');
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (statusInfo?.canClaimFirstRun) {
        if (passcodeInput.trim().length < 8) {
          throw new Error(t('videoAdmin.passcodeLengthError'));
        }
        if (passcodeInput !== confirmPasscodeInput) {
          throw new Error(t('videoAdmin.passcodeMismatchError'));
        }
        const { token } = await setupFirstRunAdmin(passcodeInput.trim());
        setAdminToken(token);
        setStatusInfo({ isConfigured: true, canClaimFirstRun: false, mode: 'local-setup' });
        await loadAdminCatalog(token);
      } else {
        const { token } = await loginAdmin(passcodeInput.trim());
        setAdminToken(token);
        await loadAdminCatalog(token);
      }
      setPasscodeInput('');
      setConfirmPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t('videoAdmin.authFailed'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await logoutAdmin(adminToken);
    }
    setAdminToken(null);
    resetForm();
  };

  const toggleArrayLanguage = (
    list: VideoLanguageCode[],
    setter: (next: VideoLanguageCode[]) => void,
    code: VideoLanguageCode
  ) => {
    if (list.includes(code)) {
      if (list.length > 1) setter(list.filter((c) => c !== code));
    } else {
      setter([...list, code]);
    }
  };

  const handleSaveEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setFeedback(null);

    const needsYoutube = !editingEntry || editingEntry.provider === 'youtube';
    if (needsYoutube && (!editingEntry || editingEntry.isCustomCms)) {
      const parsedId = extractYouTubeId(youtubeInput);
      if (!parsedId) {
        setFeedback({ type: 'err', text: t('videoAdmin.invalidYouTubeError') });
        return;
      }
    }

    if (sourceUrl.trim() && !isSafeHttpUrl(sourceUrl.trim())) {
      setFeedback({ type: 'err', text: t('videoAdmin.invalidUrlError') });
      return;
    }

    setSaving(true);
    try {
      const regionalPatch =
        regionalTitle.trim() || regionalDesc.trim() || regionalNarration.trim()
          ? {
              [regionalLang]: {
                ...(regionalTitle.trim() ? { title: regionalTitle.trim() } : {}),
                ...(regionalDesc.trim() ? { shortDesc: regionalDesc.trim() } : {}),
                ...(regionalNarration.trim()
                  ? { narrationScript: regionalNarration.trim() }
                  : {})
              }
            }
          : undefined;

      if (editingEntry) {
        await updateAdminVideo(adminToken, editingEntry.id, {
          title: titleEn.trim(),
          shortDesc: shortDescEn.trim(),
          category,
          ...(editingEntry.isCustomCms && youtubeInput.trim()
            ? { youtubeInput: youtubeInput.trim() }
            : {}),
          duration: duration.trim(),
          difficulty,
          isBeginnerRecommended,
          sourceName: sourceName.trim(),
          sourceUrl: sourceUrl.trim(),
          originalLanguage,
          supportedExplanationLanguages: supportedLanguages,
          officialSubtitlesLanguages: subtitleLanguages,
          status: publishStatus,
          narrationScript: narrationScript.trim(),
          captionsText,
          transcript: transcript.trim(),
          localized: regionalPatch
        });
        setFeedback({ type: 'ok', text: t('videoAdmin.updatedSuccess') });
      } else {
        await createAdminVideo(adminToken, {
          title: titleEn.trim(),
          shortDesc: shortDescEn.trim(),
          category,
          youtubeInput: youtubeInput.trim(),
          duration: duration.trim(),
          difficulty,
          isBeginnerRecommended,
          sourceName: sourceName.trim(),
          sourceUrl: sourceUrl.trim(),
          originalLanguage,
          supportedExplanationLanguages: supportedLanguages,
          officialSubtitlesLanguages: subtitleLanguages,
          status: publishStatus,
          narrationScript: narrationScript.trim() || shortDescEn.trim(),
          captionsText,
          transcript: transcript.trim() || narrationScript.trim() || shortDescEn.trim(),
          localized: regionalPatch
        });
        setFeedback({ type: 'ok', text: t('videoAdmin.createdSuccess') });
      }

      await loadAdminCatalog(adminToken);
      onCatalogUpdated();
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('videoAdmin.saveFailed')
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (entry: VideoCatalogEntry) => {
    if (!adminToken) return;
    setFeedback(null);
    const nextStatus: PublishStatus = entry.status === 'published' ? 'draft' : 'published';
    try {
      await setAdminVideoPublishStatus(adminToken, entry.id, nextStatus);
      await loadAdminCatalog(adminToken);
      onCatalogUpdated();
      setFeedback({
        type: 'ok',
        text:
          nextStatus === 'published'
            ? t('videoAdmin.publishedNotice')
            : t('videoAdmin.unpublishedNotice')
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('videoAdmin.saveFailed')
      });
    }
  };

  const handleDeleteEntry = async (entry: VideoCatalogEntry) => {
    if (!adminToken) return;
    setFeedback(null);
    try {
      await deleteAdminVideo(adminToken, entry.id);
      await loadAdminCatalog(adminToken);
      onCatalogUpdated();
      if (editingEntry?.id === entry.id) resetForm();
      setFeedback({ type: 'ok', text: t('videoAdmin.deletedSuccess') });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('videoAdmin.saveFailed')
      });
    }
  };

  const allAdminEntries = mergeVideoCatalog(BUILT_IN_VIDEO_CATALOG, adminFeed, true);
  const parsedPreviewId = youtubeInput.trim() ? extractYouTubeId(youtubeInput) : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-cms-heading"
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#164b78]">
              {t('videoAdmin.kicker')}
            </p>
            <h2
              id="admin-cms-heading"
              className="mt-0.5 text-xl font-extrabold text-slate-900 sm:text-2xl"
            >
              {t('videoAdmin.title')}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {adminToken && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t('videoAdmin.signOutBtn')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.close')}</span>
            </button>
          </div>
        </header>

        {!adminToken ? (
          <div className="mx-auto max-w-md p-6 sm:p-10">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#164b78] text-white">
                  {statusInfo?.canClaimFirstRun ? (
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {statusInfo?.canClaimFirstRun
                      ? t('videoAdmin.firstRunTitle')
                      : t('videoAdmin.signInTitle')}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {statusInfo?.canClaimFirstRun
                      ? t('videoAdmin.firstRunDesc')
                      : t('videoAdmin.signInDesc')}
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="mt-5 space-y-4">
                <label className="block text-sm font-semibold text-slate-800">
                  <span>{t('videoAdmin.passcodeLabel')}</span>
                  <input
                    type="password"
                    required
                    minLength={statusInfo?.canClaimFirstRun ? 8 : 1}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder={t('videoAdmin.passcodePlaceholder')}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#164b78] focus:outline-none"
                  />
                </label>

                {statusInfo?.canClaimFirstRun && (
                  <label className="block text-sm font-semibold text-slate-800">
                    <span>{t('videoAdmin.confirmPasscodeLabel')}</span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPasscodeInput}
                      onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                      placeholder={t('videoAdmin.confirmPasscodePlaceholder')}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#164b78] focus:outline-none"
                    />
                  </label>
                )}

                {authError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {statusInfo?.canClaimFirstRun
                      ? t('videoAdmin.createAdminBtn')
                      : t('videoAdmin.signInBtn')}
                  </span>
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-12">
            {/* Add / Edit Video Form */}
            <form
              onSubmit={(e) => void handleSaveEntry(e)}
              className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <PlusCircle className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                  <span>
                    {editingEntry
                      ? t('videoAdmin.editVideoHeading')
                      : t('videoAdmin.addVideoHeading')}
                  </span>
                </h3>
                {editingEntry && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs font-bold text-[#164b78] hover:underline"
                  >
                    {t('videoAdmin.cancelEditBtn')}
                  </button>
                )}
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                    feedback.type === 'ok'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <label className="block text-xs font-bold text-slate-800">
                <span>{t('videoAdmin.titleFieldLabel')} *</span>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="block text-xs font-bold text-slate-800">
                <span>{t('videoAdmin.descFieldLabel')} *</span>
                <textarea
                  rows={2}
                  required
                  value={shortDescEn}
                  onChange={(e) => setShortDescEn(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.categoryFieldLabel')}</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as VideoCategoryId)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {VIDEO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t(`videoCenter.categories.${cat}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.durationFieldLabel')}</span>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 3 min"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              {(!editingEntry || editingEntry.isCustomCms) && (
                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.youtubeFieldLabel')} *</span>
                  <input
                    type="text"
                    required
                    value={youtubeInput}
                    onChange={(e) => setYoutubeInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or 11-char ID"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                  {youtubeInput.trim() && (
                    <span
                      className={`mt-1 block text-xs ${
                        parsedPreviewId ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {parsedPreviewId
                        ? `Verified YouTube ID: ${parsedPreviewId}`
                        : t('videoAdmin.invalidYouTubeError')}
                    </span>
                  )}
                </label>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.sourceNameLabel')}</span>
                  <input
                    type="text"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.sourceUrlLabel')}</span>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.originalLangLabel')}</span>
                  <select
                    value={originalLanguage}
                    onChange={(e) => setOriginalLanguage(e.target.value as VideoLanguageCode)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                  >
                    {VIDEO_LANGUAGE_CODES.map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.difficultyLabel')}</span>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                  >
                    <option value="beginner">{t('videoCenter.difficulty.beginner')}</option>
                    <option value="intermediate">{t('videoCenter.difficulty.intermediate')}</option>
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('videoAdmin.statusLabel')}</span>
                  <select
                    value={publishStatus}
                    onChange={(e) => setPublishStatus(e.target.value as PublishStatus)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                  >
                    <option value="published">{t('videoAdmin.statusPublished')}</option>
                    <option value="draft">{t('videoAdmin.statusDraft')}</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={isBeginnerRecommended}
                  onChange={(e) => setIsBeginnerRecommended(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>{t('videoAdmin.beginnerToggleLabel')}</span>
              </label>

              {/* Supported Explanation & Official Subtitle Languages */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs font-bold text-slate-800">
                  {t('videoAdmin.supportedLangsLabel')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {VIDEO_LANGUAGE_CODES.map((code) => (
                    <label key={code} className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={supportedLanguages.includes(code)}
                        onChange={() =>
                          toggleArrayLanguage(supportedLanguages, setSupportedLanguages, code)
                        }
                      />
                      <span>{code.toUpperCase()}</span>
                    </label>
                  ))}
                </div>

                <p className="pt-2 text-xs font-bold text-slate-800">
                  {t('videoAdmin.subtitleLangsLabel')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {VIDEO_LANGUAGE_CODES.map((code) => (
                    <label key={code} className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={subtitleLanguages.includes(code)}
                        onChange={() =>
                          toggleArrayLanguage(subtitleLanguages, setSubtitleLanguages, code)
                        }
                      />
                      <span>{code.toUpperCase()}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="block text-xs font-bold text-slate-800">
                <span>{t('videoAdmin.captionsFieldLabel')}</span>
                <textarea
                  rows={3}
                  value={captionsText}
                  onChange={(e) => setCaptionsText(e.target.value)}
                  placeholder={t('videoAdmin.captionsPlaceholder')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="block text-xs font-bold text-slate-800">
                <span>{t('videoAdmin.narrationFieldLabel')}</span>
                <textarea
                  rows={2}
                  value={narrationScript}
                  onChange={(e) => setNarrationScript(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="block text-xs font-bold text-slate-800">
                <span>{t('videoAdmin.transcriptFieldLabel')}</span>
                <textarea
                  rows={2}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>

              {/* Regional Override Editor */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    {t('videoAdmin.regionalOverrideLabel')}
                  </span>
                  <select
                    value={regionalLang}
                    onChange={(e) => handleRegionalTabChange(e.target.value as VideoLanguageCode)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-bold"
                  >
                    {VIDEO_LANGUAGE_CODES.filter((c) => c !== 'en').map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={regionalTitle}
                  onChange={(e) => setRegionalTitle(e.target.value)}
                  placeholder={t('videoAdmin.regionalTitlePlaceholder')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={regionalDesc}
                  onChange={(e) => setRegionalDesc(e.target.value)}
                  placeholder={t('videoAdmin.regionalDescPlaceholder')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
                <textarea
                  rows={2}
                  value={regionalNarration}
                  onChange={(e) => setRegionalNarration(e.target.value)}
                  placeholder={t('videoAdmin.regionalNarrationPlaceholder')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saving
                    ? t('videoAdmin.savingBtn')
                    : editingEntry
                      ? t('videoAdmin.saveUpdateBtn')
                      : t('videoAdmin.addVideoBtn')}
                </span>
              </button>
            </form>

            {/* Managed Video Catalog List */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {t('videoAdmin.catalogListHeading')} ({allAdminEntries.length})
                </h3>
              </div>

              <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
                {allAdminEntries.map((item) => {
                  const isCustom = Boolean(item.isCustomCms);
                  const hasOverride = Boolean(adminFeed.builtInOverrides[item.id]);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 ${
                        item.status === 'draft'
                          ? 'border-amber-300 bg-amber-50/50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-500">
                            {t(`videoCenter.categories.${item.category}`)} ·{' '}
                            {item.format === 'animation'
                              ? t('videoCenter.formatAnimation')
                              : t('videoCenter.formatVideo')}{' '}
                            ·{' '}
                            <span
                              className={
                                item.status === 'published'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }
                            >
                              {item.status === 'published'
                                ? t('videoAdmin.statusPublished')
                                : t('videoAdmin.statusDraft')}
                            </span>
                            {isCustom && ` · ${t('videoAdmin.customBadge')}`}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                            {item.localized.en.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-600">
                            {item.sourceName} · {item.originalLanguage.toUpperCase()}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditing(item)}
                            title={t('videoAdmin.editBtn')}
                            aria-label={`${t('videoAdmin.editBtn')}: ${item.localized.en.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#164b78] hover:text-[#164b78]"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleTogglePublish(item)}
                            title={
                              item.status === 'published'
                                ? t('videoAdmin.unpublishBtn')
                                : t('videoAdmin.publishBtn')
                            }
                            aria-label={
                              item.status === 'published'
                                ? `${t('videoAdmin.unpublishBtn')}: ${item.localized.en.title}`
                                : `${t('videoAdmin.publishBtn')}: ${item.localized.en.title}`
                            }
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#164b78] hover:text-[#164b78]"
                          >
                            {item.status === 'published' ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>

                          {(isCustom || hasOverride) && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteEntry(item)}
                              title={
                                isCustom
                                  ? t('videoAdmin.deleteBtn')
                                  : t('videoAdmin.resetOverrideBtn')
                              }
                              aria-label={`${t('videoAdmin.deleteBtn')}: ${item.localized.en.title}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
