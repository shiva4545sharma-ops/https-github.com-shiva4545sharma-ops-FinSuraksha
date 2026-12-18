export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type QuizTopicId =
  | 'basics'
  | 'savings-budgeting'
  | 'banking'
  | 'upi-payments'
  | 'online-safety'
  | 'otp-scams'
  | 'phishing-fraud'
  | 'loans-emi'
  | 'govt-schemes';

export interface LocalizedQuizText {
  q: string;
  options: string[];
  explanation: string;
}

export interface TopicQuizQuestion {
  id: string;
  topic: QuizTopicId;
  difficulty: QuizDifficulty;
  correct: number;
  en: LocalizedQuizText;
  hi?: LocalizedQuizText;
  ur?: LocalizedQuizText;
}

export interface QuizTopicMeta {
  id: QuizTopicId;
  label: { en: string; hi: string; ur: string };
  description: { en: string; hi: string; ur: string };
}

export const QUIZ_TOPICS: QuizTopicMeta[] = [
  {
    id: 'basics',
    label: { en: 'Basic Money Knowledge', hi: 'बुनियादी धन ज्ञान', ur: 'بنیادی مالی علم' },
    description: {
      en: 'Income, needs vs wants, and safe money habits.',
      hi: 'आय, ज़रूरत बनाम इच्छा और सुरक्षित धन आदतें।',
      ur: 'آمدنی، ضرورت اور خواہش، اور محفوظ مالی عادات۔'
    }
  },
  {
    id: 'savings-budgeting',
    label: { en: 'Savings & Budgeting', hi: 'बचत और बजट', ur: 'بچت اور بجٹ' },
    description: {
      en: 'Monthly planning, emergency funds, and regular saving.',
      hi: 'मासिक योजना, आपातकालीन फंड और नियमित बचत।',
      ur: 'ماہانہ منصوبہ بندی، ہنگامی فنڈ اور باقاعدہ بچت۔'
    }
  },
  {
    id: 'banking',
    label: { en: 'Banking Services', hi: 'बैंकिंग सेवाएँ', ur: 'بینکنگ خدمات' },
    description: {
      en: 'Savings accounts, passbooks, KYC, IFSC, and ATM usage.',
      hi: 'बचत खाता, पासबुक, KYC, IFSC और ATM का सुरक्षित उपयोग।',
      ur: 'سیونگ اکاؤنٹ، پاس بک، KYC، IFSC اور ATM کا استعمال۔'
    }
  },
  {
    id: 'upi-payments',
    label: { en: 'UPI & Digital Payments', hi: 'UPI और डिजिटल भुगतान', ur: 'UPI اور ڈیجیٹل ادائیگی' },
    description: {
      en: 'QR codes, UPI PIN rules, and collect request safety.',
      hi: 'QR कोड, UPI PIN नियम और कलेक्ट रिक्वेस्ट सुरक्षा।',
      ur: 'QR کوڈ، UPI پن اصول اور کلیکٹ ریکویسٹ حفاظت۔'
    }
  },
  {
    id: 'online-safety',
    label: { en: 'Online Banking Safety', hi: 'ऑनलाइन बैंकिंग सुरक्षा', ur: 'آن لائن بینکنگ حفاظت' },
    description: {
      en: 'Strong passwords, public Wi-Fi risks, and app security.',
      hi: 'मज़बूत पासवर्ड, पब्लिक वाई-फाई जोखिम और ऐप सुरक्षा।',
      ur: 'مضبوط پاسورڈ، پبلک وائی فائی خطرات اور ایپ حفاظت۔'
    }
  },
  {
    id: 'otp-scams',
    label: { en: 'OTP Scams & Fake Calls', hi: 'OTP स्कैम और फर्जी कॉल', ur: 'OTP اسکام اور جعلی کالز' },
    description: {
      en: 'Spotting fake bank callers and screen-sharing traps.',
      hi: 'फर्जी बैंक कॉलर और स्क्रीन-शेयरिंग जाल से बचाव।',
      ur: 'جعلی بینک کالرز اور اسکرین شیئرنگ دھوکے سے بچاؤ۔'
    }
  },
  {
    id: 'phishing-fraud',
    label: { en: 'Phishing & Online Fraud', hi: 'फिशिंग और ऑनलाइन धोखा', ur: 'فشنگ اور آن لائن فراڈ' },
    description: {
      en: 'Suspicious SMS links, fake prizes, and reporting on 1930.',
      hi: 'संदिग्ध SMS लिंक, फर्जी इनाम और 1930 पर रिपोर्टिंग।',
      ur: 'مشکوک SMS لنک، جعلی انعام اور 1930 پر شکایت۔'
    }
  },
  {
    id: 'loans-emi',
    label: { en: 'Loans, Interest & EMI', hi: 'लोन, ब्याज और EMI', ur: 'قرض، سود اور EMI' },
    description: {
      en: 'Interest rates, safe borrowing, and avoiding loan app traps.',
      hi: 'ब्याज दर, सुरक्षित उधार और फर्जी लोन ऐप से बचाव।',
      ur: 'شرح سود، محفوظ قرض اور جعلی لون ایپس سے بچاؤ۔'
    }
  },
  {
    id: 'govt-schemes',
    label: { en: 'Government Schemes', hi: 'सरकारी योजनाएँ', ur: 'سرکاری اسکیمیں' },
    description: {
      en: 'PMJDY, PMSBY, PMJJBY, Atal Pension, and Sukanya Samriddhi.',
      hi: 'जन धन, सुरक्षा बीमा, जीवन ज्योति बीमा, अटल पेंशन व सुकन्या समृद्धि।',
      ur: 'جن دھن، سرکشا بیما، جیون جیوتی بیما اور اٹل پنشن۔'
    }
  }
];

export const ALL_TOPIC_QUIZ_QUESTIONS: TopicQuizQuestion[] = [
  // 1. Basic Money Knowledge
  {
    id: 'basics-1', topic: 'basics', difficulty: 'beginner', correct: 0,
    en: { q: 'Which of these is a "need" rather than a "want"?', options: ['Daily food and medicines', 'A second luxury watch', 'Paid gaming skins'], explanation: 'Needs are essentials required for safe, healthy living such as food, water, shelter, and medicines.' },
    hi: { q: 'इनमें से कौन-सी चीज़ "ज़रूरत" (Need) है?', options: ['रोज़ाना भोजन और दवाइयाँ', 'दूसरी महँगी घड़ी', 'गेम में महँगे आइटम'], explanation: 'भोजन, पानी, घर और दवाइयाँ जीवन की बुनियादी ज़रूरतें हैं।' },
    ur: { q: 'ان میں سے کون سی چیز بنیادی "ضرورت" ہے؟', options: ['روزانہ کھانا اور دوائیاں', 'دوسری مہنگی گھڑی', 'گیمنگ آئٹمز'], explanation: 'کھانا، پانی، گھر اور دوائیاں بنیادی ضروریات ہیں۔' }
  },
  {
    id: 'basics-2', topic: 'basics', difficulty: 'beginner', correct: 1,
    en: { q: 'What is the safest place to keep your extra cash long-term?', options: ['Under the mattress at home', 'In a regulated bank savings account', 'With an unknown neighbor'], explanation: 'A bank account protects money from theft, fire, and loss while earning interest.' },
    hi: { q: 'अतिरिक्त पैसे लंबे समय तक रखने की सबसे सुरक्षित जगह कौन-सी है?', options: ['घर में गद्दे के नीचे', 'बैंक के बचत खाते में', 'किसी अनजान व्यक्ति के पास'], explanation: 'बैंक खाता पैसे को चोरी व नुकसान से बचाता है और ब्याज भी देता है।' }
  },
  {
    id: 'basics-3', topic: 'basics', difficulty: 'intermediate', correct: 2,
    en: { q: 'What happens when prices rise over time (inflation)?', options: ['Cash buys more goods', 'Nothing changes', 'The same amount of money buys fewer goods'], explanation: 'Inflation reduces purchasing power, so keeping all money idle without interest or planning loses value.' }
  },
  {
    id: 'basics-4', topic: 'basics', difficulty: 'intermediate', correct: 0,
    en: { q: 'Which habit best helps a family avoid money stress?', options: ['Writing down monthly income and expenses', 'Borrowing whenever cash runs low', 'Ignoring small daily spends'], explanation: 'Tracking income and expenses gives you full control over where your money goes.' }
  },
  {
    id: 'basics-5', topic: 'basics', difficulty: 'advanced', correct: 1,
    en: { q: 'What does compound interest mean?', options: ['Paying a penalty every month', 'Earning interest on both your original deposit and past interest', 'A fixed government tax'], explanation: 'Compound interest helps savings grow faster over long periods because interest earns additional interest.' }
  },

  // 2. Savings & Budgeting
  {
    id: 'sav-1', topic: 'savings-budgeting', difficulty: 'beginner', correct: 0,
    en: { q: 'When is the best time to set aside savings?', options: ['As soon as you receive income', 'Only if money is left at month-end', 'Only once a year'], explanation: 'Saving first ensures you consistently build your reserve instead of spending everything.' },
    hi: { q: 'बचत अलग रखने का सबसे अच्छा समय कब है?', options: ['कमाई मिलते ही तुरंत', 'महीने के अंत में बचे तब', 'साल में केवल एक बार'], explanation: 'कमाई आते ही बचत अलग रखने से नियमित बचत की आदत बनती है।' },
    ur: { q: 'بچت الگ رکھنے کا بہترین وقت کون سا ہے؟', options: ['آمدنی ملتے ہی فوراً', 'مہینے کے آخر میں بچنے پر', 'سال میں صرف ایک بار'], explanation: 'آمدنی آتے ہی بچت الگ رکھنے سے باقاعدہ عادت بنتی ہے۔' }
  },
  {
    id: 'sav-2', topic: 'savings-budgeting', difficulty: 'beginner', correct: 1,
    en: { q: 'What is an emergency fund used for?', options: ['Impulse festival shopping', 'Unexpected medical, repair, or job-loss expenses', 'Lottery tickets'], explanation: 'An emergency fund protects your family from taking costly debt during sudden crises.' }
  },
  {
    id: 'sav-3', topic: 'savings-budgeting', difficulty: 'intermediate', correct: 2,
    en: { q: 'In the popular 50-30-20 budget rule, what does 20% stand for?', options: ['Entertainment only', 'Snacks and eating out', 'Savings and debt repayment'], explanation: 'Allocating 50% to needs, 30% to wants, and 20% to savings/debt keeps finances balanced.' }
  },
  {
    id: 'sav-4', topic: 'savings-budgeting', difficulty: 'intermediate', correct: 0,
    en: { q: 'Ideally, how many months of essential expenses should an emergency fund cover?', options: ['3 to 6 months', '1 week', '50 years'], explanation: 'Covering 3 to 6 months of basic living costs gives your household real breathing room during emergencies.' }
  },
  {
    id: 'sav-5', topic: 'savings-budgeting', difficulty: 'advanced', correct: 1,
    en: { q: 'Why should you compare Fixed Deposits (FD) with Recurring Deposits (RD)?', options: ['They are identical in every way', 'FD invests one lump sum; RD lets you deposit a fixed amount every month', 'Neither is offered by Indian banks'], explanation: 'RDs suit monthly savers, while FDs suit people who already have a lump sum ready to lock in.' }
  },

  // 3. Banking Services
  {
    id: 'bank-1', topic: 'banking', difficulty: 'beginner', correct: 1,
    en: { q: 'Why is updating your bank passbook or checking statements useful?', options: ['To decorate your home', 'To verify every deposit/withdrawal and spot unauthorized entries', 'It increases your ATM limit'], explanation: 'Regularly reviewing transactions helps detect mistakes or fraud early.' },
    hi: { q: 'पासबुक अपडेट करना या स्टेटमेंट जाँचना क्यों ज़रूरी है?', options: ['घर सजाने के लिए', 'हर लेन-देन की जाँच और अनजान कटौती पकड़ने के लिए', 'ATM की सीमा बढ़ाने के लिए'], explanation: 'नियमित जाँच से गलत या फर्जी लेन-देन तुरंत पकड़ा जा सकता है।' }
  },
  {
    id: 'bank-2', topic: 'banking', difficulty: 'beginner', correct: 0,
    en: { q: 'Where should you complete your KYC or Re-KYC update?', options: ['Official bank branch, official app, or authorised Video KYC', 'Through a random SMS link', 'By sending Aadhaar photos on WhatsApp to a caller'], explanation: 'Genuine banks never ask for KYC updates through random text links or unknown callers.' }
  },
  {
    id: 'bank-3', topic: 'banking', difficulty: 'intermediate', correct: 2,
    en: { q: 'What is an IFSC code used for?', options: ['Unlocking your ATM card', 'Buying groceries with cash', 'Identifying a specific bank branch for online transfers like NEFT/RTGS/IMPS'], explanation: 'The 11-character IFSC code ensures online transfers reach the exact intended bank branch.' }
  },
  {
    id: 'bank-4', topic: 'banking', difficulty: 'intermediate', correct: 1,
    en: { q: 'Why should you add a "nominee" to your bank account?', options: ['So strangers can withdraw money', 'So your chosen family member can smoothly claim the funds if something happens to you', 'To skip KYC rules'], explanation: 'Nomination protects your family from legal delays when accessing savings.' }
  },
  {
    id: 'bank-5', topic: 'banking', difficulty: 'advanced', correct: 0,
    en: { q: 'If your ATM card is swallowed or cash is not dispensed after debit, what is the safest step?', options: ['Note the ATM ID/time, save any slip, and raise a complaint with your bank through official channels', 'Accept help from a stranger offering to call a helpline number pasted on the wall', 'Share your PIN to reverse the charge'], explanation: 'Always contact your bank via its official website, app, branch, or number on the back of your card.' }
  },

  // 4. UPI & Digital Payments
  {
    id: 'upi-1', topic: 'upi-payments', difficulty: 'beginner', correct: 1,
    en: { q: 'Do you need to enter your UPI PIN to RECEIVE money?', options: ['Yes, every time', 'No — a UPI PIN is ONLY for sending money', 'Only when receiving over ₹500'], explanation: 'Anyone asking you to enter your UPI PIN to receive a refund, prize, or payment is trying to scam you.' },
    hi: { q: 'क्या पैसे प्राप्त करने के लिए UPI PIN डालना पड़ता है?', options: ['हाँ, हमेशा', 'नहीं — UPI PIN केवल पैसे भेजने के लिए होता है', '₹500 से ज़्यादा आने पर'], explanation: 'यदि कोई पैसे देने के नाम पर PIN डालने को कहे तो वह ठगी है।' },
    ur: { q: 'کیا پیسے وصول کرنے کے لیے UPI پن درج کرنا ضروری ہے؟', options: ['جی ہاں، ہر بار', 'نہیں — UPI پن صرف پیسے بھیجنے کے لیے ہوتا ہے', 'صرف بڑی رقم کے لیے'], explanation: 'رقم وصول کرنے کے لیے پن کی ضرورت نہیں ہوتی۔' }
  },
  {
    id: 'upi-2', topic: 'upi-payments', difficulty: 'beginner', correct: 0,
    en: { q: 'Before entering your UPI PIN to pay a shopkeeper, what must you check?', options: ['The receiver’s name and exact rupee amount on screen', 'Only the shopkeeper’s smile', 'Nothing, just press pay quickly'], explanation: 'Checking both name and amount prevents paying the wrong person or wrong number of zeros.' }
  },
  {
    id: 'upi-3', topic: 'upi-payments', difficulty: 'intermediate', correct: 2,
    en: { q: 'What is a "collect request" scam on UPI?', options: ['A bank interest payout', 'A free cashback gift', 'A fraudster sending a payment request pretending you will receive money if you approve it'], explanation: 'Approving a collect request and entering your PIN deducts money from your account.' }
  },
  {
    id: 'upi-4', topic: 'upi-payments', difficulty: 'intermediate', correct: 1,
    en: { q: 'Which app is the safest to download for UPI payments?', options: ['An APK link sent on WhatsApp', 'Official BHIM, bank, or verified UPI app from the official app store', 'A screen-sharing app'], explanation: 'Only install payment apps from official app stores (Google Play Store / Apple App Store).' }
  },
  {
    id: 'upi-5', topic: 'upi-payments', difficulty: 'advanced', correct: 0,
    en: { q: 'What should you do if a UPI payment shows "pending" after money left your account?', options: ['Wait and check your bank/app status before paying again, and raise a dispute inside the official app if needed', 'Search Google for random customer care numbers and share your PIN', 'Send the same money five more times'], explanation: 'Most pending UPI payments settle or auto-reverse; calling unverified numbers online risks fraud.' }
  },

  // 5. Online Banking Safety
  {
    id: 'safe-1', topic: 'online-safety', difficulty: 'beginner', correct: 2,
    en: { q: 'Which of these is the strongest banking password?', options: ['123456', 'yourname1990', 'A long mix of uppercase, lowercase, numbers & symbols unique to that account'], explanation: 'Unique, long passwords are much harder for scammers to guess or crack.' }
  },
  {
    id: 'safe-2', topic: 'online-safety', difficulty: 'beginner', correct: 1,
    en: { q: 'Should you do net banking while connected to free open public Wi-Fi?', options: ['Yes, it is always safer', 'No — avoid banking on unsecured public Wi-Fi; use your mobile data instead', 'Only at night'], explanation: 'Unsecured public Wi-Fi can let attackers intercept sensitive login data.' }
  },
  {
    id: 'safe-3', topic: 'online-safety', difficulty: 'intermediate', correct: 0,
    en: { q: 'Why is a phone screen lock (PIN/pattern/biometric) important for banking?', options: ['It adds an extra layer of protection if your phone is lost or borrowed', 'It speeds up YouTube videos', 'It lowers bank charges'], explanation: 'A screen lock stops strangers from opening your SMS OTPs and banking apps.' }
  },
  {
    id: 'safe-4', topic: 'online-safety', difficulty: 'intermediate', correct: 2,
    en: { q: 'What should you check in the browser address bar before logging into net banking?', options: ['Only the bank logo color', 'Ads at the bottom of the page', 'That the exact official domain name starts with https://'], explanation: 'Scammers build lookalike websites; verifying the exact official URL prevents credential theft.' }
  },
  {
    id: 'safe-5', topic: 'online-safety', difficulty: 'advanced', correct: 1,
    en: { q: 'What is Two-Factor Authentication (2FA)?', options: ['Sharing your password with two friends', 'Using a second verification step (like an OTP/app prompt) in addition to your password', 'Logging in from two phones'], explanation: 'Even if someone guesses your password, 2FA blocks unauthorized access without the second factor.' }
  },

  // 6. OTP Scams & Fake Calls
  {
    id: 'otp-1', topic: 'otp-scams', difficulty: 'beginner', correct: 1,
    en: { q: 'A caller says: "I am from your bank; share the OTP right now or your card will be blocked." What should you do?', options: ['Share the OTP quickly', 'Hang up immediately and do NOT share the OTP', 'Read out only the first 3 digits'], explanation: 'Banks never ask for OTPs, PINs, or CVV over the phone.' },
    hi: { q: 'कॉलर कहता है: "बैंक से बोल रहा हूँ, तुरंत OTP बताओ नहीं तो कार्ड बंद हो जाएगा।" आप क्या करेंगे?', options: ['तुरंत OTP बता देंगे', 'तुरंत कॉल काट देंगे और OTP नहीं बताएँगे', 'पहले 3 अंक बता देंगे'], explanation: 'बैंक कभी भी फोन पर OTP, PIN या CVV नहीं माँगता।' }
  },
  {
    id: 'otp-2', topic: 'otp-scams', difficulty: 'beginner', correct: 0,
    en: { q: 'Why do fraudsters ask victims to install apps like AnyDesk or TeamViewer?', options: ['To secretly watch your screen and steal OTPs and banking details', 'To clean your phone battery', 'To add free interest'], explanation: 'Remote-access apps let scammers see everything on your screen including incoming OTP SMS.' }
  },
  {
    id: 'otp-3', topic: 'otp-scams', difficulty: 'intermediate', correct: 2,
    en: { q: 'Someone threatens you with a "digital arrest" over a video call claiming to be police/CBI. What is true?', options: ['You must pay bail money via UPI right now', 'Police legally conduct arrests on WhatsApp video calls', 'There is NO such thing as a "digital arrest" — disconnect and report to 1930'], explanation: 'Law enforcement agencies in India never arrest citizens or demand money over video calls.' }
  },
  {
    id: 'otp-4', topic: 'otp-scams', difficulty: 'intermediate', correct: 1,
    en: { q: 'You accidentally got a "wrongly sent OTP" call from a stranger. What should you do?', options: ['Be polite and read the OTP', 'Refuse and hang up — it is likely someone trying to log into your account', 'Forward the SMS to them'], explanation: 'Never share any OTP received on your phone, even if the caller sounds polite or confused.' }
  },
  {
    id: 'otp-5', topic: 'otp-scams', difficulty: 'advanced', correct: 0,
    en: { q: 'If you already shared an OTP and money was stolen, which helpline must you call immediately?', options: ['1930 (National Cyber Fraud Helpline) and your bank', 'Wait one month to see what happens', 'Ask a stranger on social media to recover it for a fee'], explanation: 'Reporting inside the first "golden hour" helps banks freeze the fraudulent money trail.' }
  },

  // 7. Phishing Links & Online Fraud
  {
    id: 'phish-1', topic: 'phishing-fraud', difficulty: 'beginner', correct: 1,
    en: { q: 'You get an SMS: "Congrats! You won ₹5 lakh lottery. Click bit.ly/xyz to claim." What is this?', options: ['A real government gift', 'A phishing / lottery scam — delete and do not click', 'A bank bonus'], explanation: 'Unexpected prizes and shortened links asking for personal info or fees are classic scams.' },
    hi: { q: 'SMS आता है: "बधाई! आपने ₹5 लाख जीते हैं, लिंक पर क्लिक करें।" यह क्या है?', options: ['असली सरकारी इनाम', 'फिशिंग / लॉटरी ठगी — क्लिक न करें', 'बैंक का बोनस'], explanation: 'अचानक इनाम और अनजान लिंक हमेशा धोखाधड़ी के संकेत होते हैं।' }
  },
  {
    id: 'phish-2', topic: 'phishing-fraud', difficulty: 'beginner', correct: 0,
    en: { q: 'Where can you officially file an online cybercrime complaint in India?', options: ['https://cybercrime.gov.in/', 'Random Instagram comment pages', 'A paid recovery agent'], explanation: 'The National Cyber Crime Reporting Portal is the only official government portal.' }
  },
  {
    id: 'phish-3', topic: 'phishing-fraud', difficulty: 'intermediate', correct: 2,
    en: { q: 'A WhatsApp job offer promises ₹5,000/day for liking videos, but asks for a ₹1,000 registration fee first. What is it?', options: ['A dream career', 'A safe RBI job', 'A fake task/job scam — never pay upfront fees for a job'], explanation: 'Legitimate employers never ask job seekers to pay fees or send money to "unlock tasks".' }
  },
  {
    id: 'phish-4', topic: 'phishing-fraud', difficulty: 'intermediate', correct: 1,
    en: { q: 'Which warning sign indicates a fake website?', options: ['Verified official bank domain', 'Urgent countdown timers, spelling errors, and requests for card PIN/OTP', 'Clear branch address'], explanation: 'Fake sites use urgency, typos, and unusual requests for confidential PINs/OTPs.' }
  },
  {
    id: 'phish-5', topic: 'phishing-fraud', difficulty: 'advanced', correct: 0,
    en: { q: 'Which official Indian portal helps check SIMs issued in your name and report suspected fraud calls/SMS?', options: ['Sanchar Saathi (sancharsaathi.gov.in)', 'Unknown Telegram bots', 'Private SMS forwarders'], explanation: 'Sanchar Saathi is the Department of Telecommunications portal for citizen telecom safety.' }
  },

  // 8. Loans, Interest Rates & Repayment
  {
    id: 'loan-1', topic: 'loans-emi', difficulty: 'beginner', correct: 1,
    en: { q: 'What does EMI stand for?', options: ['Extra Money Income', 'Equated Monthly Instalment', 'Easy Mobile Internet'], explanation: 'EMI is the fixed monthly amount paid to repay a loan (principal + interest).' },
    hi: { q: 'EMI का पूरा मतलब क्या होता है?', options: ['अतिरिक्त मासिक आय', 'समान मासिक किस्त (Equated Monthly Instalment)', 'आसान मोबाइल इंटरनेट'], explanation: 'EMI वह तय रकम है जो आप हर महीने लोन (मूलधन + ब्याज) चुकाने के लिए भरते हैं।' }
  },
  {
    id: 'loan-2', topic: 'loans-emi', difficulty: 'beginner', correct: 0,
    en: { q: 'Before signing any loan paper, what should you always check?', options: ['Interest rate, processing fees, tenure, and total repayment amount', 'Only the lender’s poster color', 'Nothing — sign blindly'], explanation: 'Comparing total cost protects you from hidden charges and unaffordable debt.' }
  },
  {
    id: 'loan-3', topic: 'loans-emi', difficulty: 'intermediate', correct: 2,
    en: { q: 'What happens if you consistently miss loan EMI payments?', options: ['The loan becomes free', 'Your savings double', 'Late penalties apply and your credit score drops, making future loans harder/costlier'], explanation: 'Paying on time keeps debt manageable and builds a strong credit history.' }
  },
  {
    id: 'loan-4', topic: 'loans-emi', difficulty: 'intermediate', correct: 1,
    en: { q: 'Which lender is safest to borrow from?', options: ['An unverified WhatsApp instant-loan app demanding phone contacts', 'An RBI-regulated bank, cooperative bank, or registered NBFC', 'Informal lenders charging hidden daily interest'], explanation: 'Unregistered loan apps often charge extreme interest and harass borrowers.' }
  },
  {
    id: 'loan-5', topic: 'loans-emi', difficulty: 'advanced', correct: 0,
    en: { q: 'If you choose a longer loan tenure for the same loan amount and rate, what usually happens?', options: ['Monthly EMI is lower, but total interest paid over time is higher', 'Total interest becomes zero', 'Monthly EMI triples'], explanation: 'Longer tenures reduce monthly burden but increase the total interest paid.' }
  },

  // 9. Government Financial Schemes
  {
    id: 'gov-1', topic: 'govt-schemes', difficulty: 'beginner', correct: 0,
    en: { q: 'Which scheme helps citizens open a basic zero-balance bank savings account?', options: ['Pradhan Mantri Jan Dhan Yojana (PMJDY)', 'Random lottery clubs', 'Private crypto groups'], explanation: 'PMJDY promotes universal banking access with basic zero-balance accounts.' },
    hi: { q: 'कौन-सी योजना ज़ीरो-बैलेंस बेसिक बैंक बचत खाता खोलने में मदद करती है?', options: ['प्रधानमंत्री जन धन योजना (PMJDY)', 'अनजान लॉटरी क्लब', 'निजी क्रिप्टो ग्रुप'], explanation: 'PMJDY हर नागरिक को बैंकिंग से जोड़ने के लिए बेसिक बचत खाता सुविधा देता है।' }
  },
  {
    id: 'gov-2', topic: 'govt-schemes', difficulty: 'beginner', correct: 1,
    en: { q: 'Atal Pension Yojana (APY) is designed mainly to help people build:', options: ['Free mobile data', 'A regular pension for old age', 'Lottery prizes'], explanation: 'APY encourages unorganised-sector and everyday workers to contribute toward a steady retirement pension.' }
  },
  {
    id: 'gov-3', topic: 'govt-schemes', difficulty: 'intermediate', correct: 2,
    en: { q: 'What is the difference between PMSBY and PMJJBY?', options: ['Both are credit cards', 'Neither is an insurance scheme', 'PMSBY offers accidental insurance cover; PMJJBY offers life insurance cover'], explanation: 'Always check current annual premiums and eligibility directly at your bank branch.' }
  },
  {
    id: 'gov-4', topic: 'govt-schemes', difficulty: 'intermediate', correct: 0,
    en: { q: 'Sukanya Samriddhi Yojana (SSY) is a government savings scheme created for:', options: ['A girl child’s future education and savings', 'Buying luxury cars', 'Short-term stock trading'], explanation: 'Parents/guardians can open an SSY account at authorised banks or post offices for eligible daughters.' }
  },
  {
    id: 'gov-5', topic: 'govt-schemes', difficulty: 'advanced', correct: 1,
    en: { q: 'If someone asks for a "processing fee" on WhatsApp to register you for a free government scheme, what should you do?', options: ['Transfer the fee via UPI immediately', 'Do NOT pay — verify and apply only via your bank branch, post office, CSC, or official .gov.in website', 'Share your Aadhaar photo and OTP'], explanation: 'Scammers often impersonate government schemes to steal fees or identity documents.' }
  }
];

export const LESSON_TO_TOPIC_MAP: Record<string, QuizTopicId> = {
  'savings-account': 'banking',
  'account-opening': 'banking',
  'kyc-basics': 'banking',
  'atm-debit': 'banking',
  'upi-simulator': 'upi-payments',
  'family-budget': 'savings-budgeting',
  'emergency-fund': 'savings-budgeting',
  'loan-terms': 'loans-emi',
  'learn-to-earn': 'govt-schemes'
};

export function pickLocalizedQuizText(q: TopicQuizQuestion, langCode: string): LocalizedQuizText {
  const c = langCode.toLowerCase();
  if ((c === 'hi' || c === 'doi' || c === 'brx' || c === 'mai' || c === 'ne' || c === 'mr' || c === 'sa' || c === 'kok') && q.hi) {
    return q.hi;
  }
  if ((c === 'ur' || c === 'ks' || c === 'sd') && q.ur) {
    return q.ur;
  }
  return q.en;
}

export function getQuizTopicLabel(topic: QuizTopicMeta, langCode: string): string {
  const c = langCode.toLowerCase();
  if (c === 'hi' || c === 'doi' || c === 'brx' || c === 'mai' || c === 'ne' || c === 'mr' || c === 'sa' || c === 'kok') {
    return topic.label.hi;
  }
  if (c === 'ur' || c === 'ks' || c === 'sd') {
    return topic.label.ur;
  }
  return topic.label.en;
}
