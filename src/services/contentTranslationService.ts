export interface LearningTranslationResult {
  translations: string[];
  languageCode: string;
}

/**
 * Translate lesson content on demand through the server-side AI service.
 * The original text is sent as an ordered array so titles, descriptions and
 * lesson steps remain aligned.
 */
export async function translateLearningContent(
  texts: string[],
  languageCode: string
): Promise<LearningTranslationResult> {
  if (languageCode === 'en') {
    return { translations: texts, languageCode: 'en' };
  }

  const response = await fetch('/api/learning/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texts, languageCode })
  });

  const data = (await response.json().catch(() => ({}))) as {
    translations?: unknown;
    languageCode?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Could not translate this lesson right now.');
  }

  if (
    !Array.isArray(data.translations) ||
    data.translations.length !== texts.length ||
    !data.translations.every((item) => typeof item === 'string' && item.trim())
  ) {
    throw new Error('The translation service returned incomplete lesson content.');
  }

  return {
    translations: data.translations as string[],
    languageCode: data.languageCode || languageCode
  };
}
