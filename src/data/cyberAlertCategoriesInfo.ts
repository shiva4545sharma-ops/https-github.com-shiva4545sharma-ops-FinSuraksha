import {
  ALERT_CATEGORIES,
  type AlertCategoryGuideMap,
  type VideoLanguageCode
} from '../types/cyberAlerts';

const LANGUAGE_GUIDANCE: Record<VideoLanguageCode, { summary: string; safetyTip: string }> = {
  en: {
    summary: 'Learn common warning signs and safe steps for this topic.',
    safetyTip: 'Pause, protect your personal details and verify unexpected requests through official channels.'
  },
  hi: {
    summary: 'इस विषय से जुड़े सामान्य चेतावनी संकेत और सुरक्षित कदम जानें।',
    safetyTip: 'रुकें, अपनी निजी जानकारी सुरक्षित रखें और अनजान अनुरोधों की आधिकारिक माध्यम से जाँच करें।'
  },
  kn: {
    summary: 'ಈ ವಿಷಯದ ಸಾಮಾನ್ಯ ಎಚ್ಚರಿಕೆ ಸೂಚನೆಗಳು ಮತ್ತು ಸುರಕ್ಷಿತ ಕ್ರಮಗಳನ್ನು ತಿಳಿಯಿರಿ.',
    safetyTip: 'ತಡೆಯಿರಿ, ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿಯನ್ನು ರಕ್ಷಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಮಾರ್ಗಗಳ ಮೂಲಕ ವಿನಂತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
  },
  te: {
    summary: 'ఈ అంశానికి సంబంధించిన సాధారణ హెచ్చరిక సంకేతాలు, సురక్షిత చర్యలను తెలుసుకోండి.',
    safetyTip: 'ఆగండి, మీ వ్యక్తిగత సమాచారాన్ని రక్షించండి, అధికారిక మార్గాల ద్వారా అభ్యర్థనలను నిర్ధారించండి.'
  },
  ta: {
    summary: 'இந்தத் தலைப்பின் பொதுவான எச்சரிக்கை அறிகுறிகளையும் பாதுகாப்பான செயல்களையும் அறிந்துகொள்ளுங்கள்.',
    safetyTip: 'நிறுத்தி யோசிக்கவும், தனிப்பட்ட தகவல்களைப் பாதுகாக்கவும், அதிகாரப்பூர்வ வழிகளில் கோரிக்கைகளைச் சரிபார்க்கவும்.'
  },
  ml: {
    summary: 'ഈ വിഷയത്തിലെ സാധാരണ മുന്നറിയിപ്പ് സൂചനകളും സുരക്ഷിതമായ നടപടികളും മനസ്സിലാക്കുക.',
    safetyTip: 'നിർത്തി ചിന്തിക്കുക, സ്വകാര്യ വിവരങ്ങൾ സംരക്ഷിക്കുക, ഔദ്യോഗിക മാർഗങ്ങളിലൂടെ അഭ്യർത്ഥനകൾ പരിശോധിക്കുക.'
  }
};

export const CATEGORY_SAFETY_GUIDES: AlertCategoryGuideMap = Object.fromEntries(
  ALERT_CATEGORIES.map((category) => [
    category,
    Object.fromEntries(
      Object.entries(LANGUAGE_GUIDANCE).map(([language, content]) => [language, content])
    )
  ])
) as AlertCategoryGuideMap;
