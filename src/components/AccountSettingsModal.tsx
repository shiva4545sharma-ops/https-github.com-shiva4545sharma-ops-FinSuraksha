import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import type { LearningLevel } from '../data/learningPaths';

const INTEREST_OPTIONS = [
  { id: 'banking', label: 'Banking Basics' },
  { id: 'digital-payments', label: 'UPI & Digital Payments' },
  { id: 'saving-budgeting', label: 'Saving & Budgeting' },
  { id: 'loans-emi', label: 'Loans & EMI' },
  { id: 'cyber-safety', label: 'Cyber Safety' },
  { id: 'govt-schemes', label: 'Government Schemes' }
];

interface AccountSettingsModalProps {
  onClose: () => void;
}

export function AccountSettingsModal({ onClose }: AccountSettingsModalProps) {
  const { user, isAuthenticated, updateProfile, deleteAccount } = useAuth();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const {
    learningLevel,
    setLearningLevel,
    interestTopics,
    toggleInterestTopic,
    resetProgress
  } = useProgress();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [alertPref, setAlertPref] = useState(user?.notificationPrefs.cyberAlertHighlights ?? true);
  const [reminderPref, setReminderPref] = useState(user?.notificationPrefs.learningReminders ?? true);
  const [saveConvPref, setSaveConvPref] = useState(user?.notificationPrefs.saveConversationLocally ?? false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    if (!isAuthenticated) {
      setStatusMsg('Your preferences are saved locally in this browser.');
      return;
    }
    setBusy(true);
    try {
      await updateProfile({
        displayName: displayName.trim() || user?.displayName,
        preferredLanguage: currentLanguage.code,
        learningLevel,
        interestTopics,
        notificationPrefs: {
          cyberAlertHighlights: alertPref,
          learningReminders: reminderPref,
          saveConversationLocally: saveConvPref
        }
      });
      setStatusMsg('Profile and privacy settings saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await deleteAccount(deletePassword);
      resetProgress();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-settings-heading"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              Account & Privacy Controls
            </p>
            <h2 id="privacy-settings-heading" className="mt-0.5 text-xl font-extrabold text-slate-900">
              Profile, Preferences & Data Control
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <span>{errorMsg}</span>
          </p>
        )}
        {statusMsg && (
          <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{statusMsg}</span>
          </p>
        )}

        <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-4">
          {isAuthenticated && (
            <label className="block text-xs font-bold text-slate-700">
              Display name
              <input
                type="text"
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
              />
            </label>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700">
              Preferred language (23)
              <select
                value={currentLanguage.code}
                onChange={(e) => changeLanguage(e.target.value as typeof currentLanguage.code)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Learning level
              <select
                value={learningLevel}
                onChange={(e) => setLearningLevel(e.target.value as LearningLevel)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700">Topics you want to learn</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interestTopics.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleInterestTopic(opt.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#164b78] bg-[#164b78] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-slate-800">
              <input type="checkbox" checked={alertPref} onChange={(e) => setAlertPref(e.target.checked)} className="h-4 w-4 accent-[#164b78]" />
              <span>Highlight verified cyber safety alerts on my dashboard</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-slate-800">
              <input type="checkbox" checked={reminderPref} onChange={(e) => setReminderPref(e.target.checked)} className="h-4 w-4 accent-[#164b78]" />
              <span>Show learning streak progress indicators</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-slate-800">
              <input type="checkbox" checked={saveConvPref} onChange={(e) => setSaveConvPref(e.target.checked)} className="h-4 w-4 accent-[#164b78]" />
              <span>Keep Saathi chat only during active session (unchecked = default privacy)</span>
            </label>
          </div>

          {/* Transparent Privacy Info */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
            <p className="flex items-center gap-1.5 font-extrabold text-[#164b78]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>What we store & why</span>
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Only your display name, email, language, learning level, and lesson/quiz progress.</li>
              <li>We never collect bank details, OTPs, PINs, Aadhaar, or card numbers.</li>
              <li>Learning conversations are kept in the active session and never sold or used for ads.</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[44px] w-full rounded-xl bg-[#164b78] px-4 py-2 text-sm font-extrabold text-white hover:bg-[#113a5e] disabled:opacity-50"
          >
            {busy ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Progress Reset with confirmation */}
        <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Learning Progress</span>
            </button>
          ) : (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs">
              <p className="font-bold text-amber-950">Are you sure? This clears completed lessons, quiz scores, streaks, and saved items.</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                    setStatusMsg('Learning progress has been reset.');
                  }}
                  className="rounded-lg bg-amber-700 px-3 py-1.5 font-bold text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {isAuthenticated && (
            !showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-900 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete My Account</span>
              </button>
            ) : (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs">
                <p className="font-bold text-rose-900">Enter your password to permanently delete your account and stored data:</p>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Confirm password"
                  className="mt-2 min-h-[38px] w-full rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !deletePassword}
                    onClick={() => void handleDeleteAccount()}
                    className="rounded-lg bg-rose-700 px-3 py-1.5 font-bold text-white disabled:opacity-50"
                  >
                    Permanently Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
