import { getOfflineSaathiReply } from './offlineSaathiService';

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
  source?: 'gemini' | 'offline-guide';
}

/**
 * Blocks accidental submission of sensitive personal banking/card numbers before leaving the browser.
 */
export function containsSensitiveNumberPattern(text: string): boolean {
  const cardLike = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const aadhaarLike = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/;
  return cardLike.test(text) || aadhaarLike.test(text);
}

export async function askSaathiAssistant(params: {
  message: string;
  languageCode: string;
  history: AssistantHistoryTurn[];
  contextTopic?: string;
  learningLevel?: 'beginner' | 'intermediate' | 'advanced';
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

  try {
    const response = await fetch('/api/assistant/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: cleanMessage,
        languageCode: params.languageCode,
        history: params.history.slice(-8),
        contextTopic: params.contextTopic,
        learningLevel: params.learningLevel
      })
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = (await response.json()) as Partial<AssistantResponse>;
      if (data.reply) {
        return {
          reply: data.reply,
          spokenSummary: data.spokenSummary || data.reply,
          steps: Array.isArray(data.steps) ? data.steps : [],
          safetyNote: data.safetyNote || '',
          suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
            ? data.suggestedFollowUps
            : [],
          languageCode: data.languageCode || params.languageCode,
          source: 'gemini'
        };
      }
    }
  } catch {
    // Fall through gracefully to built-in offline learning assistant
  }

  // Independent built-in fallback so Text & Voice Saathi always answer reliably
  const offline = getOfflineSaathiReply(cleanMessage, params.languageCode);
  return {
    ...offline,
    source: 'offline-guide'
  };
}
