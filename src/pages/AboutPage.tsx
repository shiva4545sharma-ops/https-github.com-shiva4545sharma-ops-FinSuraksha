import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe2,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { PageId } from '../types/navigation';
import { EmergencyBanner } from '../components/EmergencyBanner';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

interface OfficialResource {
  name: string;
  desc: string;
  url: string;
  tag: string;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();

  const pillars = t('about.pillars', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const resources = t('about.resources', {
    returnObjects: true
  }) as OfficialResource[];

  const pillarIcons = [Sparkles, CheckCircle2, ShieldCheck];

  return (
    <div className="space-y-14 pb-0">
      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-10 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.backToHome')}</span>
        </button>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          <p className="text-sm font-bold text-emerald-700">{t('about.kicker')}</p>
          <h1 className="headline-balance mt-2 max-w-3xl text-3xl font-extrabold text-slate-900 sm:text-4xl">
            {t('about.title')}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            {t('about.subtitle')}
          </p>

          <div className="mt-8 border-t border-slate-200 pt-8">
            <h2 className="text-xl font-bold text-slate-900">
              {t('about.missionTitle')}
            </h2>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">
              {t('about.missionDesc')}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {Array.isArray(pillars) &&
              pillars.map((pillar, idx) => {
                const Icon = pillarIcons[idx % pillarIcons.length];
                return (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#164b78] shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
          </div>
        </section>

        {/* Regional Languages Summary */}
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-xs">
              <Globe2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {t('about.languagesTitle')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 sm:text-base">
                {t('about.languagesDesc')}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {languages.map((lang) => {
                  const active = lang.code === currentLanguage.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => changeLanguage(lang.code)}
                      aria-pressed={active}
                      className={`min-h-[40px] rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'border-[#164b78] bg-[#164b78] text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-[#164b78]'
                      }`}
                    >
                      {lang.nativeName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Official Indian Resources */}
        <section aria-labelledby="official-resources-heading">
          <h2
            id="official-resources-heading"
            className="text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('about.resourcesTitle')}
          </h2>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            {t('about.resourcesDesc')}
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.isArray(resources) &&
              resources.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
                >
                  <div>
                    <p className="text-xs font-bold text-emerald-700">{item.tag}</p>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {item.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.desc}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#164b78]">
                    <span>{t('common.visitOfficial')}</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </span>
                </a>
              ))}
          </div>
        </section>


        {/* Project links */}
        <section aria-labelledby="project-links-heading">
          <h2
            id="project-links-heading"
            className="text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            Project links
          </h2>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            Explore the live FinSuraksha website, its source repositories, and the Google AI Studio project.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: 'Live website',
                desc: 'Open the published FinSuraksha website.',
                url: 'https://fin-suraksha.vercel.app/',
                tag: 'LIVE WEBSITE'
              },
              {
                name: 'Google AI Studio',
                desc: 'Open the AI Studio project for the latest version.',
                url: 'https://ai.studio/apps/730e35b1-dfc3-49ca-9258-d070f0a7bb4d',
                tag: 'AI STUDIO'
              },
              {
                name: 'Original GitHub repository',
                desc: 'Browse the original FinSuraksha source code.',
                url: 'https://github.com/shiva4545sharma-ops/FinSuraksha',
                tag: 'GITHUB'
              },
              {
                name: 'Latest GitHub repository',
                desc: 'Browse the latest AI Studio-generated source code.',
                url: 'https://github.com/shiva4545sharma-ops/https-github.com-shiva4545sharma-ops-FinSuraksha',
                tag: 'LATEST SOURCE'
              }
            ].map((project) => (
              <a
                key={project.name}
                href={project.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
              >
                <div>
                  <p className="text-xs font-bold text-emerald-700">{project.tag}</p>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{project.name}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{project.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#164b78]">
                  <span>Open link</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </section>

        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
          {t('common.educationalDisclaimer')}
        </p>
      </div>

      <EmergencyBanner />
    </div>
  );
}
