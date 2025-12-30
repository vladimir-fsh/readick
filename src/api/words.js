/**
 * Bobby - Words API Client
 *
 * Use this in content scripts and popup to communicate with the background
 * service worker. All methods return Promises.
 *
 * @example
 * import { wordsAPI } from '../api/words.js';
 *
 * // Add a word
 * const entry = await wordsAPI.add('haus');
 *
 * // Find words on page
 * const found = await wordsAPI.findInText(document.body.innerText);
 *
 * // Get stats for popup
 * const stats = await wordsAPI.getStats();
 */

/**
 * Send message to background and get response
 * @param {string} action
 * @param {Object} payload
 * @returns {Promise<*>}
 */
async function send(action, payload = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action, payload }, response => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (response.success) {
        resolve(response.data);
      } else {
        reject(new Error(response.error));
      }
    });
  });
}

export const wordsAPI = {
  /**
   * Add a new word to track
   * @param {string} word
   * @returns {Promise<Object>} Word entry
   */
  add: (word) => send('words:add', { word }),

  /**
   * Get word data
   * @param {string} word
   * @returns {Promise<Object|null>}
   */
  get: (word) => send('words:get', { word }),

  /**
   * Check if word exists
   * @param {string} word
   * @returns {Promise<boolean>}
   */
  has: (word) => send('words:has', { word }),

  /**
   * Remove a word
   * @param {string} word
   * @returns {Promise<boolean>}
   */
  remove: (word) => send('words:remove', { word }),

  /**
   * Update word points
   * @param {string} word
   * @param {number} delta - Points to add/subtract
   * @returns {Promise<Object>}
   */
  updatePoints: (word, delta) => send('words:updatePoints', { word, delta }),

  /**
   * Set spaced repetition interval
   * @param {string} word
   * @param {number} interval
   * @returns {Promise<Object>}
   */
  setInterval: (word, interval) => send('words:setInterval', { word, interval }),

  /**
   * Update translation and linguistic info
   * @param {string} word
   * @param {Object} info - { translation, gender, number, partOfSpeech, article }
   * @returns {Promise<Object>}
   */
  updateTranslation: (word, info) => send('words:updateTranslation', { word, info }),

  /**
   * Add a context sentence
   * @param {string} word
   * @param {string} sentence
   * @param {string} [source] - URL
   * @returns {Promise<Object>}
   */
  addContext: (word, sentence, source) => send('words:addContext', { word, sentence, source }),

  /**
   * Set user's custom hint
   * @param {string} word
   * @param {string} hint
   * @returns {Promise<Object>}
   */
  setUserHint: (word, hint) => send('words:setUserHint', { word, hint }),

  /**
   * Find tracked words in text
   * @param {string} text
   * @returns {Promise<string[]>}
   */
  findInText: (text) => send('words:findInText', { text }),

  /**
   * Get words by status
   * @param {'learning'|'learned'|'all'} status
   * @returns {Promise<Object[]>}
   */
  getByStatus: (status) => send('words:getByStatus', { status }),

  /**
   * Get all words
   * @returns {Promise<Object[]>}
   */
  getAll: () => send('words:getAll', {}),

  /**
   * Get statistics
   * @returns {Promise<{total: number, learning: number, learned: number}>}
   */
  getStats: () => send('words:getStats', {})
};
