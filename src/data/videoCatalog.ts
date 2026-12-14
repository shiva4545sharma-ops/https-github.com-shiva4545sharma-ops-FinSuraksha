import type {
  LocalizedLessonContent,
  VideoCatalogEntry,
  VideoLanguageCode
} from '../types/videoLearning';

const quiz = (
  question: string,
  options: string[],
  correct: number,
  explanation: string
) => [{ q: question, options, correct, explanation }];

const lesson = (
  id: string,
  category: VideoCatalogEntry['category'],
  scene: NonNullable<VideoCatalogEntry['animationSceneId']>,
  title: string,
  shortDesc: string,
  narrationScript: string,
  transcript: string,
  duration: string,
  relatedPage: VideoCatalogEntry['relatedPage'],
  question: string,
  options: string[],
  correct: number,
  explanation: string
): VideoCatalogEntry => {
  const content: LocalizedLessonContent = {
    title,
    shortDesc,
    narrationScript,
    captions: [title, shortDesc, narrationScript],
    transcript,
    quiz: quiz(question, options, correct, explanation)
  };

  return {
    id,
    category,
    format: 'animation',
    provider: 'animation',
    animationSceneId: scene,
    duration,
    difficulty: 'beginner',
    isBeginnerRecommended: true,
    sourceName: 'FinSuraksha learning module',
    sourceUrl: 'https://fin-suraksha.vercel.app/',
    originalLanguage: 'en',
    supportedExplanationLanguages: ['en', 'hi', 'kn', 'te', 'ta', 'ml'],
    officialSubtitlesLanguages: [],
    status: 'published',
    relatedPage,
    localized: { en: content }
  };
};

/**
 * Built-in, original FinSuraksha animation lessons.
 * English is the reviewed source language; other languages use the
 * English fallback until their translations have been reviewed.
 */
export const BUILT_IN_VIDEO_CATALOG: VideoCatalogEntry[] = [
  lesson(
    'fs-bank-account-basics',
    'banking-basics',
    'bank-account-works',
    'How a Bank Account Works',
    'Understand deposits, withdrawals and the role of a bank account.',
    'A bank account helps you keep money safely and access it when needed. You can deposit money, withdraw money and review transactions through your bank. Keep your account details private and check statements regularly.',
    'A bank account records money deposited and withdrawn. Use official bank channels, protect your PIN and review transactions.',
    '3 min',
    'banking',
    'Which action helps you monitor your bank account?',
    ['Ignore messages from your bank', 'Review your account statement', 'Share your PIN'],
    1,
    'Reviewing statements helps you notice transactions you do not recognise.'
  ),
  lesson(
    'fs-deposit-withdraw',
    'banking-basics',
    'deposit-withdraw',
    'Deposits and Withdrawals',
    'Learn the difference between adding money and taking money out.',
    'A deposit adds money to your account. A withdrawal takes money out. Always use authorised bank channels, keep receipts when available and check that the amount shown is correct.',
    'A deposit adds funds to an account. A withdrawal removes funds from an account. Check the amount and keep a record of transactions.',
    '2 min',
    'banking',
    'What does a deposit do?',
    ['Adds money to an account', 'Closes an account', 'Changes your PIN'],
    0,
    'A deposit adds money to your bank account.'
  ),
  lesson(
    'fs-atm-safety',
    'atm-card-safety',
    'atm-transactions',
    'Using an ATM Safely',
    'Learn simple habits for safer ATM visits.',
    'Use an ATM in a well-lit and secure location. Keep your PIN private, cover the keypad while entering it and take your card and cash before leaving. If the machine behaves unusually, cancel the transaction and contact your bank through its official channel.',
    'Protect your PIN, check the ATM surroundings and take your card and cash before leaving.',
    '3 min',
    'banking',
    'Should you share your ATM PIN with someone offering help?',
    ['Yes, if they seem helpful', 'No, keep it private', 'Only over a phone call'],
    1,
    'Your ATM PIN is confidential and should never be shared.'
  ),
  lesson(
    'fs-upi-payments',
    'upi-digital-payments',
    'upi-payments',
    'Understanding UPI Payments',
    'Understand payment requests and basic UPI safety.',
    'UPI lets you send and receive money using a supported payment app. Check the receiver name and amount before approving a payment. You do not need to enter your UPI PIN to receive money. Never approve an unexpected collect request.',
    'Check the receiver and amount before paying. A UPI PIN authorises a payment; it is not needed to receive money.',
    '3 min',
    'digital-payments',
    'Do you need to enter your UPI PIN to receive money?',
    ['Yes, always', 'No', 'Only for small amounts'],
    1,
    'A UPI PIN is used to authorise payments, not to receive money.'
  ),
  lesson(
    'fs-suspicious-requests',
    'cyber-fraud-awareness',
    'suspicious-requests',
    'Spot Suspicious Payment Requests',
    'Pause and verify unexpected requests for money or personal details.',
    'Be careful when a message or caller creates urgency, promises a reward or asks for a PIN or one-time password. Stop, do not share confidential details and verify the request using the organisation’s official contact information.',
    'Unexpected urgency, rewards and requests for confidential details are warning signs. Pause and verify independently.',
    '3 min',
    'cyber-safety',
    'What should you do when an unknown caller asks for an OTP?',
    ['Share it quickly', 'Do not share it and verify independently', 'Post it online'],
    1,
    'Never share an OTP with another person.'
  ),
  lesson(
    'fs-monthly-budget',
    'saving-budgeting',
    'monthly-budget',
    'Make a Simple Monthly Budget',
    'Plan income, essential expenses, savings and personal spending.',
    'A budget is a simple plan for your money. List the money you expect to receive, write down essential expenses and set a realistic savings goal. Review your plan and adjust it when your needs change.',
    'A budget helps you plan income and expenses. Set priorities, include savings and review the plan regularly.',
    '2 min',
    'financial-literacy',
    'What is the main purpose of a budget?',
    ['To plan income and expenses', 'To spend without tracking', 'To share bank passwords'],
    0,
    'A budget helps you plan how money will be used.'
  ),
  lesson(
    'fs-how-savings-work',
    'saving-budgeting',
    'how-savings-work',
    'Why Saving Matters',
    'Build a savings habit for planned needs and unexpected expenses.',
    'Saving means keeping aside part of the money you receive instead of spending all of it. Start with a manageable amount, keep your goal clear and choose a safe, suitable place to save.',
    'Saving regularly can help you prepare for future needs. Choose a realistic goal and track your progress.',
    '2 min',
    'financial-literacy',
    'Which habit supports saving?',
    ['Spend all available money', 'Set aside a planned amount regularly', 'Ignore your expenses'],
    1,
    'Regularly setting aside a planned amount helps build a savings habit.'
  ),
  lesson(
    'fs-online-scams',
    'cyber-fraud-awareness',
    'online-scams-trick',
    'Recognise Common Online Scam Signs',
    'Learn to pause when a website, message or offer feels unusual.',
    'Unexpected prizes, pressure to act immediately, suspicious links and requests for confidential information can be warning signs. Do not click unknown links. Visit the organisation’s official website yourself and ask a trusted adult or official support channel if you are unsure.',
    'Be cautious with unexpected prizes, urgent messages, unknown links and requests for confidential information.',
    '3 min',
    'cyber-safety',
    'What is a safer way to visit a bank website?',
    ['Open a random message link', 'Type the official address yourself', 'Use a link sent by an unknown caller'],
    1,
    'Using the official address helps avoid lookalike and misleading links.'
  ),
  lesson(
    'fs-personal-information',
    'online-banking-safety',
    'protect-personal-info',
    'Protect Your Personal Information',
    'Know which details should remain private.',
    'Keep passwords, one-time passwords, card PINs and UPI PINs private. Use different strong passwords, enable available account security features and tell your bank through official channels if you suspect that account details have been exposed.',
    'Keep passwords, OTPs and PINs private. Use account security features and contact your bank through official channels if concerned.',
    '3 min',
    'cyber-safety',
    'Which detail should you keep private?',
    ['Your favourite colour', 'Your one-time password', 'A public website address'],
    1,
    'An OTP is a confidential security code and should not be shared.'
  )
];

export function getLocalizedLessonContent(
  entry: VideoCatalogEntry,
  languageCode: VideoLanguageCode
): LocalizedLessonContent {
  return entry.localized[languageCode] ?? entry.localized.en;
}
