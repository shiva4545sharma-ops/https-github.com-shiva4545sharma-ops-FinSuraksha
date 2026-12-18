export interface AssistantHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantResponse {
  reply: string;
  spokenSummary: string;
  steps: string[];
  safetyNote?: string;
  suggestedFollowUps: string[];
  languageCode: string;
}

/**
 * Blocks accidental submission of sensitive personal banking/card numbers before leaving the browser.
 */
export function containsSensitiveNumberPattern(text: string): boolean {
  // 16-digit card pattern or 12-digit Aadhaar-like grouped digits
  const cardLike = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const aadhaarLike = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/;
  return cardLike.test(text) || aadhaarLike.test(text);
}

export async function askSaathiAssistant(params: {
  message: string;
  languageCode: string;
  history: AssistantHistoryTurn[];
  contextTopic?: string;
}): Promise<AssistantResponse> {
  const cleanMessage = params.message.trim();
  if (!cleanMessage) {
    throw new Error('Please enter or speak a question first.');
  }

  if (containsSensitiveNumberPattern(cleanMessage)) {
    throw new Error(
      'For your safety, please do not enter card numbers, Aadhaar numbers, OTPs, or PINs. Ask your question without personal numbers.'
    );
  }

  const response = await fetch('/api/assistant/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: cleanMessage,
      languageCode: params.languageCode,
      history: params.history.slice(-8),
      contextTopic: params.contextTopic
    })
  });

  const contentType = response.headers.get('content-type') || '';
  let data: Partial<AssistantResponse> & { error?: string } = {};
  if (contentType.includes('application/json')) {
    try {
      data = (await response.json()) as Partial<AssistantResponse> & { error?: string };
    } catch {
      data = {};
    }
  } else if (!response.ok) {
    throw new Error(
      `FinSuraksha Saathi backend returned HTTP ${response.status}. Please check Vercel API routing and GEMINI_API_KEY configuration.`
    );
  } else {
    throw new Error(
      'FinSuraksha Saathi API is currently unreachable (received a non-JSON response). Please verify Vercel /api routing.'
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || 'Unable to reach FinSuraksha Saathi right now. Please try again.'
    );
  }

  return {
    reply: data.reply || '',
    spokenSummary: data.spokenSummary || data.reply || '',
    steps: Array.isArray(data.steps) ? data.steps : [],
    safetyNote: data.safetyNote || '',
    suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
      ? data.suggestedFollowUps
      : [],
    languageCode: data.languageCode || params.languageCode
  };
}
