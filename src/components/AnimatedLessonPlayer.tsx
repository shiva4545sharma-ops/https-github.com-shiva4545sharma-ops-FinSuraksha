import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  Captions,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Gauge,
  KeyRound,
  Landmark,
  Lock,
  Pause,
  PhoneCall,
  PiggyBank,
  Play,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Square,
  Volume2,
  Wallet
} from 'lucide-react';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import type {
  AnimationSceneId,
  LocalizedLessonContent,
  VideoLanguageCode
} from '../types/videoLearning';

interface AnimatedLessonPlayerProps {
  lessonId: string;
  sceneId: AnimationSceneId;
  content: LocalizedLessonContent;
  languageCode: VideoLanguageCode;
}

function SceneDiagram({
  sceneId,
  stepIndex,
  isPlaying
}: {
  sceneId: AnimationSceneId;
  stepIndex: number;
  isPlaying: boolean;
}) {
  // Tailored interactive vector stage per beginner lesson
  if (sceneId === 'bank-account-works') {
    const balances = ['₹500', '₹2,500', '₹2,580', '₹2,080'];
    return (
      <div className="grid w-full items-center gap-4 sm:grid-cols-3">
        <motion.div
          animate={{ scale: stepIndex === 0 ? 1.06 : 0.96, opacity: stepIndex === 0 ? 1 : 0.8 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 text-center ${
            stepIndex === 0
              ? 'border-emerald-400 bg-emerald-950/60 text-white'
              : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <Banknote className="h-9 w-9 text-emerald-300" aria-hidden="true" />
          <p className="mt-2 tabular-nums text-lg font-extrabold">+ ₹2,000</p>
        </motion.div>

        <motion.div
          animate={{ scale: stepIndex === 1 || stepIndex === 2 ? 1.06 : 0.98 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 text-center ${
            stepIndex === 1 || stepIndex === 2
              ? 'border-sky-400 bg-sky-950/70 text-white'
              : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <Landmark className="h-10 w-10 text-sky-300" aria-hidden="true" />
          <p className="mt-2 tabular-nums text-xl font-extrabold">
            {balances[stepIndex % balances.length]}
          </p>
        </motion.div>

        <motion.div
          animate={{ scale: stepIndex === 3 ? 1.06 : 0.96, opacity: stepIndex === 3 ? 1 : 0.8 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 text-center ${
            stepIndex === 3
              ? 'border-teal-400 bg-teal-950/60 text-white'
              : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <CreditCard className="h-9 w-9 text-teal-300" aria-hidden="true" />
          <p className="mt-2 text-sm font-bold">ATM · UPI · Passbook</p>
        </motion.div>
      </div>
    );
  }

  if (sceneId === 'deposit-withdraw') {
    return (
      <div className="flex w-full items-center justify-around gap-3">
        <motion.div
          animate={{ x: isPlaying && stepIndex === 1 ? [0, 14, 0] : 0 }}
          transition={{ duration: 1.4, repeat: isPlaying ? Infinity : 0 }}
          className={`flex flex-col items-center rounded-xl border-2 px-5 py-4 ${
            stepIndex <= 1 ? 'border-emerald-400 bg-emerald-950/60 text-white' : 'border-slate-700 bg-slate-900/60 text-slate-300'
          }`}
        >
          <Banknote className="h-10 w-10 text-emerald-300" aria-hidden="true" />
          <span className="mt-2 tabular-nums text-sm font-bold">Slip · ₹1,000</span>
        </motion.div>

        <ArrowRight className="h-7 w-7 shrink-0 text-sky-300" aria-hidden="true" />

        <motion.div
          animate={{ scale: stepIndex === 1 || stepIndex === 2 ? 1.06 : 0.96 }}
          className="flex flex-col items-center rounded-xl border-2 border-sky-400 bg-sky-950/60 px-5 py-4 text-white"
        >
          <Building2 className="h-10 w-10 text-sky-300" aria-hidden="true" />
          <span className="mt-2 text-sm font-bold">Bank Counter</span>
        </motion.div>

        <ArrowRight className="h-7 w-7 shrink-0 text-emerald-300" aria-hidden="true" />

        <motion.div
          animate={{ scale: stepIndex >= 2 ? 1.06 : 0.96 }}
          className={`flex flex-col items-center rounded-xl border-2 px-5 py-4 ${
            stepIndex >= 2 ? 'border-teal-400 bg-teal-950/60 text-white' : 'border-slate-700 bg-slate-900/60 text-slate-300'
          }`}
        >
          <CheckCircle2 className="h-10 w-10 text-teal-300" aria-hidden="true" />
          <span className="mt-2 text-sm font-bold">Stamped Receipt · SMS</span>
        </motion.div>
      </div>
    );
  }

  if (sceneId === 'atm-transactions') {
    const items = [
      { icon: ShieldCheck, label: 'Solo Booth Check', tone: 'text-sky-300' },
      { icon: CreditCard, label: 'Insert Debit Card', tone: 'text-emerald-300' },
      { icon: Lock, label: 'Cover Keypad · PIN ****', tone: 'text-amber-300' },
      { icon: Banknote, label: 'Cash + Card + Cancel', tone: 'text-teal-300' }
    ];
    return (
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((it, idx) => {
          const Icon = it.icon;
          const active = idx === stepIndex;
          return (
            <motion.div
              key={it.label}
              animate={{ scale: active ? 1.05 : 0.95, opacity: active ? 1 : 0.65 }}
              className={`flex flex-col items-center rounded-xl border-2 p-3 text-center ${
                active
                  ? 'border-emerald-400 bg-slate-800 text-white shadow-md'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              <Icon className={`h-8 w-8 ${it.tone}`} aria-hidden="true" />
              <span className="mt-2 text-xs font-bold">{it.label}</span>
            </motion.div>
          );
        })}
      </div>
    );
  }

  if (sceneId === 'upi-payments') {
    return (
      <div className="flex w-full items-center justify-around gap-3">
        <motion.div
          animate={{ scale: stepIndex === 0 ? 1.07 : 0.96 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 ${
            stepIndex === 0 ? 'border-emerald-400 bg-emerald-950/60 text-white' : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <QrCode className="h-10 w-10 text-emerald-300" aria-hidden="true" />
          <span className="mt-2 text-xs font-bold">Scan Shop QR</span>
        </motion.div>

        <ArrowRight className="h-6 w-6 text-slate-400" aria-hidden="true" />

        <motion.div
          animate={{ scale: stepIndex === 1 || stepIndex === 2 ? 1.07 : 0.96 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 ${
            stepIndex === 1 || stepIndex === 2
              ? 'border-sky-400 bg-sky-950/60 text-white'
              : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <Smartphone className="h-10 w-10 text-sky-300" aria-hidden="true" />
          <span className="mt-2 tabular-nums text-xs font-bold">Verify Name · PIN ****</span>
        </motion.div>

        <ArrowRight className="h-6 w-6 text-slate-400" aria-hidden="true" />

        <motion.div
          animate={{ scale: stepIndex === 3 ? 1.07 : 0.96 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 ${
            stepIndex === 3 ? 'border-teal-400 bg-teal-950/60 text-white' : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <CheckCircle2 className="h-10 w-10 text-teal-300" aria-hidden="true" />
          <span className="mt-2 text-xs font-bold">Paid Safely</span>
        </motion.div>
      </div>
    );
  }

  if (sceneId === 'suspicious-requests') {
    const blocked = stepIndex >= 2;
    return (
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <motion.div
          animate={{ scale: !blocked ? 1.03 : 0.96 }}
          className="rounded-xl border-2 border-rose-400 bg-rose-950/60 p-4 text-white"
        >
          <div className="flex items-center gap-2 text-rose-300">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase">Fake Collect Popup</span>
          </div>
          <p className="mt-2 tabular-nums text-base font-bold">
            &ldquo;Pay ₹2,000 to Claim Refund&rdquo;
          </p>
        </motion.div>

        <motion.div
          animate={{ scale: blocked ? 1.05 : 0.96 }}
          className={`rounded-xl border-2 p-4 ${
            blocked
              ? 'border-emerald-400 bg-emerald-950/70 text-white'
              : 'border-slate-700 bg-slate-900/70 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase">Safe Action</span>
          </div>
          <p className="mt-2 text-base font-bold">Tap Decline · Block Caller</p>
        </motion.div>
      </div>
    );
  }

  if (sceneId === 'monthly-budget') {
    const bars = [
      { label: 'Needs (50%)', pct: '50%', color: 'bg-sky-400', active: stepIndex === 1 },
      { label: 'Savings (20%)', pct: '20%', color: 'bg-emerald-400', active: stepIndex === 2 },
      { label: 'Wants (30%)', pct: '30%', color: 'bg-amber-400', active: stepIndex === 3 }
    ];
    return (
      <div className="w-full space-y-3">
        <div className="flex items-center justify-between text-white">
          <span className="inline-flex items-center gap-2 text-sm font-bold">
            <Wallet className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            Monthly Income Plan
          </span>
          <span className="tabular-nums text-base font-extrabold text-emerald-300">100%</span>
        </div>
        {bars.map((b) => (
          <div
            key={b.label}
            className={`rounded-lg border p-2.5 ${
              b.active ? 'border-white bg-slate-800' : 'border-slate-700 bg-slate-900/60'
            }`}
          >
            <div className="flex justify-between text-xs font-bold text-slate-200">
              <span>{b.label}</span>
              <span className="tabular-nums">{b.pct}</span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-700">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: b.pct }}
                transition={{ duration: 0.5 }}
                className={`h-full rounded-full ${b.color}`}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (sceneId === 'how-savings-work') {
    const heights = ['35%', '58%', '85%', '85%'];
    return (
      <div className="flex w-full items-center justify-around gap-4">
        <motion.div
          animate={{ scale: stepIndex === 0 ? 1.07 : 0.96 }}
          className="flex flex-col items-center rounded-xl border-2 border-emerald-400 bg-emerald-950/60 p-4 text-white"
        >
          <PiggyBank className="h-10 w-10 text-emerald-300" aria-hidden="true" />
          <span className="mt-2 tabular-nums text-sm font-bold">₹500 / month</span>
        </motion.div>

        <div className="flex h-28 items-end gap-3 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3">
          {[0, 1, 2].map((barIdx) => (
            <motion.div
              key={barIdx}
              animate={{
                height: stepIndex >= barIdx ? heights[barIdx] : '18%'
              }}
              className="w-8 rounded-t-md bg-emerald-400"
            />
          ))}
        </div>

        <motion.div
          animate={{ scale: stepIndex === 3 ? 1.07 : 0.96 }}
          className={`flex flex-col items-center rounded-xl border-2 p-4 ${
            stepIndex === 3
              ? 'border-amber-400 bg-amber-950/60 text-white'
              : 'border-slate-700 bg-slate-900/60 text-slate-300'
          }`}
        >
          <ShieldCheck className="h-10 w-10 text-amber-300" aria-hidden="true" />
          <span className="mt-2 text-xs font-bold">Regulated Bank / RD</span>
        </motion.div>
      </div>
    );
  }

  if (sceneId === 'online-scams-trick') {
    const stages = [
      { icon: AlertTriangle, label: '1. Panic / Greed', tone: 'text-amber-300' },
      { icon: ShieldAlert, label: '2. Forced Urgency', tone: 'text-rose-300' },
      { icon: KeyRound, label: '3. Ask OTP / App', tone: 'text-rose-300' },
      { icon: PhoneCall, label: '4. Hang Up · Call 1930', tone: 'text-emerald-300' }
    ];
    return (
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          const active = idx === stepIndex;
          return (
            <motion.div
              key={st.label}
              animate={{ scale: active ? 1.05 : 0.95, opacity: active ? 1 : 0.65 }}
              className={`flex flex-col items-center rounded-xl border-2 p-3 text-center ${
                active
                  ? idx === 3
                    ? 'border-emerald-400 bg-emerald-950/70 text-white'
                    : 'border-rose-400 bg-rose-950/60 text-white'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              <Icon className={`h-8 w-8 ${st.tone}`} aria-hidden="true" />
              <span className="mt-2 text-xs font-bold">{st.label}</span>
            </motion.div>
          );
        })}
      </div>
    );
  }

  // protect-personal-info
  const shields = [
    { icon: Lock, label: 'Keep OTP & PIN Private' },
    { icon: ShieldCheck, label: 'Guard Aadhaar & PAN' },
    { icon: Smartphone, label: 'Block Remote Apps' },
    { icon: KeyRound, label: 'Strong Phone Lock' }
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
      {shields.map((sh, idx) => {
        const Icon = sh.icon;
        const active = idx === stepIndex;
        return (
          <motion.div
            key={sh.label}
            animate={{ scale: active ? 1.05 : 0.95, opacity: active ? 1 : 0.65 }}
            className={`flex flex-col items-center rounded-xl border-2 p-3 text-center ${
              active
                ? 'border-sky-400 bg-sky-950/70 text-white shadow-md'
                : 'border-slate-700 bg-slate-900/70 text-slate-300'
            }`}
          >
            <Icon className="h-8 w-8 text-sky-300" aria-hidden="true" />
            <span className="mt-2 text-xs font-bold">{sh.label}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

export function AnimatedLessonPlayer({
  lessonId,
  sceneId,
  content,
  languageCode
}: AnimatedLessonPlayerProps) {
  const { t } = useTranslation();
  const audioState = useAudioPlayer();
  const steps = content.captions.length > 0 ? content.captions : [content.shortDesc];

  const [stepIndex, setStepIndex] = useState(0);
  const [isAnimationPlaying, setIsAnimationPlaying] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Reset stage cleanly when switching lesson
  useEffect(() => {
    setStepIndex(0);
    setIsAnimationPlaying(false);
    setVoiceError(null);
  }, [lessonId]);

  // Step timer only when user explicitly clicks Play Animation (never auto-plays)
  useEffect(() => {
    if (!isAnimationPlaying) return;
    const msPerStep = audioState.speed === 'slow' ? 5200 : 3800;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev + 1 >= steps.length) {
          setIsAnimationPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, msPerStep);
    return () => window.clearInterval(timer);
  }, [isAnimationPlaying, steps.length, audioState.speed]);

  const audioClipId = `anim-player-${lessonId}`;
  const isThisAudioActive = audioState.activeId === audioClipId;
  const isAudioPlaying = isThisAudioActive && audioState.status === 'playing';
  const isAudioPaused = isThisAudioActive && audioState.status === 'paused';
  const isAudioLoading = isThisAudioActive && audioState.status === 'loading';

  const handleToggleVoice = async () => {
    setVoiceError(null);
    if (isAudioPlaying) {
      pauseSpeaking();
      return;
    }
    if (isAudioPaused) {
      resumeSpeaking();
      return;
    }
    const textToRead = `${content.title}. ${steps[stepIndex] ?? content.narrationScript}`;
    const res = await speakText({
      text: textToRead,
      languageCode,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: audioClipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleListenFullLesson = async () => {
    setVoiceError(null);
    setIsAnimationPlaying(true);
    setStepIndex(0);
    const res = await speakText({
      text: `${content.title}. ${content.narrationScript}`,
      languageCode,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: audioClipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  return (
    <div className="space-y-4">
      {/* Interactive Visual Stage */}
      <div className="overflow-hidden rounded-2xl border border-slate-300 bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
          <span className="font-bold text-emerald-300">
            {t('videoCenter.animatedBadge')}
          </span>
          <span className="tabular-nums font-semibold">
            {t('audioControls.stepOf', {
              current: stepIndex + 1,
              total: steps.length
            })}
          </span>
        </div>

        <div className="flex min-h-[240px] flex-col items-center justify-center p-5 sm:min-h-[280px] sm:p-7">
          <SceneDiagram
            sceneId={sceneId}
            stepIndex={stepIndex}
            isPlaying={isAnimationPlaying}
          />
        </div>

        {/* Step Dots & Caption Bar */}
        {showCaptions && (
          <div className="border-t border-slate-800 bg-slate-900/95 px-4 py-3.5 sm:px-6">
            <p className="text-center text-sm font-semibold leading-relaxed text-white sm:text-base">
              {steps[stepIndex]}
            </p>
          </div>
        )}
      </div>

      {/* Control Deck */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!isAnimationPlaying && stepIndex >= steps.length - 1) {
                setStepIndex(0);
              }
              setIsAnimationPlaying((p) => !p);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#113a5e]"
          >
            {isAnimationPlaying ? (
              <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isAnimationPlaying
                ? t('videoCenter.pauseAnimation')
                : t('videoCenter.playAnimation')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAnimationPlaying(false);
              setStepIndex(0);
              stopSpeaking();
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78]"
          >
            <RotateCcw className="h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
            <span>{t('videoCenter.replayBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAnimationPlaying(false);
              setStepIndex((p) => Math.max(0, p - 1));
            }}
            disabled={stepIndex === 0}
            aria-label={t('audioControls.prevStep')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 hover:border-[#164b78] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsAnimationPlaying(false);
              setStepIndex((p) => Math.min(steps.length - 1, p + 1));
            }}
            disabled={stepIndex >= steps.length - 1}
            aria-label={t('audioControls.nextStep')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-800 hover:border-[#164b78] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleListenFullLesson()}
            disabled={isAudioLoading}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60 sm:text-sm"
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isAudioLoading
                ? t('audioControls.loadingAudio')
                : t('videoCenter.narrateFullBtn')}
            </span>
          </button>

          {(isAudioPlaying || isAudioPaused) && (
            <>
              <button
                type="button"
                onClick={() => void handleToggleVoice()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900"
              >
                {isAudioPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isAudioPlaying
                    ? t('audioControls.pause')
                    : t('audioControls.resume')}
                </span>
              </button>
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{t('audioControls.stop')}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowCaptions((p) => !p)}
            aria-pressed={showCaptions}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              showCaptions
                ? 'border-[#164b78] bg-white text-[#164b78]'
                : 'border-slate-300 bg-white text-slate-600'
            }`}
          >
            <Captions className="h-4 w-4" aria-hidden="true" />
            <span>{t('videoCenter.captionsToggle')}</span>
          </button>

          <div
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white p-0.5"
            role="group"
            aria-label={t('audioControls.speedLabel')}
          >
            <Gauge className="mx-1.5 h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleSpeedChange('normal')}
              aria-pressed={audioState.speed === 'normal'}
              className={`min-h-[34px] rounded-lg px-2 py-1 text-xs font-semibold ${
                audioState.speed === 'normal'
                  ? 'bg-[#164b78] text-white'
                  : 'text-slate-700'
              }`}
            >
              {t('audioControls.speedNormal')}
            </button>
            <button
              type="button"
              onClick={() => handleSpeedChange('slow')}
              aria-pressed={audioState.speed === 'slow'}
              className={`min-h-[34px] rounded-lg px-2 py-1 text-xs font-semibold ${
                audioState.speed === 'slow'
                  ? 'bg-[#164b78] text-white'
                  : 'text-slate-700'
              }`}
            >
              {t('audioControls.speedSlow')}
            </button>
          </div>
        </div>
      </div>

      {voiceError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"
        >
          {voiceError}
        </p>
      )}
    </div>
  );
}
