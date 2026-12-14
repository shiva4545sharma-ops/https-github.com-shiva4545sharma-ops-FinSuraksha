import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  EyeOff,
  FileCheck2,
  History,
  KeyRound,
  Lock,
  LogOut,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle
} from 'lucide-react';
import {
  createAdminAlert,
  fetchAdminAlerts,
  isValidHttpAdvisoryUrl,
  mergeAlertsCatalog,
  refreshAdminAlertFeeds,
  reviewAdminAlert,
  updateAdminAlert
} from '../services/cyberAlertsService';
import { getLanguageProfile } from '../services/languageService';
import {
  fetchAdminStatus,
  loginAdmin,
  logoutAdmin,
  setupFirstRunAdmin,
  type AdminStatusResponse
} from '../services/videoCmsService';
import {
  ALERT_CATEGORIES,
  ALERT_LANGUAGES,
  type AlertCategoryId,
  type AlertFeedResponse,
  type AlertLocalizedContent,
  type AlertSeverity,
  type CyberAlertRecord,
  type TrustedSourceId
} from '../types/cyberAlerts';
import type { PageId } from '../types/navigation';
import type { VideoLanguageCode } from '../types/videoLearning';

interface AdminAlertsManagerProps {
  onClose: () => void;
  onCatalogUpdated: () => void;
}

type QueueFilter = 'all' | 'pending_review' | 'published' | 'draft' | 'rejected_withdrawn';

interface LangDraftState {
  reviewed: boolean;
  title: string;
  shortDescription: string;
  whatIsThreat: string;
  howToRecognizeText: string;
  whatUsersShouldDoText: string;
  neverShareText: string;
  actionsText: string;
  fictionalExample: string;
  voiceScript: string;
}

function emptyLangDraft(): LangDraftState {
  return {
    reviewed: false,
    title: '',
    shortDescription: '',
    whatIsThreat: '',
    howToRecognizeText: '',
    whatUsersShouldDoText: '',
    neverShareText: '',
    actionsText: '',
    fictionalExample: '',
    voiceScript: ''
  };
}

function createEmptyLangMap(): Record<VideoLanguageCode, LangDraftState> {
  return {
    en: emptyLangDraft(),
    hi: emptyLangDraft(),
    kn: emptyLangDraft(),
    te: emptyLangDraft(),
    ta: emptyLangDraft(),
    ml: emptyLangDraft()
  };
}

function splitLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitCommaOrLines(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminAlertsManager({
  onClose,
  onCatalogUpdated
}: AdminAlertsManagerProps) {
  const { t } = useTranslation();

  // Admin Bearer token stored strictly in React state memory (never persisted in browser storage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<AdminStatusResponse | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminFeed, setAdminFeed] = useState<AlertFeedResponse | null>(null);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);
  const [refreshingFeeds, setRefreshingFeeds] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add / Edit Form state
  const [editingAlert, setEditingAlert] = useState<CyberAlertRecord | null>(null);
  const [category, setCategory] = useState<AlertCategoryId>('new-cyber-advisories');
  const [severity, setSeverity] = useState<AlertSeverity>('medium');
  const [sourceId, setSourceId] = useState<TrustedSourceId | 'other-official'>('rbi');
  const [originalSource, setOriginalSource] = useState('RBI (Reserve Bank of India)');
  const [originalSourceUrl, setOriginalSourceUrl] = useState('https://www.rbi.org.in/');
  const [originalTitle, setOriginalTitle] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [publishedDate, setPublishedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [relatedPage, setRelatedPage] = useState<PageId>('cyber-safety');
  const [approveImmediately, setApproveImmediately] = useState(false);
  const [auditNote, setAuditNote] = useState('');

  // Multi-language tabs
  const [activeLangTab, setActiveLangTab] = useState<VideoLanguageCode>('en');
  const [langDrafts, setLangDrafts] = useState<Record<VideoLanguageCode, LangDraftState>>(
    createEmptyLangMap
  );

  useEffect(() => {
    void fetchAdminStatus()
      .then(setStatusInfo)
      .catch(() => setAuthError(t('alertAdmin.statusLoadError')));
  }, [t]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const loadFeed = async (token: string) => {
    const data = await fetchAdminAlerts(token);
    setAdminFeed(data);
  };

  const resetForm = () => {
    setEditingAlert(null);
    setCategory('new-cyber-advisories');
    setSeverity('medium');
    setSourceId('rbi');
    setOriginalSource('RBI (Reserve Bank of India)');
    setOriginalSourceUrl('https://www.rbi.org.in/');
    setOriginalTitle('');
    setOriginalContent('');
    setPublishedDate(new Date().toISOString().slice(0, 10));
    setRelatedPage('cyber-safety');
    setApproveImmediately(false);
    setAuditNote('');
    setActiveLangTab('en');
    setLangDrafts(createEmptyLangMap());
  };

  const startEditing = (alert: CyberAlertRecord) => {
    setEditingAlert(alert);
    setCategory(alert.category);
    setSeverity(alert.severity);
    setSourceId(alert.sourceId);
    setOriginalSource(alert.originalSource);
    setOriginalSourceUrl(alert.originalSourceUrl);
    setOriginalTitle(alert.originalTitle);
    setOriginalContent(alert.originalContent);
    setPublishedDate(alert.publishedDate);
    setRelatedPage(alert.relatedPage);
    setApproveImmediately(
      alert.verificationStatus === 'approved' && alert.publicationStatus === 'published'
    );
    setAuditNote('');
    setActiveLangTab('en');

    const nextDrafts = createEmptyLangMap();
    for (const code of ALERT_LANGUAGES) {
      const loc = alert.localized[code];
      if (loc) {
        nextDrafts[code] = {
          reviewed: loc.reviewed,
          title: loc.title,
          shortDescription: loc.shortDescription,
          whatIsThreat: loc.whatIsThreat,
          howToRecognizeText: loc.howToRecognize.join('\n'),
          whatUsersShouldDoText: loc.whatUsersShouldDo.join('\n'),
          neverShareText: loc.neverShare.join(', '),
          actionsText: loc.recommendedSafetyActions.join('\n'),
          fictionalExample: loc.fictionalExample,
          voiceScript: loc.voiceScript
        };
      }
    }
    setLangDrafts(nextDrafts);
    setFeedback(null);
  };

  const updateActiveLangField = <K extends keyof LangDraftState>(
    field: K,
    value: LangDraftState[K]
  ) => {
    setLangDrafts((prev) => ({
      ...prev,
      [activeLangTab]: {
        ...prev[activeLangTab],
        [field]: value
      }
    }));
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
        await loadFeed(token);
      } else {
        const { token } = await loginAdmin(passcodeInput.trim());
        setAdminToken(token);
        await loadFeed(token);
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

  const handleRefreshFeeds = async () => {
    if (!adminToken) return;
    setRefreshingFeeds(true);
    setFeedback(null);
    try {
      const res = await refreshAdminAlertFeeds(adminToken);
      await loadFeed(adminToken);
      onCatalogUpdated();
      setFeedback({
        type: 'ok',
        text: t('alertAdmin.refreshSuccess', { count: res.pendingCount })
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('alertAdmin.refreshError')
      });
    } finally {
      setRefreshingFeeds(false);
    }
  };

  const buildLocalizedPayload = () => {
    const out: Partial<Record<VideoLanguageCode, Partial<AlertLocalizedContent>>> = {};
    for (const code of ALERT_LANGUAGES) {
      const d = langDrafts[code];
      if (!d.title.trim() && !d.shortDescription.trim() && code !== 'en') {
        continue;
      }
      const actions = splitLines(d.actionsText);
      const steps = splitLines(d.whatUsersShouldDoText);
      const signs = splitLines(d.howToRecognizeText);
      const secrets = splitCommaOrLines(d.neverShareText);
      const shortDesc = d.shortDescription.trim() || originalContent.trim() || originalTitle.trim();
      const title = d.title.trim() || originalTitle.trim();

      out[code] = {
        reviewed: d.reviewed,
        title,
        shortDescription: shortDesc,
        whatIsThreat: d.whatIsThreat.trim() || shortDesc,
        ...(signs.length > 0 ? { howToRecognize: signs } : {}),
        ...(steps.length > 0 ? { whatUsersShouldDo: steps } : {}),
        ...(secrets.length > 0 ? { neverShare: secrets } : {}),
        ...(actions.length > 0 ? { recommendedSafetyActions: actions } : {}),
        ...(d.fictionalExample.trim() ? { fictionalExample: d.fictionalExample.trim() } : {}),
        voiceScript: d.voiceScript.trim() || `${title}. ${shortDesc}`,
        captions: actions.length > 0 ? actions : [shortDesc]
      };
    }
    return out;
  };

  const handleSaveAlert = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setFeedback(null);

    if (!originalSource.trim() || !originalTitle.trim() || !originalSourceUrl.trim()) {
      setFeedback({ type: 'err', text: t('alertAdmin.requiredFieldsError') });
      return;
    }

    if (!isValidHttpAdvisoryUrl(originalSourceUrl.trim())) {
      setFeedback({ type: 'err', text: t('videoAdmin.invalidUrlError') });
      return;
    }

    const localizedPayload = buildLocalizedPayload();
    if (approveImmediately && !localizedPayload.en?.reviewed) {
      setFeedback({ type: 'err', text: t('alertAdmin.reviewBeforePublishError') });
      return;
    }

    setSaving(true);
    try {
      if (editingAlert) {
        await updateAdminAlert(adminToken, editingAlert.id, {
          category,
          severity,
          sourceId,
          originalSource: originalSource.trim(),
          originalSourceUrl: originalSourceUrl.trim(),
          originalTitle: originalTitle.trim(),
          originalContent: originalContent.trim(),
          publishedDate: publishedDate.trim(),
          relatedPage,
          auditNote: auditNote.trim() || undefined,
          localized: localizedPayload
        });
        setFeedback({ type: 'ok', text: t('alertAdmin.updatedSuccess') });
      } else {
        await createAdminAlert(adminToken, {
          category,
          severity,
          sourceId,
          originalSource: originalSource.trim(),
          originalSourceUrl: originalSourceUrl.trim(),
          originalTitle: originalTitle.trim(),
          originalContent: originalContent.trim() || langDrafts.en.shortDescription.trim(),
          originalLanguage: 'en',
          publishedDate: publishedDate.trim(),
          relatedPage,
          approveAndPublish: approveImmediately,
          auditNote: auditNote.trim() || undefined,
          localized: localizedPayload
        });
        setFeedback({
          type: 'ok',
          text: approveImmediately
            ? t('alertAdmin.createdPublishedSuccess')
            : t('alertAdmin.createdPendingSuccess')
        });
      }

      await loadFeed(adminToken);
      onCatalogUpdated();
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('alertAdmin.saveFailed')
      });
    } finally {
      setSaving(false);
    }
  };

  const handleWorkflowAction = async (
    alert: CyberAlertRecord,
    action: 'approve_publish' | 'approve_draft' | 'reject' | 'withdraw' | 'pending_review'
  ) => {
    if (!adminToken) return;
    setFeedback(null);
    if (action === 'approve_publish' && !alert.localized.en?.reviewed) {
      setFeedback({ type: 'err', text: t('alertAdmin.reviewBeforePublishError') });
      return;
    }
    try {
      await reviewAdminAlert(adminToken, alert.id, action);
      await loadFeed(adminToken);
      onCatalogUpdated();
      setFeedback({ type: 'ok', text: t(`alertAdmin.actionNotice.${action}`) });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('alertAdmin.saveFailed')
      });
    }
  };

  const allAlerts = mergeAlertsCatalog(adminFeed, true);
  const filteredAlerts = allAlerts.filter((a) => {
    if (queueFilter === 'pending_review') return a.verificationStatus === 'pending_review';
    if (queueFilter === 'published')
      return a.verificationStatus === 'approved' && a.publicationStatus === 'published';
    if (queueFilter === 'draft')
      return a.verificationStatus === 'approved' && a.publicationStatus === 'draft';
    if (queueFilter === 'rejected_withdrawn')
      return a.verificationStatus === 'rejected' || a.publicationStatus === 'withdrawn';
    return true;
  });

  const pendingCount = allAlerts.filter((a) => a.verificationStatus === 'pending_review').length;
  const activeDraft = langDrafts[activeLangTab];

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-admin-heading"
    >
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#164b78]">
              {t('alertAdmin.kicker')}
            </p>
            <h2
              id="alert-admin-heading"
              className="mt-0.5 text-xl font-extrabold text-slate-900 sm:text-2xl"
            >
              {t('alertAdmin.title')}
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
                      : t('alertAdmin.signInDesc')}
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
          <div className="space-y-6 p-5 sm:p-8">
            {/* Official Feed Update Status & Manual Refresh */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <Clock className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                    <span>{t('alertAdmin.syncHeading')}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('alertAdmin.syncHonestyNote', {
                      minutes: adminFeed?.syncStatus.periodicIntervalMinutes ?? 60
                    })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
                    <span>
                      <strong>{t('cyberAlerts.lastCheckedLabel')}:</strong>{' '}
                      {adminFeed?.syncStatus.lastCheckedAt
                        ? new Date(adminFeed.syncStatus.lastCheckedAt).toLocaleString()
                        : t('cyberAlerts.notCheckedYet')}
                    </span>
                    <span>
                      <strong>{t('cyberAlerts.lastUpdatedSyncLabel')}:</strong>{' '}
                      {adminFeed?.syncStatus.lastSuccessfulUpdateAt
                        ? new Date(adminFeed.syncStatus.lastSuccessfulUpdateAt).toLocaleString()
                        : t('cyberAlerts.manualVerifiedActive')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleRefreshFeeds()}
                  disabled={refreshingFeeds}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${refreshingFeeds ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {refreshingFeeds
                      ? t('alertAdmin.refreshingBtn')
                      : t('alertAdmin.refreshBtn')}
                  </span>
                </button>
              </div>

              {adminFeed?.syncStatus.sources && adminFeed.syncStatus.sources.length > 0 && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {adminFeed.syncStatus.sources.map((src) => (
                    <div
                      key={src.sourceId}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <p className="font-bold text-slate-900">{src.sourceName}</p>
                      <p
                        className={`mt-1 font-semibold ${
                          src.status === 'ok'
                            ? 'text-emerald-700'
                            : src.status === 'source-unavailable'
                              ? 'text-rose-700'
                              : 'text-amber-800'
                        }`}
                      >
                        {t(`alertAdmin.sourceStatus.${src.status}`)}
                      </p>
                      {src.errorMessage && (
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">
                          {src.errorMessage}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {feedback && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-sm font-bold ${
                  feedback.type === 'ok'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid gap-8 lg:grid-cols-12">
              {/* Add / Review / Edit Form */}
              <form
                onSubmit={(e) => void handleSaveAlert(e)}
                className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                    <PlusCircle className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                    <span>
                      {editingAlert
                        ? t('alertAdmin.editAlertHeading')
                        : t('alertAdmin.addAlertHeading')}
                    </span>
                  </h3>
                  {editingAlert && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-xs font-bold text-[#164b78] hover:underline"
                    >
                      {t('videoAdmin.cancelEditBtn')}
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.sourceOrgLabel')} *</span>
                    <input
                      type="text"
                      required
                      value={originalSource}
                      onChange={(e) => setOriginalSource(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.sourceUrlLabel')} *</span>
                    <input
                      type="url"
                      required
                      value={originalSourceUrl}
                      onChange={(e) => setOriginalSourceUrl(e.target.value)}
                      placeholder="https://www.rbi.org.in/..."
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </label>
                </div>

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('alertAdmin.originalTitleLabel')} *</span>
                  <input
                    type="text"
                    required
                    value={originalTitle}
                    onChange={(e) => setOriginalTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('alertAdmin.originalContentLabel')}</span>
                  <textarea
                    rows={2}
                    value={originalContent}
                    onChange={(e) => setOriginalContent(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('videoAdmin.categoryFieldLabel')}</span>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as AlertCategoryId)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                    >
                      {ALERT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t(`cyberAlerts.categories.${cat}`)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.severityLabel')}</span>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                    >
                      <option value="high">{t('cyberAlerts.severity.high')}</option>
                      <option value="medium">{t('cyberAlerts.severity.medium')}</option>
                      <option value="awareness">{t('cyberAlerts.severity.awareness')}</option>
                    </select>
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('cyberAlerts.publishedLabel')}</span>
                    <input
                      type="date"
                      value={publishedDate}
                      onChange={(e) => setPublishedDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                    />
                  </label>
                </div>

                {/* Multi-language Editor Tabs & Accuracy Review Checkboxes */}
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      {t('alertAdmin.localizedSectionTitle')}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {ALERT_LANGUAGES.map((code) => {
                        const reviewed = langDrafts[code].reviewed;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setActiveLangTab(code)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                              activeLangTab === code
                                ? 'bg-[#164b78] text-white'
                                : reviewed
                                  ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {code.toUpperCase()} {reviewed ? '✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600">
                    {t('alertAdmin.editingLangIndicator', {
                      lang: getLanguageProfile(activeLangTab).nativeName
                    })}
                  </p>

                  <label className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs font-bold text-emerald-950">
                    <input
                      type="checkbox"
                      checked={activeDraft.reviewed}
                      onChange={(e) => updateActiveLangField('reviewed', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{t('alertAdmin.markReviewedCheckbox')}</span>
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.simplifiedTitleLabel')}</span>
                    <input
                      type="text"
                      required={activeLangTab === 'en'}
                      value={activeDraft.title}
                      onChange={(e) => updateActiveLangField('title', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.shortDescLabel')}</span>
                    <textarea
                      rows={2}
                      required={activeLangTab === 'en'}
                      value={activeDraft.shortDescription}
                      onChange={(e) =>
                        updateActiveLangField('shortDescription', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.actionsLabel')}</span>
                    <textarea
                      rows={2}
                      value={activeDraft.actionsText}
                      onChange={(e) => updateActiveLangField('actionsText', e.target.value)}
                      placeholder={t('alertAdmin.onePerLinePlaceholder')}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-slate-800">
                      <span>{t('alertAdmin.signsLabel')}</span>
                      <textarea
                        rows={2}
                        value={activeDraft.howToRecognizeText}
                        onChange={(e) =>
                          updateActiveLangField('howToRecognizeText', e.target.value)
                        }
                        placeholder={t('alertAdmin.onePerLinePlaceholder')}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-800">
                      <span>{t('alertAdmin.neverShareLabel')}</span>
                      <textarea
                        rows={2}
                        value={activeDraft.neverShareText}
                        onChange={(e) =>
                          updateActiveLangField('neverShareText', e.target.value)
                        }
                        placeholder="OTP, UPI PIN, ATM PIN"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                      />
                    </label>
                  </div>

                  <label className="block text-xs font-bold text-slate-800">
                    <span>{t('alertAdmin.voiceScriptLabel')}</span>
                    <textarea
                      rows={2}
                      value={activeDraft.voiceScript}
                      onChange={(e) => updateActiveLangField('voiceScript', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </label>
                </div>

                {!editingAlert && (
                  <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-900">
                    <input
                      type="checkbox"
                      checked={approveImmediately}
                      onChange={(e) => setApproveImmediately(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{t('alertAdmin.approveImmediatelyCheckbox')}</span>
                  </label>
                )}

                <label className="block text-xs font-bold text-slate-800">
                  <span>{t('alertAdmin.auditNoteLabel')}</span>
                  <input
                    type="text"
                    value={auditNote}
                    onChange={(e) => setAuditNote(e.target.value)}
                    placeholder={t('alertAdmin.auditNotePlaceholder')}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-60"
                >
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {saving
                      ? t('videoAdmin.savingBtn')
                      : editingAlert
                        ? t('videoAdmin.saveUpdateBtn')
                        : approveImmediately
                          ? t('alertAdmin.createPublishBtn')
                          : t('alertAdmin.createPendingBtn')}
                  </span>
                </button>
              </form>

              {/* Verification Queue & Audit History List */}
              <div className="space-y-4 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {t('alertAdmin.queueHeading')} ({filteredAlerts.length})
                  </h3>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: t('alertAdmin.tabs.all') },
                        {
                          id: 'pending_review',
                          label: `${t('alertAdmin.tabs.pending')} (${pendingCount})`
                        },
                        { id: 'published', label: t('alertAdmin.tabs.published') },
                        { id: 'draft', label: t('alertAdmin.tabs.draft') },
                        { id: 'rejected_withdrawn', label: t('alertAdmin.tabs.withdrawn') }
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setQueueFilter(tab.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                          queueFilter === tab.id
                            ? 'bg-[#164b78] text-white'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-[780px] space-y-3 overflow-y-auto pr-1">
                  {filteredAlerts.map((alert) => {
                    const isPublished =
                      alert.verificationStatus === 'approved' &&
                      alert.publicationStatus === 'published';
                    const isPending = alert.verificationStatus === 'pending_review';
                    const auditOpen = expandedAuditId === alert.id;
                    const reviewedCount = ALERT_LANGUAGES.filter(
                      (c) => alert.localized[c]?.reviewed
                    ).length;

                    return (
                      <div
                        key={alert.id}
                        className={`rounded-xl border p-4 ${
                          isPending
                            ? 'border-amber-300 bg-amber-50/40'
                            : isPublished
                              ? 'border-slate-200 bg-white'
                              : 'border-rose-200 bg-rose-50/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                            {alert.severity === 'high' ? (
                              <AlertOctagon className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                            ) : alert.severity === 'medium' ? (
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5 text-[#164b78]" aria-hidden="true" />
                            )}
                            <span>{t(`cyberAlerts.categories.${alert.category}`)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{alert.publishedDate}</span>
                          </span>

                          <span
                            className={
                              isPublished
                                ? 'text-emerald-700'
                                : isPending
                                  ? 'text-amber-800'
                                  : 'text-rose-700'
                            }
                          >
                            {isPublished
                              ? t('alertAdmin.statusPublished')
                              : isPending
                                ? t('alertAdmin.statusPending')
                                : alert.verificationStatus === 'rejected'
                                  ? t('alertAdmin.statusRejected')
                                  : t('alertAdmin.statusWithdrawnDraft')}
                          </span>
                        </div>

                        <p className="mt-1.5 text-sm font-extrabold text-slate-900">
                          {alert.localized.en?.title || alert.originalTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {alert.originalSource} · {reviewedCount}/6{' '}
                          {t('alertAdmin.langsReviewedLabel')}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditing(alert)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-[#164b78]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('videoAdmin.editBtn')}</span>
                          </button>

                          {!isPublished && (
                            <button
                              type="button"
                              onClick={() => void handleWorkflowAction(alert, 'approve_publish')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('alertAdmin.approvePublishBtn')}</span>
                            </button>
                          )}

                          {isPublished && (
                            <button
                              type="button"
                              onClick={() => void handleWorkflowAction(alert, 'withdraw')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                            >
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('alertAdmin.withdrawBtn')}</span>
                            </button>
                          )}

                          {alert.verificationStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => void handleWorkflowAction(alert, 'reject')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-800 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('alertAdmin.rejectBtn')}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedAuditId((cur) => (cur === alert.id ? null : alert.id))
                            }
                            aria-expanded={auditOpen}
                            className="ml-auto inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#164b78]"
                          >
                            <History className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {t('alertAdmin.auditHistoryBtn')} ({alert.auditHistory.length})
                            </span>
                            {auditOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        {auditOpen && alert.auditHistory.length > 0 && (
                          <ul className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5 text-[11px] text-slate-600">
                            {alert.auditHistory.map((aud) => (
                              <li key={aud.id} className="leading-snug">
                                <span className="font-bold text-slate-800">
                                  {aud.timestamp.slice(0, 16).replace('T', ' ')}
                                </span>{' '}
                                · <span className="uppercase">{aud.action}</span> · {aud.actor} —{' '}
                                {aud.note}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
