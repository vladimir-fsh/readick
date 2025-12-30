/**
 * Bobby - Repetition API Client
 *
 * Use this in content scripts to interact with spaced repetition system.
 *
 * @example
 * import { repetitionAPI } from '../api/repetition.js';
 *
 * // After user finishes reading
 * const updates = await repetitionAPI.processSession(wordsOnPage, clickedWords);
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

export const repetitionAPI = {
  /**
   * Get repetition configuration
   * @returns {Promise<Object>}
   */
  getConfig: () => send('repetition:getConfig'),

  /**
   * Process a learning session
   * @param {string[]} wordsOnPage - All tracked words found on page
   * @param {string[]} clickedWords - Words user clicked (forgot)
   * @returns {Promise<Object[]>} Updates with new points/intervals
   */
  processSession: (wordsOnPage, clickedWords) =>
    send('repetition:processSession', { wordsOnPage, clickedWords }),

  /**
   * Get words due for review
   * @returns {Promise<Object[]>}
   */
  getDueWords: () => send('repetition:getDueWords'),

  /**
   * Get detailed learning status
   * @returns {Promise<Object>}
   */
  getLearningStatus: () => send('repetition:getLearningStatus'),

  /**
   * Check if a word can receive points today
   * @param {string} word
   * @returns {Promise<{canReview: boolean, timeLeftMs: number, timeLeftHours: number}>}
   */
  canReview: (word) => send('repetition:canReview', { word })
};
