import type { PageId } from '../types/navigation';

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export interface LearningPathStep {
  id: string;
  title: string;
  kind: 'lesson' | 'video' | 'quiz' | 'simulator';
  page: PageId;
  duration: string;
  level: LearningLevel;
  trackId: string; // matches completedLessons, completedVideoLessons, or quizScores key
}

export interface LearningPath {
  id:
    | 'banking-beginners'
    | 'digital-payment-safety'
    | 'financial-literacy'
    | 'cyber-safety'
    | 'digital-skills-career';
  title: string;
  subtitle: string;
  level: LearningLevel;
  steps: LearningPathStep[];
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'banking-beginners',
    title: 'Path 1: Banking for Beginners',
    subtitle: 'Understand banks, account types, opening steps, passbooks, and safe ATM habits.',
    level: 'beginner',
    steps: [
      { id: 'bb-1', title: 'Understanding banks & savings accounts', kind: 'lesson', page: 'banking', duration: '3 min', level: 'beginner', trackId: 'savings-account' },
      { id: 'bb-2', title: 'How a Bank Account Works (animation)', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'beginner', trackId: 'fs-bank-account-basics' },
      { id: 'bb-3', title: 'Opening a bank account & KYC guide', kind: 'lesson', page: 'banking', duration: '4 min', level: 'beginner', trackId: 'account-opening' },
      { id: 'bb-4', title: 'Understanding passbooks, deposits & statements', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'beginner', trackId: 'fs-deposit-withdraw' },
      { id: 'bb-5', title: 'ATM and debit card basics', kind: 'lesson', page: 'banking', duration: '3 min', level: 'beginner', trackId: 'atm-debit' }
    ]
  },
  {
    id: 'digital-payment-safety',
    title: 'Path 2: Digital Payment Safety',
    subtitle: 'Learn UPI, QR codes, safe digital transfers, and protecting your secret PIN.',
    level: 'beginner',
    steps: [
      { id: 'dp-1', title: 'Understanding UPI payments', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'beginner', trackId: 'fs-upi-payments' },
      { id: 'dp-2', title: 'UPI Safety Shield (NPCI official)', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'beginner', trackId: 'yt-npci-upi-safety-shield-en' },
      { id: 'dp-3', title: 'Practice QR & UPI simulator', kind: 'simulator', page: 'digital-payments', duration: '4 min', level: 'intermediate', trackId: 'upi-simulator' },
      { id: 'dp-4', title: 'Spot suspicious payment requests', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'intermediate', trackId: 'fs-suspicious-requests' },
      { id: 'dp-5', title: 'UPI & Digital Payment Safety Quiz', kind: 'quiz', page: 'digital-payments', duration: '3 min', level: 'intermediate', trackId: 'lesson-quiz-upi-payments-page-quiz' }
    ]
  },
  {
    id: 'financial-literacy',
    title: 'Path 3: Financial Literacy',
    subtitle: 'Master income, expenses, needs vs wants, monthly budgets, savings, and loans.',
    level: 'intermediate',
    steps: [
      { id: 'fl-1', title: 'Understanding money: Basic quiz', kind: 'quiz', page: 'financial-literacy', duration: '3 min', level: 'beginner', trackId: 'topic-quiz-basics' },
      { id: 'fl-2', title: 'Make a simple monthly budget', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'intermediate', trackId: 'fs-monthly-budget' },
      { id: 'fl-3', title: 'Family budget planner lesson', kind: 'lesson', page: 'financial-literacy', duration: '4 min', level: 'intermediate', trackId: 'family-budget' },
      { id: 'fl-4', title: 'Why saving & emergency funds matter', kind: 'lesson', page: 'financial-literacy', duration: '3 min', level: 'intermediate', trackId: 'emergency-fund' },
      { id: 'fl-5', title: 'Understanding loans, interest & EMI', kind: 'lesson', page: 'financial-literacy', duration: '4 min', level: 'advanced', trackId: 'loan-terms' },
      { id: 'fl-6', title: 'Loans & Interest Quiz', kind: 'quiz', page: 'financial-literacy', duration: '3 min', level: 'advanced', trackId: 'topic-quiz-loans-emi' }
    ]
  },
  {
    id: 'cyber-safety',
    title: 'Path 4: Cyber Safety',
    subtitle: 'Recognize phishing, fake calls, payment scams, and learn how to report fraud.',
    level: 'intermediate',
    steps: [
      { id: 'cs-1', title: 'RBI Cyber Security Awareness', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'beginner', trackId: 'yt-rbi-cyber-security-en' },
      { id: 'cs-2', title: 'Recognising phishing & online scams', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'intermediate', trackId: 'fs-online-scams' },
      { id: 'cs-3', title: 'Fake KYC calls & messages (RBI)', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'intermediate', trackId: 'yt-rbi-kyc-fraud-en' },
      { id: 'cs-4', title: 'Avoiding money mule scams (RBI)', kind: 'video', page: 'watch-and-learn', duration: '2 min', level: 'advanced', trackId: 'yt-rbi-money-mule-en' },
      { id: 'cs-5', title: 'Protecting personal information', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'advanced', trackId: 'fs-personal-information' },
      { id: 'cs-6', title: 'Cyber Fraud Safety Quiz & 1930 guide', kind: 'quiz', page: 'cyber-safety', duration: '3 min', level: 'intermediate', trackId: 'cyber-quiz' }
    ]
  },
  {
    id: 'digital-skills-career',
    title: 'Path 5: Digital Skills & Career Awareness',
    subtitle: 'Explore digital literacy, safe online work, official portals, and job-scam defense.',
    level: 'advanced',
    steps: [
      { id: 'ds-1', title: 'Digital payments & literacy basics', kind: 'video', page: 'watch-and-learn', duration: '4 min', level: 'beginner', trackId: 'yt-ncfe-digital-payments-en' },
      { id: 'ds-2', title: 'KYC & official banking documents', kind: 'lesson', page: 'banking', duration: '3 min', level: 'beginner', trackId: 'kyc-basics' },
      { id: 'ds-3', title: 'Bonds & safe investing awareness (SEBI)', kind: 'video', page: 'watch-and-learn', duration: '3 min', level: 'advanced', trackId: 'yt-sebi-bonds-en' },
      { id: 'ds-4', title: 'Government financial schemes overview', kind: 'video', page: 'watch-and-learn', duration: '5 min', level: 'intermediate', trackId: 'yt-govt-schemes-hi' },
      { id: 'ds-5', title: 'Safe earning & spotting fake job scams', kind: 'lesson', page: 'learn-to-earn', duration: '4 min', level: 'intermediate', trackId: 'learn-to-earn-page-quiz' },
      { id: 'ds-6', title: 'Government Schemes Quiz', kind: 'quiz', page: 'financial-literacy', duration: '3 min', level: 'advanced', trackId: 'topic-quiz-govt-schemes' }
    ]
  }
];

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
}

export interface AchievementCheckInput {
  completedLessons: string[];
  completedVideoLessons: string[];
  quizScores: Record<string, { score: number; total: number }>;
  streakDays: number;
}

export interface ComputedAchievement extends AchievementDefinition {
  unlocked: boolean;
  progressText: string;
}

export function computeRealAchievements(input: AchievementCheckInput): ComputedAchievement[] {
  const uniqueLessons = new Set(input.completedLessons);
  const uniqueVideos = new Set(input.completedVideoLessons);
  const quizCount = Object.keys(input.quizScores).length;
  const totalCompleted = uniqueLessons.size + uniqueVideos.size;

  const bankingKeys = ['savings-account', 'account-opening', 'kyc-basics', 'atm-debit'];
  const bankingDone = bankingKeys.filter((k) => uniqueLessons.has(k)).length;

  const cyberKeys = ['fs-suspicious-requests', 'fs-online-scams', 'fs-personal-information'];
  const cyberVideoDone = cyberKeys.filter((k) => uniqueVideos.has(k)).length;
  const cyberQuizDone = uniqueLessons.has('cyber-quiz') || Boolean(input.quizScores['cyber-quiz']) || Boolean(input.quizScores['topic-quiz-otp-scams']);

  const upiDone = uniqueLessons.has('upi-simulator') || uniqueVideos.has('fs-upi-payments') || Boolean(input.quizScores['topic-quiz-upi-payments']);

  return [
    {
      id: 'first-lesson',
      title: 'First Lesson Completed',
      description: 'You started your financial literacy journey.',
      criteriaLabel: 'Complete any 1 lesson or video',
      unlocked: totalCompleted >= 1,
      progressText: `${Math.min(totalCompleted, 1)}/1`
    },
    {
      id: 'banking-basics',
      title: 'Banking Basics Completed',
      description: 'Completed all 4 core banking guides.',
      criteriaLabel: 'Finish Savings, Account Opening, KYC & ATM',
      unlocked: bankingDone === bankingKeys.length,
      progressText: `${bankingDone}/${bankingKeys.length}`
    },
    {
      id: 'digital-safety-learner',
      title: 'Digital Safety Learner',
      description: 'Practiced safe UPI payments or completed a digital safety lesson.',
      criteriaLabel: 'Finish UPI simulator, video, or quiz',
      unlocked: upiDone,
      progressText: upiDone ? '1/1' : '0/1'
    },
    {
      id: 'five-lessons',
      title: 'Five Lessons Completed',
      description: 'Built consistent financial awareness across 5 modules.',
      criteriaLabel: 'Complete 5 lessons or videos',
      unlocked: totalCompleted >= 5,
      progressText: `${Math.min(totalCompleted, 5)}/5`
    },
    {
      id: 'cyber-safety-complete',
      title: 'Cyber Safety Awareness Completed',
      description: 'Learned how to identify scams, phishing, and protect private details.',
      criteriaLabel: 'Complete 3 cyber videos + Cyber quiz',
      unlocked: cyberVideoDone === cyberKeys.length && cyberQuizDone,
      progressText: `${cyberVideoDone + (cyberQuizDone ? 1 : 0)}/4`
    },
    {
      id: 'quiz-explorer',
      title: 'Quiz Explorer',
      description: 'Tested your understanding across multiple financial topics.',
      criteriaLabel: 'Complete 3 different quizzes',
      unlocked: quizCount >= 3,
      progressText: `${Math.min(quizCount, 3)}/3`
    },
    {
      id: 'video-learner',
      title: 'Video Learner',
      description: 'Watched and completed 3 video or animated lessons.',
      criteriaLabel: 'Complete 3 Watch & Learn lessons',
      unlocked: uniqueVideos.size >= 3,
      progressText: `${Math.min(uniqueVideos.size, 3)}/3`
    },
    {
      id: 'streak-3',
      title: '3-Day Learning Streak',
      description: 'Learned on 3 consecutive calendar days.',
      criteriaLabel: 'Active for 3 consecutive days',
      unlocked: input.streakDays >= 3,
      progressText: `${Math.min(input.streakDays, 3)}/3`
    }
  ];
}
