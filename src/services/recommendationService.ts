import type { LearningLevel } from '../data/learningPaths';
import { BUILT_IN_VIDEO_CATALOG } from '../data/videoCatalog';
import type { PageId } from '../types/navigation';

export interface RecommendationItem {
  id: string;
  title: string;
  description: string;
  level: LearningLevel;
  page: PageId;
  kind: 'lesson' | 'video' | 'quiz' | 'simulator';
  reason: string;
  priority: number;
}

export interface RecommendationInput {
  learningLevel: LearningLevel;
  preferredLanguage: string;
  completedLessons: string[];
  completedVideoLessons: string[];
  savedVideoIds: string[];
  interestTopics: string[];
  quizScores: Record<string, { score: number; total: number }>;
}

const EDUCATIONAL_CATALOG: {
  id: string;
  topic: string;
  title: string;
  description: string;
  level: LearningLevel;
  page: PageId;
  kind: 'lesson' | 'video' | 'quiz' | 'simulator';
}[] = [
  { id: 'savings-account', topic: 'banking', title: 'What is a Savings Account?', description: 'Learn how a savings account keeps money safe and records deposits.', level: 'beginner', page: 'banking', kind: 'lesson' },
  { id: 'account-opening', topic: 'banking', title: 'Opening a Bank Account', description: 'Step-by-step guide to choosing an account and visiting your branch.', level: 'beginner', page: 'banking', kind: 'lesson' },
  { id: 'kyc-basics', topic: 'banking', title: 'KYC & Common Banking Documents', description: 'Know which official documents banks may ask for and spot fake KYC calls.', level: 'intermediate', page: 'banking', kind: 'lesson' },
  { id: 'atm-debit', topic: 'banking', title: 'ATM & Debit Card Safety', description: 'Practical habits for protecting your card and 4-digit PIN.', level: 'beginner', page: 'banking', kind: 'lesson' },
  { id: 'fs-upi-payments', topic: 'digital-payments', title: 'Understanding UPI Payments', description: 'Simple animated lesson on QR codes, UPI IDs, and PIN rules.', level: 'beginner', page: 'watch-and-learn', kind: 'video' },
  { id: 'upi-simulator', topic: 'digital-payments', title: 'UPI Safety Practice Simulator', description: 'Practice verifying receiver names and amounts before paying.', level: 'intermediate', page: 'digital-payments', kind: 'simulator' },
  { id: 'family-budget', topic: 'saving-budgeting', title: 'Monthly Budget Planning', description: 'Plan income, essentials, and realistic family savings.', level: 'intermediate', page: 'financial-literacy', kind: 'lesson' },
  { id: 'emergency-fund', topic: 'saving-budgeting', title: 'Emergency Fund Basics', description: 'Prepare a cushion for medical, repair, or unexpected needs.', level: 'intermediate', page: 'financial-literacy', kind: 'lesson' },
  { id: 'loan-terms', topic: 'loans-emi', title: 'Understanding Loans & Interest', description: 'Learn EMI calculations, interest rates, and safe borrowing.', level: 'advanced', page: 'financial-literacy', kind: 'lesson' },
  { id: 'fs-suspicious-requests', topic: 'cyber-safety', title: 'Spot Suspicious Payment Requests', description: 'Identify urgency tricks, fake rewards, and OTP scams.', level: 'beginner', page: 'watch-and-learn', kind: 'video' },
  { id: 'fs-personal-information', topic: 'cyber-safety', title: 'Digital Financial Security & Privacy', description: 'Protect passwords, OTPs, PINs, and personal identity.', level: 'advanced', page: 'watch-and-learn', kind: 'video' },
  { id: 'cyber-quiz', topic: 'cyber-safety', title: 'Cyber Fraud Safety Quiz', description: 'Test your ability to recognize fake calls, SMS links, and scams.', level: 'intermediate', page: 'cyber-safety', kind: 'quiz' },
  { id: 'learn-to-earn-page-quiz', topic: 'govt-schemes', title: 'Digital Skills & Fake Job Defense', description: 'Explore safe career portals and spot upfront-fee job scams.', level: 'advanced', page: 'learn-to-earn', kind: 'quiz' }
];

const QUIZ_TOPIC_TO_CATALOG_TOPIC: Record<string, string> = {
  'topic-quiz-upi-payments': 'digital-payments',
  'lesson-quiz-upi-payments-page-quiz': 'digital-payments',
  'topic-quiz-banking': 'banking',
  'banking-quiz': 'banking',
  'topic-quiz-savings-budgeting': 'saving-budgeting',
  'topic-quiz-loans-emi': 'loans-emi',
  'topic-quiz-otp-scams': 'cyber-safety',
  'topic-quiz-phishing-fraud': 'cyber-safety',
  'cyber-quiz': 'cyber-safety'
};

/**
 * Transparent, educational-only recommendation engine.
 * Never recommends financial products, investments, or loans based on personal data.
 */
export function buildPersonalizedRecommendations(
  input: RecommendationInput,
  maxItems = 4
): RecommendationItem[] {
  const doneSet = new Set([...input.completedLessons, ...input.completedVideoLessons]);
  const strugglingTopics = new Set<string>();

  for (const [quizId, record] of Object.entries(input.quizScores)) {
    if (record.total > 0 && record.score / record.total < 0.7) {
      const mapped = QUIZ_TOPIC_TO_CATALOG_TOPIC[quizId];
      if (mapped) strugglingTopics.add(mapped);
    }
  }

  const recommendations: RecommendationItem[] = [];

  for (const item of EDUCATIONAL_CATALOG) {
    if (doneSet.has(item.id)) continue;

    let priority = 10;
    const reasons: string[] = [];

    if (strugglingTopics.has(item.topic)) {
      priority += 45;
      reasons.push(`Recommended to practice ${item.topic.replace('-', ' ')} after a recent quiz score below 70%.`);
    }

    if (item.level === input.learningLevel) {
      priority += 25;
      reasons.push(`Matches your selected ${input.learningLevel} learning level.`);
    }

    if (input.interestTopics.includes(item.topic)) {
      priority += 18;
      reasons.push('Matches a topic you chose to learn.');
    }

    if (item.topic === 'banking' && input.completedLessons.includes('savings-account') && item.id === 'account-opening') {
      priority += 20;
      reasons.push('Next step after completing Savings Account basics.');
    }

    if (input.savedVideoIds.includes(item.id)) {
      priority += 22;
      reasons.push('You saved this lesson to review later.');
    }

    // Bonus for videos available in the user's preferred language
    const videoEntry = BUILT_IN_VIDEO_CATALOG.find((v) => v.id === item.id);
    if (videoEntry && videoEntry.originalLanguage === input.preferredLanguage) {
      priority += 12;
      reasons.push('Available directly in your preferred language.');
    }

    if (reasons.length === 0) {
      reasons.push('Builds foundational financial safety and literacy skills.');
    }

    recommendations.push({
      id: item.id,
      title: item.title,
      description: item.description,
      level: item.level,
      page: item.page,
      kind: item.kind,
      reason: reasons[0],
      priority
    });
  }

  // Surface any saved Watch & Learn video not yet completed
  for (const vidId of input.savedVideoIds) {
    if (doneSet.has(vidId) || recommendations.some((r) => r.id === vidId)) continue;
    const found = BUILT_IN_VIDEO_CATALOG.find((v) => v.id === vidId);
    if (!found) continue;
    recommendations.push({
      id: found.id,
      title: found.localized.en.title,
      description: found.localized.en.shortDesc,
      level: found.difficulty,
      page: 'watch-and-learn',
      kind: 'video',
      reason: 'Saved in your Watch & Learn list and not completed yet.',
      priority: 52
    });
  }

  return recommendations
    .sort((a, b) => b.priority - a.priority)
    .slice(0, maxItems);
}
