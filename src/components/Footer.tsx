import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { PageId } from '../types/navigation';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();

  const quickLinks: { id: PageId; label: string }[] = [
    { id: 'home', label: t('nav.home') },
    { id: 'voice-assistant', label: t('nav.saathi') },
    { id: 'cyber-alerts', label: t('nav.cyberAlerts') },
    { id: 'cyber-safety', label: t('nav.cyberSafety') },
    { id: 'about', label: t('nav.aboutUs') }
  ];

  const topicLinks: { id: PageId; label: string }[] = [
    { id: 'banking', label: t('nav.banking') },
    { id: 'digital-payments', label: t('nav.digitalPayments') },
    { id: 'financial-literacy', label: t('nav.financialLiteracy') },
    { id: 'learn-to-earn', label: t('nav.learnToEarn') },
    { id: 'watch-and-learn', label: t('nav.watchAndLearn') }
  ];

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#164b78] text-white">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xl font-bold tracking-tight text-[#164b78]">
                {t('common.brandName')}
              </span>
            </button>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              {t('footer.tagline')}
            </p>
            <p className="mt-3 text-sm text-slate-700">
              {t('common.selectedLanguage')}:{' '}
              <strong className="font-semibold text-[#164b78]">
                {currentLanguage.nativeName}
              </strong>
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {t('footer.quickLinks')}
            </h2>
            <ul className="mt-3 space-y-2">
              {quickLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="min-h-[36px] text-sm font-medium text-slate-600 hover:text-[#164b78] hover:underline"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {t('footer.topicsLabel')}
            </h2>
            <ul className="mt-3 space-y-2">
              {topicLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.id)}
                    className="min-h-[36px] text-sm font-medium text-slate-600 hover:text-[#164b78] hover:underline"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-slate-200 pt-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {new Date().getFullYear()} {t('footer.copyright')}
          </span>
          <span>{t('footer.disclaimer')}</span>
        </div>
      </div>
    </footer>
  );
}
