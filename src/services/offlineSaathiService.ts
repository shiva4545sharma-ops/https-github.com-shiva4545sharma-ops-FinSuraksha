/**
 * Built-in FinSuraksha Offline Learning Guide.
 * Provides instant, safe, step-by-step financial literacy answers when the live
 * Gemini API is unconfigured, offline, or unreachable — supporting Text Chat & Voice
 * independently across regional languages (including Dogri, Urdu, Bodo, Hindi, English).
 */

export interface OfflineGuideReply {
  reply: string;
  spokenSummary: string;
  steps: string[];
  safetyNote: string;
  suggestedFollowUps: string[];
  languageCode: string;
}

type TopicKey =
  | 'upi'
  | 'otp-scam'
  | 'phishing'
  | 'savings'
  | 'budget'
  | 'bank-account'
  | 'kyc'
  | 'atm'
  | 'loan'
  | 'govt-scheme'
  | 'emergency'
  | 'general';

const TOPIC_MATCHERS: { topic: TopicKey; keywords: string[] }[] = [
  {
    topic: 'emergency',
    keywords: [
      '1930', 'lost money', 'money deducted', 'stolen', 'hacked', 'fraud happened',
      'पैसे कट', 'ठगी हो गई', 'शिकायत', 'पैसा चोरी', 'دھوکہ ہوا', 'پیسے کٹ', 'شکایت', 'रां थांखो'
    ]
  },
  {
    topic: 'otp-scam',
    keywords: [
      'otp', 'pin', 'fake call', 'caller', 'cvv', 'password', 'anydesk', 'teamviewer',
      'ओटीपी', 'पिन', 'फर्जी कॉल', 'धोखा', 'ठगी', 'او ٹی پی', 'جعلی کال', 'فراڈ', 'ओ.टी.पी'
    ]
  },
  {
    topic: 'phishing',
    keywords: [
      'phishing', 'link', 'sms', 'whatsapp', 'lottery', 'prize', 'reward', 'fake website',
      'लिंक', 'मैसेज', 'लॉटरी', 'इनाम', 'لنک', 'انعام', 'لاٹری', 'मैसेज लिंक'
    ]
  },
  {
    topic: 'upi',
    keywords: [
      'upi', 'qr', 'gpay', 'phonepe', 'paytm', 'bhim', 'digital payment', 'collect request',
      'यूपीआई', 'क्यूआर', 'डिजिटल भुगतान', 'یو پی آئی', 'کیو آر', 'ڈیجیٹل ادائیگی', 'यू.पी.आई'
    ]
  },
  {
    topic: 'kyc',
    keywords: [
      'kyc', 're-kyc', 'aadhaar', 'pan card', 'document',
      'केवाईसी', 'आधार', 'पैन', 'کے وائی سی', 'آدھار', 'دستاویز'
    ]
  },
  {
    topic: 'atm',
    keywords: [
      'atm', 'debit card', 'card', 'skimming', 'withdraw', 'cash',
      'एटीएम', 'कार्ड', 'पैसे निकाल', 'اے ٹی ایم', 'ڈیبٹ کارڈ', 'کیش'
    ]
  },
  {
    topic: 'bank-account',
    keywords: [
      'bank', 'account', 'savings account', 'open account', 'passbook', 'ifsc', 'jan dhan', 'pmjdy',
      'बैंक', 'खाता', 'पासबुक', 'जन धन', 'بینک', 'اکاؤنٹ', 'پاس بک', 'बेंक'
    ]
  },
  {
    topic: 'budget',
    keywords: [
      'budget', 'expense', 'spending', 'income', '50-30-20', 'plan',
      'बजट', 'खर्च', 'आमदनी', 'بجٹ', 'خرچ', 'آمدنی', 'बाजेट'
    ]
  },
  {
    topic: 'savings',
    keywords: [
      'save', 'saving', 'savings', 'emergency fund', 'piggy', 'bachat', 'deposit', 'fd', 'rd',
      'बचत', 'जमा', 'आपातकालीन', 'بچت', 'جمع', 'ہنگامی فنڈ', 'रां दोहोन'
    ]
  },
  {
    topic: 'loan',
    keywords: [
      'loan', 'emi', 'interest', 'repay', 'repayment', 'borrow', 'debt', 'credit', 'karz',
      'लोन', 'कर्ज', 'ब्याज', 'ईएमआई', 'किस्त', 'قرض', 'سود', 'قسط', 'लोइन'
    ]
  },
  {
    topic: 'govt-scheme',
    keywords: [
      'scheme', 'government', 'yojana', 'apy', 'atal pension', 'pmjjby', 'pmsby', 'sukanya', 'insurance', 'pension',
      'योजना', 'सरकारी', 'पेंशन', 'बीमा', 'सुकन्या', 'اسکیم', 'سرکاری', 'پنشن', 'انشورنس'
    ]
  }
];

type LangPack = Record<TopicKey, Omit<OfflineGuideReply, 'languageCode'>>;

const EN_PACK: LangPack = {
  upi: {
    reply: 'UPI (Unified Payments Interface) lets you send or receive money directly between bank accounts using your phone. Always check the receiver name and amount before entering your UPI PIN.',
    spokenSummary: 'UPI lets you pay safely from your phone. Remember: you only enter your UPI PIN to send money, never to receive money.',
    steps: [
      'Open only an official UPI app such as BHIM or your bank app.',
      'Scan the QR code or check the UPI ID carefully.',
      'Verify the receiver’s real name and the exact rupee amount.',
      'Enter your secret UPI PIN privately to send money — never to receive it.'
    ],
    safetyNote: 'Never approve an unexpected collect request or share your UPI PIN with anyone.',
    suggestedFollowUps: ['What if I lose money to UPI fraud?', 'How do I spot a fake QR code?', 'What is KYC?']
  },
  'otp-scam': {
    reply: 'An OTP (One-Time Password) is a secret key that unlocks your bank account or payment. No bank officer, police officer, or RBI staff will ever ask for your OTP, ATM PIN, or UPI PIN over a call.',
    spokenSummary: 'Never share your OTP, ATM PIN, or UPI PIN with anyone on the phone. Real banks never ask for them.',
    steps: [
      'Hang up immediately if a caller asks for an OTP or creates urgency.',
      'Never install screen-sharing apps like AnyDesk or TeamViewer for strangers.',
      'Do not read out numbers received by SMS.',
      'Verify any bank issue by visiting your branch or calling the number on the back of your card.'
    ],
    safetyNote: 'If you accidentally shared an OTP, call your bank and dial 1930 immediately.',
    suggestedFollowUps: ['What should I do if money is stolen?', 'How to identify phishing links?', 'How to use an ATM safely?']
  },
  phishing: {
    reply: 'Phishing is a trick where scammers send fake SMS, WhatsApp messages, or emails claiming your account will be blocked or you won a lottery, with a harmful link.',
    spokenSummary: 'Do not click unknown links claiming your KYC expired or you won a prize. Visit your bank branch or official website directly.',
    steps: [
      'Pause and look for urgent threats like "account blocked today" or free prizes.',
      'Do not click links from unknown numbers or forward them to family.',
      'Type your bank’s official web address yourself or use the official app.',
      'Report suspicious messages on Sanchar Saathi (sancharsaathi.gov.in) or call 1930.'
    ],
    safetyNote: 'Banks never ask for KYC updates via random SMS or WhatsApp links.',
    suggestedFollowUps: ['What is an OTP scam?', 'How to update KYC safely?', 'What is UPI safety?']
  },
  savings: {
    reply: 'Saving means keeping aside a small part of your income before spending everything. Even ₹50 or ₹100 saved regularly grows into a strong safety net for emergencies.',
    spokenSummary: 'Save first before spending. Start small, keep money in a safe bank account, and build an emergency fund for 3 to 6 months of basic needs.',
    steps: [
      'Separate a fixed saving amount on the day you receive income.',
      'Keep savings in a safe bank savings account or Recurring Deposit (RD).',
      'Build an emergency fund for medical, school, or crop/business surprises.',
      'Avoid informal schemes promising unrealistic doubled returns.'
    ],
    safetyNote: 'Verify any savings or investment plan through RBI, SEBI, or your official bank.',
    suggestedFollowUps: ['How do I make a monthly budget?', 'What are government savings schemes?', 'How does a bank account work?']
  },
  budget: {
    reply: 'A monthly budget is a simple written plan showing how much money comes in and where it goes. It helps families cover essentials, save regularly, and avoid unnecessary debt.',
    spokenSummary: 'A budget lists your income, essential expenses, and savings. Subtract needs first, save a fixed part, and limit wants.',
    steps: [
      'Write down all monthly income (salary, farm, shop, pension).',
      'List essential needs: food, rent, electricity, school fees, medicines.',
      'Set aside a realistic savings target first.',
      'Track small daily spending in a notebook or simple app and review every month.'
    ],
    safetyNote: 'Try the interactive Budget Calculator in the Financial Literacy section.',
    suggestedFollowUps: ['How do I start saving?', 'How do loans and EMI work?', 'What is an emergency fund?']
  },
  'bank-account': {
    reply: 'A bank savings account keeps your cash safe from theft or loss, pays small interest, and lets you send/receive money, subsidies, and pensions directly.',
    spokenSummary: 'A bank account keeps your money safe and records every deposit and withdrawal in your passbook.',
    steps: [
      'Visit a nearby bank branch or authorised Business Correspondent (BC) / Bank Mitra.',
      'Ask for a Basic Savings Bank Deposit Account (BSBDA) or Jan Dhan account.',
      'Submit identity and address proof (such as Aadhaar, Voter ID, or officially valid document).',
      'Collect your passbook and check entries regularly.'
    ],
    safetyNote: 'Exact document requirements depend on the bank, account type, and RBI rules.',
    suggestedFollowUps: ['What documents are needed for KYC?', 'How to use an ATM safely?', 'What is Jan Dhan Yojana?']
  },
  kyc: {
    reply: 'KYC (Know Your Customer) is how banks verify your identity to keep accounts safe. Re-KYC is done only through official bank branches, official apps, or authorised Video KYC.',
    spokenSummary: 'Complete KYC only at your bank branch or inside the official bank app — never through SMS links or strangers calling you.',
    steps: [
      'Confirm directly at your bank branch whether KYC update is actually due.',
      'Carry copies of valid ID & address proof (e.g., Aadhaar, Voter ID, Passport, or PAN).',
      'Submit documents in person or via your bank’s official portal.',
      'Never send Aadhaar/PAN photos or OTPs to unknown callers on WhatsApp.'
    ],
    safetyNote: 'Banks never threaten to freeze your account through an SMS link asking for an OTP.',
    suggestedFollowUps: ['How to spot fake KYC messages?', 'How do I open a bank account?', 'What is an OTP scam?']
  },
  atm: {
    reply: 'An ATM lets you withdraw cash and check your balance anytime. Keeping your card and PIN private keeps your bank account safe.',
    spokenSummary: 'Cover the ATM keypad when typing your PIN, never take help from strangers, and collect your card and cash before leaving.',
    steps: [
      'Use an ATM in a well-lit, busy location and inspect the card slot for loose attachments.',
      'Cover the keypad with your hand while entering your 4-digit PIN.',
      'Never accept help from strangers inside the ATM booth.',
      'If your card gets stuck or cash does not dispense, cancel and call your bank’s official number.'
    ],
    safetyNote: 'Never write your ATM PIN on the card or inside your phone contacts.',
    suggestedFollowUps: ['What is UPI safety?', 'What if money is deducted by mistake?', 'What is KYC?']
  },
  loan: {
    reply: 'A loan is borrowed money that you repay over time with interest, usually in fixed monthly payments called EMIs (Equated Monthly Instalments).',
    spokenSummary: 'Before taking any loan, always check the interest rate, total repayment amount, fees, and monthly EMI. Borrow only from RBI-regulated banks or institutions.',
    steps: [
      'Check if the lender is an RBI-regulated bank, NBFC, or cooperative society.',
      'Compare the annual interest rate and processing fees before signing.',
      'Make sure your monthly EMI fits comfortably inside your family budget.',
      'Pay on time to avoid penalties and keep a good credit record.'
    ],
    safetyNote: 'Beware of instant loan apps that ask for phone contacts, photos, or upfront fees.',
    suggestedFollowUps: ['How do I make a budget?', 'Try the EMI calculator', 'What are government schemes?']
  },
  'govt-scheme': {
    reply: 'India offers official low-cost banking, insurance, and pension schemes through banks and post offices: PMJDY (zero-balance account), PMSBY (accident cover), PMJJBY (life cover), APY (pension), and Sukanya Samriddhi Yojana (for daughters).',
    spokenSummary: 'Ask your bank branch or post office about official government schemes like Jan Dhan Yojana, Suraksha Bima, Jeevan Jyoti Bima, and Atal Pension Yojana.',
    steps: [
      'Visit your nearest bank branch, post office, or Common Service Centre (CSC).',
      'Ask for current eligibility rules, premiums, and official forms.',
      'Nominate a family member on every account and insurance policy.',
      'Verify details on official government portals (mygov.in, dfs.gov.in).'
    ],
    safetyNote: 'Never pay middlemen fees to apply for free government banking schemes.',
    suggestedFollowUps: ['How do I open a bank account?', 'How do I start saving?', 'How to avoid fake scheme scams?']
  },
  emergency: {
    reply: 'If money was stolen or deducted through online fraud, act immediately inside the first "golden hour" to maximize the chance of freezing the transaction.',
    spokenSummary: 'Act right now: call the National Cyber Fraud Helpline 1930, tell your bank to block your card or UPI, and file a complaint at cybercrime.gov.in.',
    steps: [
      'Call the National Cyber Fraud Helpline: 1930 immediately.',
      'Contact your bank right away to freeze your account, card, or UPI.',
      'Report online at https://cybercrime.gov.in/ and save the complaint number.',
      'Keep screenshots of SMS, UPI reference IDs, and caller numbers as proof.'
    ],
    safetyNote: 'Never trust strangers or paid agents promising to recover lost fraud money.',
    suggestedFollowUps: ['How to stay safe from OTP scams?', 'How to spot phishing links?', 'What is UPI safety?']
  },
  general: {
    reply: 'I am FinSuraksha Saathi (Offline Guide). Ask me in simple words about savings, budgeting, opening a bank account, KYC, ATM safety, UPI payments, loans & EMI, government schemes, or spotting online scams.',
    spokenSummary: 'Ask me about savings, budgeting, bank accounts, UPI safety, loans, government schemes, or cyber fraud protection.',
    steps: [
      'Tap any quick question button below to get instant step-by-step guidance.',
      'Switch between Voice Mode (Speak) and Text Chat Mode anytime.',
      'Visit Watch & Learn for official RBI, NPCI, SEBI, and NCFE videos.',
      'Practice with quizzes on every learning topic to earn XP and build your streak.'
    ],
    safetyNote: 'Never enter your OTP, PIN, card number, or Aadhaar number in this chat.',
    suggestedFollowUps: ['How to use UPI safely?', 'How do I start saving?', 'What to do if scammed?']
  }
};

const HI_PACK: LangPack = {
  upi: {
    reply: 'UPI (यूनिफाइड पेमेंट्स इंटरफेस) से आप मोबाइल से सीधे बैंक खाते में पैसे भेज या प्राप्त कर सकते हैं। पैसे भेजने से पहले हमेशा प्राप्तकर्ता का नाम और राशि ध्यान से जाँचें।',
    spokenSummary: 'UPI से पैसे भेजना आसान है। याद रखें, पैसे प्राप्त करने के लिए कभी भी UPI PIN नहीं डाला जाता।',
    steps: [
      'केवल आधिकारिक UPI ऐप (जैसे BHIM या आपके बैंक का ऐप) का उपयोग करें।',
      'QR कोड स्कैन करें या UPI ID सही से जाँचें।',
      'पैसे भेजने से पहले सामने वाले का असली नाम और रकम देखें।',
      'अपना गुप्त UPI PIN किसी को दिखाए बिना डालें।'
    ],
    safetyNote: 'पैसे मँगाने (Collect Request) का अनजान अनुरोध कभी स्वीकार न करें।',
    suggestedFollowUps: ['अगर ठगी हो जाए तो क्या करें?', 'OTP स्कैम से कैसे बचें?', 'KYC कैसे अपडेट करें?']
  },
  'otp-scam': {
    reply: 'OTP एक गुप्त पासवर्ड है जो आपके खाते की सुरक्षा करता है। कोई भी बैंक अधिकारी, पुलिस या RBI कभी भी फोन पर OTP, ATM PIN या UPI PIN नहीं माँगता।',
    spokenSummary: 'अपना OTP या PIN किसी को भी फोन पर न बताएँ। असली बैंक कभी OTP नहीं माँगते।',
    steps: [
      'जल्दबाज़ी दिखाने वाले या OTP माँगने वाले कॉल तुरंत काट दें।',
      'AnyDesk या TeamViewer जैसे स्क्रीन-शेयरिंग ऐप कभी इंस्टॉल न करें।',
      'SMS में आए नंबर किसी से साझा न करें।',
      'किसी भी समस्या की जाँच सीधे बैंक शाखा में जाकर करें।'
    ],
    safetyNote: 'अगर गलती से OTP बता दिया है तो तुरंत 1930 पर कॉल करें और बैंक को सूचित करें।',
    suggestedFollowUps: ['पैसे कट जाएँ तो क्या करें?', 'फर्जी लिंक कैसे पहचानें?', 'ATM सुरक्षित कैसे चलाएँ?']
  },
  phishing: {
    reply: 'फिशिंग एक ऑनलाइन धोखा है जिसमें ठग फर्जी SMS, WhatsApp या ईमेल भेजकर खाता बंद होने का डर दिखाते हैं या इनाम का लालच देकर खतरनाक लिंक पर क्लिक करवाते हैं।',
    spokenSummary: 'अनजान SMS या WhatsApp लिंक पर कभी क्लिक न करें। बैंक कभी लिंक भेजकर KYC नहीं कराते।',
    steps: [
      'डर दिखाने वाले या इनाम वाले संदेशों को देखकर तुरंत रुकें।',
      'अनजान नंबर से आए लिंक पर क्लिक न करें और न ही आगे भेजें।',
      'बैंक की वेबसाइट खुद टाइप करें या आधिकारिक ऐप खोलें।',
      'संदिग्ध संदेशों की सूचना sancharsaathi.gov.in या 1930 पर दें।'
    ],
    safetyNote: 'बैंक कभी लिंक भेजकर OTP या PIN नहीं माँगते।',
    suggestedFollowUps: ['OTP स्कैम क्या है?', 'सुरक्षित KYC कैसे करें?', 'UPI सुरक्षा नियम क्या हैं?']
  },
  savings: {
    reply: 'बचत का मतलब है पूरी कमाई खर्च करने से पहले थोड़ा हिस्सा भविष्य के लिए अलग रखना। हर महीने थोड़ी-थोड़ी बचत मुसीबत के समय परिवार का बड़ा सहारा बनती है।',
    spokenSummary: 'खर्च से पहले बचत करें। हर महीने तय रकम सुरक्षित बैंक खाते में जमा करें और आपातकालीन फंड बनाएँ।',
    steps: [
      'कमाई आते ही एक तय रकम बचत के लिए अलग रख लें।',
      'बचत को बैंक बचत खाते या आरडी (RD) में सुरक्षित रखें।',
      'बीमारी, पढ़ाई या खेती-कारोबार की अचानक ज़रूरत के लिए आपातकालीन फंड बनाएँ।',
      'पैसे दोगुना करने वाली अनजान स्कीमों से दूर रहें।'
    ],
    safetyNote: 'किसी भी निवेश योजना की जाँच RBI, SEBI या बैंक शाखा से ज़रूर करें।',
    suggestedFollowUps: ['मासिक बजट कैसे बनाएँ?', 'सरकारी बचत योजनाएँ कौन सी हैं?', 'बैंक खाता कैसे खोलें?']
  },
  budget: {
    reply: 'मासिक बजट आय और खर्च की एक सरल लिखित योजना है। इससे परिवार की ज़रूरतें पूरी होती हैं, बचत बढ़ती है और फालतू कर्ज से बचाव होता है।',
    spokenSummary: 'बजट में अपनी कुल कमाई, ज़रूरी खर्च और बचत लिखकर रखें ताकि हर महीने पैसे सुरक्षित रहें।',
    steps: [
      'अपनी कुल मासिक कमाई लिखें (वेतन, खेती, दुकान, पेंशन)।',
      'ज़रूरी खर्च जोड़ें: राशन, बिजली, किराया, पढ़ाई और दवाई।',
      'सबसे पहले बचत का लक्ष्य अलग रखें।',
      'हर महीने खर्च की समीक्षा करें।'
    ],
    safetyNote: 'वित्तीय साक्षरता पेज पर मौजूद बजट कैलकुलेटर का इस्तेमाल करें।',
    suggestedFollowUps: ['बचत कैसे शुरू करें?', 'लोन और EMI कैसे काम करते हैं?', 'सरकारी योजनाएँ बताएँ']
  },
  'bank-account': {
    reply: 'बैंक बचत खाता आपके पैसों को सुरक्षित रखता है, थोड़ा ब्याज देता है और सरकारी सब्सिडी व पेंशन सीधे खाते में पाने की सुविधा देता है।',
    spokenSummary: 'बैंक खाता पैसे सुरक्षित रखने और हर लेन-देन का रिकॉर्ड पासबुक में देखने का सबसे अच्छा माध्यम है।',
    steps: [
      'नज़दीकी बैंक शाखा या बैंक मित्र (BC) से संपर्क करें।',
      'जन धन (PMJDY) या बेसिक बचत खाते की जानकारी लें।',
      'आधार, वोटर ID या मान्य पहचान व पते के दस्तावेज़ दें।',
      'पासबुक लेकर नियमित रूप से प्रविष्टियाँ जाँचें।'
    ],
    safetyNote: 'सटीक दस्तावेज़ नियम बैंक और RBI के दिशा-निर्देशों के अनुसार बदल सकते हैं।',
    suggestedFollowUps: ['KYC के लिए क्या चाहिए?', 'ATM कैसे सुरक्षित चलाएँ?', 'सरकारी योजनाएँ कौन सी हैं?']
  },
  kyc: {
    reply: 'KYC (अपने ग्राहक को जानें) बैंक द्वारा आपकी पहचान सत्यापित करने की प्रक्रिया है। इसे हमेशा बैंक शाखा या आधिकारिक ऐप के माध्यम से ही पूरा करें।',
    spokenSummary: 'KYC केवल बैंक शाखा या आधिकारिक ऐप में ही करवाएँ। फोन कॉल या WhatsApp पर दस्तावेज़ कभी न भेजें।',
    steps: [
      'सीधे बैंक शाखा जाकर जाँचें कि Re-KYC वाकई ज़रूरी है या नहीं।',
      'मान्य पहचान और पते का प्रमाण (जैसे आधार, वोटर ID, पैन) साथ रखें।',
      'बैंक अधिकारी या आधिकारिक पोर्टल पर ही फॉर्म जमा करें।',
      'अनजान कॉल करने वालों को कभी आधार फोटो या OTP न दें।'
    ],
    safetyNote: 'बैंक कभी भी SMS लिंक भेजकर खाता बंद करने की धमकी नहीं देते।',
    suggestedFollowUps: ['फर्जी KYC लिंक कैसे पहचानें?', 'OTP स्कैम से कैसे बचें?', 'UPI कैसे सुरक्षित रखें?']
  },
  atm: {
    reply: 'ATM से आप कभी भी नकद निकाल सकते हैं और बैलेंस देख सकते हैं। अपना कार्ड और 4 अंकों का PIN हमेशा गुप्त रखें।',
    spokenSummary: 'ATM पर PIN डालते समय कीपैड हाथ से ढकें और किसी अनजान व्यक्ति की मदद न लें।',
    steps: [
      'साफ-सुथरे और रोशनी वाले ATM का ही उपयोग करें।',
      'PIN डालते समय दूसरे हाथ से कीपैड ढकें।',
      'किसी अजनबी से कार्ड स्वाइप या मदद न करवाएँ।',
      'कार्ड फँस जाए या नकद न निकले तो तुरंत बैंक के आधिकारिक नंबर पर कॉल करें।'
    ],
    safetyNote: 'अपना PIN कभी कार्ड पर या फोन में न लिखें।',
    suggestedFollowUps: ['UPI सुरक्षा नियम क्या हैं?', 'पैसे कट जाएँ तो क्या करें?', 'बैंक खाता कैसे खोलें?']
  },
  loan: {
    reply: 'लोन (कर्ज) वह उधार पैसा है जिसे ब्याज सहित हर महीने निश्चित किस्त (EMI) में चुकाना होता है। केवल RBI से पंजीकृत बैंक या संस्था से ही लोन लें।',
    spokenSummary: 'लोन लेने से पहले ब्याज दर, फीस और मासिक EMI की कुल राशि ज़रूर जाँचें।',
    steps: [
      'जाँचें कि संस्था RBI द्वारा पंजीकृत बैंक या NBFC है या नहीं।',
      'वार्षिक ब्याज दर और अन्य शुल्क की तुलना करें।',
      'EMI आपके मासिक बजट में आसानी से फिट होनी चाहिए।',
      'समय पर किस्त भरकर पेनल्टी से बचें।'
    ],
    safetyNote: 'तुरंत लोन देने का दावा करने वाले अनजान ऐप से सावधान रहें।',
    suggestedFollowUps: ['बजट कैसे बनाएँ?', 'सरकारी योजनाएँ बताएँ', 'बचत कैसे बढ़ाएँ?']
  },
  'govt-scheme': {
    reply: 'सरकार की प्रमुख वित्तीय सुरक्षा योजनाएँ हैं: जन धन खाता (PMJDY), प्रधानमंत्री सुरक्षा बीमा (PMSBY), जीवन ज्योति बीमा (PMJJBY), अटल पेंशन योजना (APY) और सुकन्या समृद्धि योजना।',
    spokenSummary: 'जन धन, सुरक्षा बीमा, जीवन ज्योति बीमा और अटल पेंशन योजना की जानकारी अपनी बैंक शाखा या डाकघर से लें।',
    steps: [
      'अपनी बैंक शाखा, डाकघर या CSC केंद्र पर जाएँ।',
      'योजना की योग्यता, प्रीमियम और आधिकारिक फॉर्म की जानकारी लें।',
      'हर खाते और बीमा में परिवार के सदस्य को नॉमिनी बनाएँ।',
      'अधिक जानकारी आधिकारिक वेबसाइटों (mygov.in) पर देखें।'
    ],
    safetyNote: 'सरकारी बैंकिंग योजनाओं के नाम पर किसी बिचौलिए को पैसे न दें।',
    suggestedFollowUps: ['बैंक खाता कैसे खोलें?', 'बचत कैसे करें?', 'फर्जी योजना की पहचान कैसे करें?']
  },
  emergency: {
    reply: 'यदि ऑनलाइन ठगी से पैसे कट गए हैं तो पहले एक घंटे ("गोल्डन आवर") के भीतर तुरंत कदम उठाने से पैसे बचने की संभावना सबसे अधिक होती है।',
    spokenSummary: 'तुरंत राष्ट्रीय साइबर हेल्पलाइन 1930 पर कॉल करें, बैंक को सूचित करें और cybercrime.gov.in पर शिकायत दर्ज करें।',
    steps: [
      'तुरंत हेल्पलाइन नंबर 1930 डायल करें।',
      'अपने बैंक से संपर्क कर कार्ड, UPI या खाता फ्रीज़ कराएँ।',
      'https://cybercrime.gov.in/ पर शिकायत दर्ज करें और नंबर सहेज लें।',
      'SMS, UPI रेफरेंस नंबर और कॉल स्क्रीनशॉट संभालकर रखें।'
    ],
    safetyNote: 'पैसे वापस दिलाने का झांसा देने वाले किसी अनजान एजेंट को फीस न दें।',
    suggestedFollowUps: ['OTP स्कैम से कैसे बचें?', 'फर्जी लिंक कैसे पहचानें?', 'UPI सुरक्षित कैसे करें?']
  },
  general: {
    reply: 'मैं FinSuraksha साथी (ऑफलाइन गाइड) हूँ। आप मुझसे बचत, बजट, बैंक खाता, KYC, ATM सुरक्षा, UPI भुगतान, लोन/EMI, सरकारी योजनाओं या साइबर ठगी के बारे में सरल शब्दों में पूछ सकते हैं।',
    spokenSummary: 'आप बचत, बजट, बैंकिंग, UPI, लोन, सरकारी योजना या साइबर सुरक्षा के बारे में कोई भी सवाल पूछ सकते हैं।',
    steps: [
      'नीचे दिए गए त्वरित सवालों में से किसी पर टैप करें।',
      'आवाज़ (Saathi Speak) या टाइपिंग (Text Chat) — दोनों का स्वतंत्र उपयोग करें।',
      'RBI, NPCI, SEBI और NCFE के वीडियो "देखें और सीखें" में देखें।',
      'हर पाठ के बाद छोटा क्विज़ खेलकर अभ्यास करें।'
    ],
    safetyNote: 'चैट में कभी भी OTP, PIN, कार्ड नंबर या आधार नंबर न लिखें।',
    suggestedFollowUps: ['UPI सुरक्षित कैसे चलाएँ?', 'बचत कैसे शुरू करें?', 'ठगी हो जाए तो क्या करें?']
  }
};

const UR_PACK: LangPack = {
  upi: {
    reply: 'یو پی آئی (UPI) کے ذریعے آپ اپنے موبائل سے براہِ راست بینک اکاؤنٹ میں رقم بھیج یا وصول کر سکتے ہیں۔ ادائیگی سے پہلے ہمیشہ وصول کنندہ کا نام اور رقم چیک کریں۔',
    spokenSummary: 'یاد رکھیں، پیسے وصول کرنے کے لیے کبھی بھی UPI پن درج نہیں کیا جاتا۔',
    steps: [
      'صرف مستند UPI ایپ (جیسے BHIM یا اپنے بینک کی ایپ) استعمال کریں۔',
      'QR کوڈ اسکین کریں یا UPI آئی ڈی غور سے چیک کریں۔',
      'وصول کنندہ کا اصل نام اور رقم کی تصدیق کریں۔',
      'اپنا خفیہ UPI پن کسی کو دکھائے بغیر درج کریں۔'
    ],
    safetyNote: 'پیسے مانگنے والی نامعلوم کلیکٹ ریکویسٹ کو کبھی منظور نہ کریں۔',
    suggestedFollowUps: ['فراڈ ہو جائے تو کیا کریں؟', 'OTP اسکام سے کیسے بچیں؟', 'KYC کیسے اپڈیٹ کریں؟']
  },
  'otp-scam': {
    reply: 'OTP ایک خفیہ پاسورڈ ہے۔ کوئی بھی بینک، پولیس یا RBI افسر فون پر آپ سے OTP، ATM پن یا UPI پن نہیں مانگتا۔',
    spokenSummary: 'اپنا OTP یا پن کبھی کسی کے ساتھ شیئر نہ کریں۔ اصلی بینک کبھی OTP نہیں مانگتے۔',
    steps: [
      'OTP مانگنے والی کال فوراً کاٹ دیں۔',
      'AnyDesk یا TeamViewer جیسی اسکرین شیئرنگ ایپس انسٹال نہ کریں۔',
      'SMS میں آنے والا نمبر کسی کو نہ بتائیں۔',
      'تصدیق کے لیے سیدھے بینک برانچ سے رابطہ کریں۔'
    ],
    safetyNote: 'اگر غلطی سے OTP بتا دیا ہے تو فوراً 1930 پر کال کریں۔',
    suggestedFollowUps: ['پیسے کٹ جائیں تو کیا کریں؟', 'جعلی لنک کیسے پہچانیں؟', 'بچت کیسے شروع کریں؟']
  },
  phishing: {
    reply: 'فشنگ ایک آن لائن دھوکہ ہے جس میں دھوکہ باز جعلی SMS یا واٹس ایپ لنک بھیج کر اکاؤنٹ بند ہونے کا ڈر دکھاتے ہیں یا انعام کا لالچ دیتے ہیں۔',
    spokenSummary: 'نامعلوم لنک پر کبھی کلک نہ کریں۔ بینک کبھی SMS لنک سے KYC نہیں کرتے۔',
    steps: [
      'جلد بازی یا انعام والے پیغامات پر رکیں اور سوچیں۔',
      'نامعلوم نمبر کے لنک نہ کھولیں اور نہ آگے بھیجیں۔',
      'بینک کی آفیشل ویب سائٹ خود ٹائپ کریں۔',
      'مشکوک پیغام کی شکایت 1930 یا sancharsaathi.gov.in پر کریں۔'
    ],
    safetyNote: 'اپنا OTP اور پن ہمیشہ خفیہ رکھیں۔',
    suggestedFollowUps: ['OTP اسکام کیا ہے؟', 'KYC محفوظ طریقے سے کیسے کریں؟', 'UPI حفاظتی اصول']
  },
  savings: {
    reply: 'بچت کا مطلب ہے پوری آمدنی خرچ کرنے سے پہلے ایک حصہ مستقبل اور ہنگامی ضرورت کے لیے محفوظ رکھنا۔',
    spokenSummary: 'خرچ سے پہلے بچت کریں اور 3 سے 6 ماہ کے لیے ہنگامی فنڈ بنائیں۔',
    steps: [
      'آمدنی ملتے ہی ایک مقررہ رقم الگ رکھ لیں۔',
      'بچت کو محفوظ بینک اکاؤنٹ یا RD میں رکھیں۔',
      'بیماری یا تعلیم جیسی اچانک ضرورت کے لیے فنڈ بنائیں۔',
      'رقم دگنی کرنے والی غیر مصدقہ اسکیموں سے بچیں۔'
    ],
    safetyNote: 'سرمایہ کاری سے پہلے RBI یا SEBI سے تصدیق ضرور کریں۔',
    suggestedFollowUps: ['ماہانہ بجٹ کیسے بنائیں؟', 'سرکاری اسکیمیں بتائیں', 'بینک اکاؤنٹ کیسے کھولیں؟']
  },
  budget: {
    reply: 'ماہانہ بجٹ آمدنی اور اخراجات کا سادہ تحریری منصوبہ ہے جس سے گھریلو ضرورتیں پوری ہوتی ہیں اور بچت ممکن ہوتی ہے۔',
    spokenSummary: 'اپنی آمدنی، ضروری اخراجات اور بچت لکھ کر رکھیں تاکہ غیر ضروری قرض سے بچ سکیں۔',
    steps: [
      'تمام ماہانہ آمدنی ایک جگہ لکھیں۔',
      'ضروری اخراجات لکھیں: راشن، بجلی، کرایہ، تعلیم اور دوائیں۔',
      'پہلے بچت کا ہدف الگ رکھیں۔',
      'ہر ماہ اپنے خرچ کا جائزہ لیں۔'
    ],
    safetyNote: 'مالی خواندگی سیکشن میں بجٹ کیلکولیٹر ضرور آزمائیں۔',
    suggestedFollowUps: ['بچت کیسے کریں؟', 'قرض اور EMI کیا ہے؟', 'سرکاری اسکیمیں']
  },
  'bank-account': {
    reply: 'بینک سیونگ اکاؤنٹ آپ کی رقم کو محفوظ رکھتا ہے اور سرکاری سبسڈی و پنشن سیدھے اکاؤنٹ میں پہنچاتا ہے۔',
    spokenSummary: 'بینک اکاؤنٹ رقم کی حفاظت کرتا ہے اور پاس بک میں ہر لین دین کا ریکارڈ رکھتا ہے۔',
    steps: [
      'قریبی بینک برانچ یا بینک مترا سے رابطہ کریں۔',
      'جن دھن (PMJDY) یا بنیادی بچت اکاؤنٹ کے بارے میں پوچھیں۔',
      'شناختی اور پتے کے درست دستاویزات جمع کریں۔',
      'پاس بک حاصل کریں اور اندراجات چیک کرتے رہیں۔'
    ],
    safetyNote: 'دستاویزات کے اصول بینک اور RBI قواعد کے مطابق ہوتے ہیں۔',
    suggestedFollowUps: ['KYC کے لیے کیا چاہیے؟', 'ATM محفوظ کیسے استعمال کریں؟', 'سرکاری اسکیمیں']
  },
  kyc: {
    reply: 'KYC آپ کی شناخت کی تصدیق کا عمل ہے۔ یہ صرف بینک برانچ یا آفیشل بینک ایپ کے ذریعے ہی مکمل کریں۔',
    spokenSummary: 'KYC کبھی بھی فون کال یا SMS لنک کے ذریعے نہ کریں۔',
    steps: [
      'بینک برانچ سے تصدیق کریں کہ Re-KYC ضروری ہے یا نہیں۔',
      'آدھار، ووٹر آئی ڈی یا درست دستاویز ساتھ رکھیں۔',
      'دستاویزات صرف بینک میں یا آفیشل پورٹل پر جمع کریں۔',
      'نامعلوم کالرز کو OTP یا آدھار تصویر ہرگز نہ بھیجیں۔'
    ],
    safetyNote: 'بینک کبھی SMS لنک سے اکاؤنٹ بند کرنے کی دھمکی نہیں دیتے۔',
    suggestedFollowUps: ['جعلی لنک کیسے پہچانیں؟', 'OTP اسکام کیا ہے؟', 'بینک اکاؤنٹ کیسے کھولیں؟']
  },
  atm: {
    reply: 'ATM سے نقد نکالنے اور بیلنس چیک کرنے میں ہمیشہ اپنا کارڈ اور پن خفیہ رکھیں۔',
    spokenSummary: 'ATM میں پن ڈالتے وقت کی پیڈ ہاتھ سے ڈھانپیں اور کسی اجنبی کی مدد نہ لیں۔',
    steps: [
      'روشنی اور محفوظ جگہ والے ATM کا انتخاب کریں۔',
      'پن درج کرتے وقت کی پیڈ ہاتھ سے چھپائیں۔',
      'کسی اجنبی سے مدد نہ لیں۔',
      'کارڈ پھنس جائے تو بینک کے آفیشل نمبر پر فوراً رابطہ کریں۔'
    ],
    safetyNote: 'اپنا پن کبھی کارڈ پر یا فون میں نہ لکھیں۔',
    suggestedFollowUps: ['UPI حفاظتی اصول', 'فراڈ ہو جائے تو کیا کریں؟', 'KYC کیا ہے؟']
  },
  loan: {
    reply: 'قرض وہ ادھار رقم ہے جو سود سمیت ماہانہ قسط (EMI) میں واپس کرنی ہوتی ہے۔ ہمیشہ RBI سے رجسٹرڈ بینک سے ہی قرض لیں۔',
    spokenSummary: 'قرض لینے سے پہلے شرح سود، فیس اور ماہانہ قسط ضرور چیک کریں۔',
    steps: [
      'تصدیق کریں کہ قرض دہندہ RBI سے رجسٹرڈ بینک یا ادارہ ہے۔',
      'شرح سود اور پروسیسنگ فیس کا موازنہ کریں۔',
      'یقینی بنائیں کہ EMI آپ کے بجٹ میں فٹ ہو۔',
      'وقت پر قسط ادا کریں۔'
    ],
    safetyNote: 'فوری قرض دینے والی غیر مصدقہ ایپس سے ہوشیار رہیں۔',
    suggestedFollowUps: ['بجٹ کیسے بنائیں؟', 'بچت کیسے کریں؟', 'سرکاری اسکیمیں']
  },
  'govt-scheme': {
    reply: 'اہم سرکاری مالی اسکیمیں: جن دھن یوجنا (PMJDY)، سرکشا بیما (PMSBY)، جیون جیوتی بیما (PMJJBY)، اٹل پنشن یوجنا (APY) اور سکنیا سمردھی یوجنا۔',
    spokenSummary: 'ان اسکیموں کی تصدیق شدہ معلومات اپنی بینک برانچ یا ڈاک خانہ سے حاصل کریں۔',
    steps: [
      'قریبی بینک برانچ، ڈاک خانہ یا CSC سینٹر جائیں۔',
      'موجودہ اہلیت اور پریمیم کی معلومات لیں۔',
      'ہر اکاؤنٹ اور بیمے میں نومینی ضرور شامل کریں۔',
      'سرکاری ویب سائٹس (mygov.in) پر تصدیق کریں۔'
    ],
    safetyNote: 'سرکاری اسکیموں کے لیے کسی دلال کو پیسے نہ دیں۔',
    suggestedFollowUps: ['بینک اکاؤنٹ کیسے کھولیں؟', 'بچت کیسے کریں؟', 'جعلی اسکیم سے بچاؤ']
  },
  emergency: {
    reply: 'اگر آن لائن فراڈ سے پیسے نکل گئے ہیں تو فوراً پہلے ایک گھنٹے کے اندر کارروائی کریں۔',
    spokenSummary: 'فوراً 1930 ہیلپ لائن پر کال کریں، بینک کو مطلع کریں اور cybercrime.gov.in پر شکایت درج کریں۔',
    steps: [
      'قومی سائبر فراڈ ہیلپ لائن 1930 پر فوراً کال کریں۔',
      'اپنے بینک کو کارڈ یا UPI بلاک کرنے کے لیے کہیں۔',
      'https://cybercrime.gov.in/ پر شکایت درج کریں۔',
      'SMS اور ٹرانزیکشن کے اسکرین شاٹس محفوظ رکھیں۔'
    ],
    safetyNote: 'پیسے واپس دلانے کا دعویٰ کرنے والے کسی نامعلوم ایجنٹ کو فیس نہ دیں۔',
    suggestedFollowUps: ['OTP اسکام سے کیسے بچیں؟', 'جعلی لنک کیسے پہچانیں؟', 'UPI محفوظ کیسے رکھیں؟']
  },
  general: {
    reply: 'میں FinSuraksha ساتھی (آف لائن گائیڈ) ہوں۔ آپ بچت، بجٹ، بینک اکاؤنٹ، KYC، ATM، UPI، قرض/EMI، سرکاری اسکیموں یا آن لائن فراڈ کے بارے میں سوال لکھ یا بول سکتے ہیں۔',
    spokenSummary: 'آپ بچت، بجٹ، بینکنگ، UPI، قرض یا سائبر حفاظت کے بارے میں کوئی بھی سوال پوچھ سکتے ہیں۔',
    steps: [
      'نیچے دیے گئے آسان سوالات میں سے کسی پر کلک کریں۔',
      'آواز اور ٹیکسٹ چیٹ دونوں آزادانہ استعمال کریں۔',
      'ویڈیوز کے لیے "دیکھیں اور سیکھیں" سیکشن کھولیں۔',
      'ہر سبق کے بعد کوئز کھیل کر مشق کریں۔'
    ],
    safetyNote: 'چیٹ میں کبھی بھی OTP، پن، کارڈ یا آدھار نمبر نہ لکھیں۔',
    suggestedFollowUps: ['UPI محفوظ کیسے چلائیں؟', 'بچت کیسے شروع کریں؟', 'فراڈ ہو جائے تو کیا کریں؟']
  }
};

function detectTopic(message: string): TopicKey {
  const lower = message.toLowerCase();
  for (const matcher of TOPIC_MATCHERS) {
    if (matcher.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return matcher.topic;
    }
  }
  return 'general';
}

const SHORT_REGIONAL_HEADERS: Record<string, string> = {
  doi: 'डोगरी गाइड (ब्याज, बचत ते सुरक्षा जानकारी): ',
  brx: 'बड़ो सोलोंथाय गाइड: ',
  ks: 'کٲشُر گائیڈ: ',
  sd: 'سنڌي گائيڊ: ',
  sat: 'ᱥᱟᱱᱛᱟᱲᱤ ᱜᱟᱭᱤᱰ: ',
  mni: 'ꯃꯩꯇꯩꯂꯣꯟ ꯒꯥꯏꯗ: '
};

export function getOfflineSaathiReply(
  message: string,
  languageCode: string
): OfflineGuideReply {
  const topic = detectTopic(message);
  const code = languageCode.toLowerCase();

  let basePack: LangPack = EN_PACK;
  let effectiveCode = code;

  if (code === 'hi' || code === 'doi' || code === 'brx' || code === 'mai' || code === 'kok' || code === 'mr' || code === 'ne' || code === 'sa') {
    basePack = HI_PACK;
  } else if (code === 'ur' || code === 'ks' || code === 'sd') {
    basePack = UR_PACK;
  }

  const chosen = basePack[topic] ?? EN_PACK[topic];
  const prefix = SHORT_REGIONAL_HEADERS[code] ?? '';

  return {
    reply: `${prefix}${chosen.reply}`,
    spokenSummary: chosen.spokenSummary,
    steps: chosen.steps,
    safetyNote: chosen.safetyNote,
    suggestedFollowUps: chosen.suggestedFollowUps,
    languageCode: effectiveCode
  };
}
