import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Globe2,
  Menu,
  Mic,
  ShieldCheck,
  X
} from 'lucide-react';
import { usePreferences, type TextScale } from '../context/PreferencesContext';
import type { PageId } from '../types/navigation';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenSaathi: () => void;
}

const TOPIC_PAGES: PageId[] = [
  'banking',
  'digital-payments',
  'financial-literacy',
  'learn-to-earn',
  'watch-and-learn'
];

export function Navbar({ currentPage, onNavigate, onOpenSaathi }: NavbarProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage, textScale, setTextScale } =
    usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isTopicActive = TOPIC_PAGES.includes(currentPage);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setTopicsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setTopicsOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectPage = (page: PageId) => {
    setTopicsOpen(false);
    setMobileOpen(false);
    onNavigate(page);
  };

  const topicItems: { id: PageId; label: string }[] = [
    { id: 'banking', label: t('nav.banking') },
    { id: 'digital-payments', label: t('nav.digitalPayments') },
    { id: 'financial-literacy', label: t('nav.financialLiteracy') },
    { id: 'learn-to-earn', label: t('nav.learnToEarn') },
    { id: 'watch-and-learn', label: t('nav.watchAndLearn') }
  ];

  const allMobilePages: { id: PageId; label: string }[] = [
    { id: 'home', label: t('nav.home') },
    { id: 'dashboard', label: t('nav.dashboard', { defaultValue: 'My Dashboard' }) },
    { id: 'voice-assistant', label: t('nav.saathi') },
    { id: 'banking', label: t('nav.banking') },
    { id: 'digital-payments', label: t('nav.digitalPayments') },
    { id: 'financial-literacy', label: t('nav.financialLiteracy') },
    { id: 'cyber-safety', label: t('nav.cyberSafety') },
    { id: 'cyber-alerts', label: t('nav.cyberAlerts') },
    { id: 'learn-to-earn', label: t('nav.learnToEarn') },
    { id: 'watch-and-learn', label: t('nav.watchAndLearn') },
    { id: 'about', label: t('nav.aboutUs') }
  ];

  const textSizes: { id: TextScale; short: string; label: string }[] = [
    { id: 'normal', short: 'A−', label: t('common.textNormal') },
    { id: 'large', short: 'A', label: t('common.textLarge') },
    { id: 'xlarge', short: 'A+', label: t('common.textXLarge') }
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#164b78] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t('common.skipToContent')}
      </a>

      {/* Non-sticky desktop accessibility & language status bar */}
      <div className="hidden border-b border-slate-200 bg-[#123f65] text-slate-100 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span>
              {t('common.selectedLanguage')}:{' '}
              <strong className="font-semibold text-white">
                {currentLanguage.nativeName}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2" role="group" aria-label={t('common.textSize')}>
              <span className="text-slate-200">{t('common.textSize')}:</span>
              <div className="flex overflow-hidden rounded-md border border-white/25 bg-white/10">
                {textSizes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTextScale(item.id)}
                    aria-pressed={textScale === item.id}
                    aria-label={`${t('common.textSize')}: ${item.label}`}
                    className={`px-2.5 py-1 text-xs font-semibold transition-colors ${
                      textScale === item.id
                        ? 'bg-white text-[#123f65]'
                        : 'text-white hover:bg-white/15'
                    }`}
                  >
                    {item.short}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary sticky navigation bar (strict 3-zone layout, <=64px on mobile) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectPage('home')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg py-1 text-left transition-opacity hover:opacity-90"
            aria-label={`${t('common.brandName')} — ${t('nav.home')}`}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#164b78] text-white">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold tracking-tight text-[#164b78]">
              {t('common.brandName')}
            </span>
          </button>

          {/* Zone 2: Clean Desktop Navigation Links + Dropdown */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-5 lg:flex"
          >
            <button
              type="button"
              onClick={() => handleSelectPage('home')}
              aria-current={currentPage === 'home' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                currentPage === 'home'
                  ? 'border-[#164b78] text-[#164b78]'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
              }`}
            >
              {t('nav.home')}
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setTopicsOpen((prev) => !prev)}
                aria-expanded={topicsOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                  isTopicActive
                    ? 'border-[#164b78] text-[#164b78]'
                    : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
                }`}
              >
                <span>{t('nav.topics')}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-150 ${
                    topicsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {topicsOpen && (
                <div
                  role="menu"
                  aria-label={t('nav.topics')}
                  className="absolute left-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
                >
                  {topicItems.map((item) => {
                    const active = currentPage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-emerald-50 font-semibold text-emerald-800'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span>{item.label}</span>
                        {active && (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-emerald-700"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSelectPage('dashboard')}
              aria-current={currentPage === 'dashboard' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                currentPage === 'dashboard'
                  ? 'border-[#164b78] text-[#164b78]'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
              }`}
            >
              {t('nav.dashboard', { defaultValue: 'My Dashboard' })}
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('cyber-alerts')}
              aria-current={currentPage === 'cyber-alerts' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                currentPage === 'cyber-alerts'
                  ? 'border-[#164b78] text-[#164b78]'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
              }`}
            >
              {t('nav.cyberAlerts')}
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('cyber-safety')}
              aria-current={currentPage === 'cyber-safety' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                currentPage === 'cyber-safety'
                  ? 'border-[#164b78] text-[#164b78]'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
              }`}
            >
              {t('nav.cyberSafety')}
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('about')}
              aria-current={currentPage === 'about' ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 border-b-2 py-2 text-sm font-semibold transition-colors ${
                currentPage === 'about'
                  ? 'border-[#164b78] text-[#164b78]'
                  : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#164b78]'
              }`}
            >
              {t('nav.aboutUs')}
            </button>
          </nav>

          {/* Zone 3: Language Selector, Voice Help Placeholder & Mobile Menu */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <label className="relative flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-slate-800 hover:border-[#164b78]">
              <Globe2 className="h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
              <select
                aria-label={t('common.languageLabel')}
                value={currentLanguage.code}
                onChange={(e) =>
                  changeLanguage(e.target.value as typeof currentLanguage.code)
                }
                className="cursor-pointer bg-transparent pr-1 text-sm font-semibold text-slate-900 focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onOpenSaathi}
              aria-current={currentPage === 'voice-assistant' ? 'page' : undefined}
              className={`hidden min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors sm:inline-flex ${
                currentPage === 'voice-assistant'
                  ? 'border-[#164b78] bg-[#164b78] text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-[#164b78] hover:bg-slate-100'
              }`}
            >
              <Mic
                className={`h-4 w-4 ${
                  currentPage === 'voice-assistant' ? 'text-white' : 'text-[#164b78]'
                }`}
                aria-hidden="true"
              />
              <span>{t('nav.saathi')}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span>
                {t('common.selectedLanguage')}:{' '}
                <strong className="font-semibold text-[#164b78]">
                  {currentLanguage.nativeName}
                </strong>
              </span>
            </div>

            <nav aria-label="Mobile navigation" className="grid gap-1">
              {allMobilePages.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-base font-medium transition-colors ${
                      active
                        ? 'bg-[#164b78] font-semibold text-white'
                        : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSaathi();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#164b78] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{t('nav.saathi')}</span>
              </button>

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-700">
                  {t('common.textSize')}
                </span>
                <div className="flex overflow-hidden rounded-lg border border-slate-300">
                  {textSizes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTextScale(item.id)}
                      aria-pressed={textScale === item.id}
                      className={`min-h-[40px] px-3.5 text-sm font-semibold ${
                        textScale === item.id
                          ? 'bg-[#164b78] text-white'
                          : 'bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {item.short}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
