import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserPlus,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import type { LearningLevel } from '../data/learningPaths';
import { confirmPasswordReset, requestPasswordReset } from '../services/authService';

type AuthTab = 'login' | 'register' | 'forgot';

interface AuthModalProps {
  initialTab?: AuthTab;
  onClose: () => void;
}

export function AuthModal({ initialTab = 'login', onClose }: AuthModalProps) {
  const { signIn, register, authStatus } = useAuth();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const {
    learningLevel,
    setLearningLevel,
    exportProgressSnapshot,
    hydrateProgressSnapshot
  } = useProgress();

  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedLang, setSelectedLang] = useState(currentLanguage.code);
  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>(learningLevel);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const clearFeedback = () => {
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await signIn(email.trim(), password);
      if (res.user.preferredLanguage) {
        changeLanguage(res.user.preferredLanguage as typeof currentLanguage.code);
      }
      setLearningLevel(res.user.learningLevel);
      hydrateProgressSnapshot(res.progress);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        preferredLanguage: selectedLang,
        learningLevel: selectedLevel,
        initialProgress: exportProgressSnapshot()
      });
      changeLanguage(res.user.preferredLanguage as typeof currentLanguage.code);
      setLearningLevel(res.user.learningLevel);
      hydrateProgressSnapshot(res.progress);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setInfoMsg(
        res.devResetToken
          ? `${res.message} Development test code: ${res.devResetToken}`
          : res.message
      );
      if (res.devResetToken) setResetToken(res.devResetToken);
      setResetStage('confirm');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not request reset.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setBusy(true);
    try {
      const res = await confirmPasswordReset({
        email: email.trim(),
        token: resetToken.trim(),
        newPassword
      });
      setInfoMsg(res.message);
      setTab('login');
      setResetStage('request');
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              FinSuraksha Account
            </p>
            <h2 id="auth-modal-heading" className="mt-0.5 text-xl font-extrabold text-slate-900">
              {tab === 'login'
                ? 'Sign in to your account'
                : tab === 'register'
                  ? 'Create a free learning account'
                  : 'Reset your password'}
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

        {/* Mode Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          {[
            { id: 'login' as AuthTab, label: 'Sign In', icon: LogIn },
            { id: 'register' as AuthTab, label: 'Register', icon: UserPlus },
            { id: 'forgot' as AuthTab, label: 'Reset', icon: KeyRound }
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  clearFeedback();
                  setTab(item.id);
                }}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                  active ? 'bg-white text-[#164b78] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Safety Promise */}
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-950">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>
            We <strong>never</strong> ask for bank account numbers, OTPs, UPI PINs, or ATM PINs. Passwords are stored as salted scrypt hashes.
          </span>
        </p>

        {authStatus && !authStatus.sessionConfigured && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            Server accounts need <code>USER_SESSION_SECRET</code> configured in Vercel. You can always click <strong>Continue as Guest</strong> below!
          </p>
        )}

        {errorMsg && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <span>{errorMsg}</span>
          </p>
        )}

        {infoMsg && (
          <p role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs font-medium text-sky-950">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
            <span>{infoMsg}</span>
          </p>
        )}

        {tab === 'login' && (
          <form onSubmit={(e) => void handleLogin(e)} className="mt-4 space-y-3.5">
            <label className="block text-xs font-bold text-slate-700">
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-xl bg-[#164b78] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#113a5e] disabled:opacity-50"
            >
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={(e) => void handleRegister(e)} className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              Display name
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Aarav"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Password (minimum 8 characters)
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700">
                Preferred language (23)
                <select
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value as typeof currentLanguage.code)}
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
                Starting learning level
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value as LearningLevel)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-900"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busy ? 'Creating account...' : 'Create Free Account'}
            </button>
          </form>
        )}

        {tab === 'forgot' && (
          resetStage === 'request' ? (
            <form onSubmit={(e) => void handleRequestReset(e)} className="mt-4 space-y-3.5">
              <label className="block text-xs font-bold text-slate-700">
                Registered email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-50"
              >
                {busy ? 'Generating code...' : 'Request Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleConfirmReset(e)} className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Reset code
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700">
                New password (min 8 chars)
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] w-full rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {busy ? 'Updating...' : 'Set New Password'}
              </button>
            </form>
          )
        )}

        <div className="mt-4 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Continue as Guest (No Login Required)
          </button>
        </div>
      </div>
    </div>
  );
}
