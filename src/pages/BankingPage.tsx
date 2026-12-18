import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  CreditCard,
  FileCheck2,
  Landmark,
  ShieldCheck,
  UserPlus
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { audioPlayerService } from '../services/audioPlayerService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText
} from '../services/textToSpeechService';
import type { LessonItem, PageId } from '../types/navigation';
import { LessonAudioControls } from '../components/LessonAudioControls';
import { LessonModal } from '../components/LessonModal';
import { QuickLessonQuiz } from '../components/QuickLessonQuiz';
import { SafeImage } from '../components/SafeImage';
import { SpeakerButton } from '../components/SpeakerButton';

interface BankingPageProps {
  onNavigate: (page: PageId) => void;
}

interface AccountStep {
  step: string;
  title: string;
  desc: string;
}

interface AccountType {
  title: string;
  desc: string;
}

interface KycDoc {
  id: string;
  name: string;
  purpose: string;
}

interface KycComparison {
  real: string;
  fake: string;
}

const BANKING_IMAGE = '/src/assets/images/banking_basics_guide_1797217835493.jpg';

export function BankingPage({ onNavigate }: BankingPageProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const { isCompleted, kycCheckedDocs, toggleKycDoc } = useProgress();
  const audioState = useAudioPlayer();
  const [selectedLesson, setSelectedLesson] = useState<LessonItem | null>(null);
  const [activeChecklistIdx, setActiveChecklistIdx] = useState<number | null>(null);
  const [activeAccountStepIdx, setActiveAccountStepIdx] = useState<number | null>(null);

  const checklistItems = t('banking.checklistItems', {
    returnObjects: true
  }) as string[];

  const lessons = t('banking.lessons', {
    returnObjects: true
  }) as LessonItem[];

  const accountSteps = t('banking.accountOpening.steps', {
    returnObjects: true
  }) as AccountStep[];

  const accountTypes = t('banking.accountOpening.accountTypes', {
    returnObjects: true
  }) as AccountType[];

  const kycDocs = t('banking.kycDocs.docs', {
    returnObjects: true
  }) as KycDoc[];

  const comparisons = t('banking.kycDocs.comparisons', {
    returnObjects: true
  }) as KycComparison[];

  const safeChecklist = Array.isArray(checklistItems) ? checklistItems : [];
  const safeAccountSteps = Array.isArray(accountSteps) ? accountSteps : [];
  const safeKycDocs = Array.isArray(kycDocs) ? kycDocs : [];
  const checkedDocCount = safeKycDocs.filter((doc) =>
    kycCheckedDocs.includes(doc.id)
  ).length;

  const lessonIcons = [Landmark, UserPlus, ShieldCheck, CreditCard];

  const handleSpeakDoc = (doc: KycDoc) => {
    const clipId = `kyc-doc-${doc.id}`;
    if (audioState.activeId === clipId && audioState.status === 'playing') {
      pauseSpeaking();
      return;
    }
    if (audioState.activeId === clipId && audioState.status === 'paused') {
      resumeSpeaking();
      return;
    }
    void speakText({
      text: `${doc.name}. ${doc.purpose}`,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t('common.backToHome')}</span>
      </button>

      <section className="grid items-stretch gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-bold text-emerald-700">{t('banking.kicker')}</p>
          <h1 className="headline-balance mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            {t('banking.title')}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {t('banking.subtitle')}
          </p>

          <h2 className="mt-7 text-lg font-bold text-slate-900">
            {t('banking.checklistTitle')}
          </h2>
          <div className="mt-3">
            <LessonAudioControls
              lessonId="banking-checklist"
              title={t('banking.checklistTitle')}
              summary={t('banking.subtitle')}
              steps={safeChecklist}
              compact
              onActiveStepChange={setActiveChecklistIdx}
            />
          </div>
          <ul className="mt-3 space-y-2.5">
            {safeChecklist.map((item, idx) => (
              <li
                key={item}
                className={`flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-sm leading-relaxed transition-colors ${
                  activeChecklistIdx === idx
                    ? 'bg-sky-50 font-semibold text-slate-900'
                    : 'text-slate-700'
                }`}
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <SafeImage
              src={BANKING_IMAGE}
              alt={t('banking.imgAlt')}
              fallbackTitle={t('banking.title')}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Core Banking & Account-Opening Lessons */}
      <section aria-labelledby="banking-lessons-heading">
        <h2
          id="banking-lessons-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('banking.lessonsTitle')}
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {Array.isArray(lessons) &&
            lessons.map((lesson, idx) => {
              const Icon = lessonIcons[idx % lessonIcons.length];
              const completed = isCompleted(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#164b78]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                        <span>
                          {lesson.category} · {lesson.time}
                        </span>
                        {completed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('progress.completedBadge')}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-slate-900">
                      {lesson.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {lesson.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedLesson(lesson)}
                    className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#164b78] transition-colors hover:bg-[#164b78] hover:text-white"
                  >
                    <span>{t('common.exploreLesson')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
        </div>
      </section>

      {/* Step-by-Step Account Opening Guide & Account Types */}
      <section
        aria-labelledby="account-opening-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="max-w-2xl">
          <h2
            id="account-opening-heading"
            className="headline-balance text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('banking.accountOpening.title')}
          </h2>
          <p className="mt-2 text-base text-slate-600">
            {t('banking.accountOpening.subtitle')}
          </p>
        </div>

        <div className="mt-5">
          <LessonAudioControls
            lessonId="banking-account-opening"
            title={t('banking.accountOpening.title')}
            summary={t('banking.accountOpening.subtitle')}
            steps={safeAccountSteps.map((s) => `${s.title}. ${s.desc}`)}
            onActiveStepChange={setActiveAccountStepIdx}
          />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {safeAccountSteps.map((item, idx) => (
            <div
              key={item.step}
              className={`rounded-xl border p-5 transition-colors ${
                activeAccountStepIdx === idx
                  ? 'border-[#164b78] bg-sky-50'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="tabular-nums text-sm font-extrabold text-[#164b78]">
                {item.step}
              </span>
              <h3 className="mt-2 text-base font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6">
          <h3 className="text-lg font-bold text-slate-900">
            {t('banking.accountOpening.accountTypesTitle')}
          </h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {Array.isArray(accountTypes) &&
              accountTypes.map((acc) => (
                <div
                  key={acc.title}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <h4 className="text-base font-bold text-slate-900">
                    {acc.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {acc.desc}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Banking Documents & KYC Readiness + Real vs Fake Comparison */}
      <section
        aria-labelledby="kyc-docs-heading"
        className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12"
      >
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2
                id="kyc-docs-heading"
                className="text-xl font-bold text-slate-900 sm:text-2xl"
              >
                {t('banking.kycDocs.title')}
              </h2>
            </div>

            <span className="tabular-nums text-sm font-bold text-emerald-700">
              {checkedDocCount} / {safeKycDocs.length}{' '}
              {t('banking.kycDocs.readinessCount')}
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            {t('banking.kycDocs.subtitle')}
          </p>

          <div className="mt-5 space-y-2.5">
            {safeKycDocs.map((doc) => {
              const checked = kycCheckedDocs.includes(doc.id);
              const clipId = `kyc-doc-${doc.id}`;
              return (
                <div
                  key={doc.id}
                  className={`flex min-h-[56px] w-full items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                    checked
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-slate-200 bg-slate-50 hover:border-[#164b78]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleKycDoc(doc.id)}
                    aria-pressed={checked}
                    className="flex flex-1 items-start gap-3 p-1 text-left"
                  >
                    {checked ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-5 w-5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <span className="block text-sm font-bold text-slate-900">
                        {doc.name}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                        {doc.purpose}
                      </span>
                    </div>
                  </button>

                  <SpeakerButton
                    iconOnly
                    status={audioState.status}
                    isActive={audioState.activeId === clipId}
                    idleLabel={t('audioControls.listenStep')}
                    playingLabel={t('audioControls.pause')}
                    pausedLabel={t('audioControls.resume')}
                    onClick={() => handleSpeakDoc(doc)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {t('banking.kycDocs.realVsFakeTitle')}
          </h3>

          <div className="mt-5 space-y-4">
            {Array.isArray(comparisons) &&
              comparisons.map((row) => (
                <div
                  key={row.real}
                  className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-emerald-800">
                        {t('banking.kycDocs.realLabel')}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {row.real}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 border-t border-slate-200 pt-3 sm:border-t-0 sm:border-l sm:pl-3 sm:pt-0">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-rose-800">
                        {t('banking.kycDocs.fakeLabel')}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {row.fake}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      <QuickLessonQuiz
        lessonId="banking-page-quiz"
        topicId="banking"
        heading="Banking Services & Safety Quiz"
        maxQuestions={3}
      />

      <LessonModal lesson={selectedLesson} onClose={() => setSelectedLesson(null)} />
    </div>
  );
}
