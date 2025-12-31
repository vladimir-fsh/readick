/**
 * Bobby - Translation Service
 *
 * Translates words using ChatGPT API.
 * Returns translation with linguistic metadata.
 *
 * USAGE:
 * ```js
 * import { translator } from './translation.js';
 *
 * const result = await translator.translate('Haus', 'de', 'ru');
 * // { translation: 'дом', gender: 'neutral', article: 'das', partOfSpeech: 'noun' }
 * ```
 */

import { TRANSLATION_CONFIG } from '../../constants/translation.js';

class Translator {
  constructor() {
    this.apiKey = null;
  }

  /**
   * Load API key from storage
   */
  async loadApiKey() {
    const result = await chrome.storage.local.get('config');
    this.apiKey = result.config?.chatgptApiKey || null;
    return this.apiKey;
  }

  /**
   * Check if API key is configured
   */
  hasApiKey() {
    return !!this.apiKey;
  }

  /**
   * Translate a word
   * @param {string} word - Word to translate
   * @param {string} fromLang - Source language code (de, en)
   * @param {string} toLang - Target language code (ru)
   * @param {string} [context] - Optional sentence context
   * @returns {Promise<Object>} Translation result
   */
  async translate(word, fromLang, toLang, context = '') {
    if (!this.apiKey) {
      await this.loadApiKey();
    }

    if (!this.apiKey) {
      throw new Error('ChatGPT API key not configured');
    }

    const prompt = this._buildPrompt(word, fromLang, toLang, context);

    const response = await fetch(TRANSLATION_CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: TRANSLATION_CONFIG.MODEL,
        messages: [
          { role: 'system', content: this._getSystemPrompt(fromLang, toLang) },
          { role: 'user', content: prompt }
        ],
        max_tokens: TRANSLATION_CONFIG.MAX_TOKENS,
        temperature: TRANSLATION_CONFIG.TEMPERATURE
      })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from API');
    }

    return this._parseResponse(content, word);
  }

  /**
   * Build system prompt
   * @private
   */
  _getSystemPrompt(fromLang, toLang) {
    const langNames = {
      de: 'German',
      en: 'English',
      ru: 'Russian'
    };

    return `You are a language learning assistant. Translate ${langNames[fromLang]} words to ${langNames[toLang]}.
For each word, provide:
- translation: the translation
- gender: masculine/feminine/neutral (for nouns with grammatical gender)
- article: the article (der/die/das for German, a/an/the for English)
- partOfSpeech: noun/verb/adjective/adverb/preposition/conjunction/pronoun/interjection

Respond ONLY with valid JSON, no other text.`;
  }

  /**
   * Build user prompt
   * @private
   */
  _buildPrompt(word, fromLang, toLang, context) {
    let prompt = `Translate: "${word}"`;
    if (context) {
      prompt += `\nContext: "${context}"`;
    }
    return prompt;
  }

  /**
   * Parse API response
   * @private
   */
  _parseResponse(content, originalWord) {
    try {
      // Try to extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return { translation: content.trim(), word: originalWord };
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        translation: parsed.translation || content.trim(),
        gender: parsed.gender || null,
        article: parsed.article || null,
        partOfSpeech: parsed.partOfSpeech || null,
        word: originalWord
      };
    } catch (e) {
      // If JSON parsing fails, use raw content as translation
      return { translation: content.trim(), word: originalWord };
    }
  }
}

// Singleton
export const translator = new Translator();
export { Translator };
