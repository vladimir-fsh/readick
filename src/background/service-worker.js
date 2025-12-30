/**
 * Bobby - Background Service Worker
 *
 * Central message router for all extension modules.
 * Content scripts communicate with background via chrome.runtime.sendMessage().
 *
 * MESSAGE FORMAT:
 * { action: 'words:add', payload: { word: 'haus' } }
 *
 * RESPONSE FORMAT:
 * { success: true, data: {...} } or { success: false, error: 'message' }
 */

import { wordStore } from '../modules/storage/index.js';
import {
  REPETITION_CONFIG,
  processSession,
  getWordsDueForReview,
  getLearningStatus,
  canAddPoints,
  getTimeUntilReview
} from '../modules/repetition/index.js';

// ============================================================
// MESSAGE ROUTER
// ============================================================

const messageHandlers = new Map();

/**
 * Register a message handler
 * @param {string} action - Action name (e.g., 'words:add')
 * @param {Function} handler - Handler function (payload, sender) => result
 */
export function registerHandler(action, handler) {
  messageHandlers.set(action, handler);
}

/**
 * Main message listener
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { action, payload } = message;

  const handler = messageHandlers.get(action);
  if (handler) {
    const result = handler(payload, sender);
    if (result instanceof Promise) {
      result
        .then(data => sendResponse({ success: true, data }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true; // Keep channel open for async
    }
    sendResponse({ success: true, data: result });
  } else {
    console.warn(`[Bobby] Unknown action: ${action}`);
    sendResponse({ success: false, error: `Unknown action: ${action}` });
  }

  return false;
});

// ============================================================
// WORD STORE HANDLERS
// ============================================================

/**
 * words:add - Add a new word
 * Payload: { word: string }
 */
registerHandler('words:add', async ({ word }) => {
  const entry = wordStore.addWord(word);
  await wordStore.save();
  return entry;
});

/**
 * words:get - Get a word's data
 * Payload: { word: string }
 */
registerHandler('words:get', ({ word }) => {
  return wordStore.getWord(word);
});

/**
 * words:has - Check if word exists
 * Payload: { word: string }
 */
registerHandler('words:has', ({ word }) => {
  return wordStore.hasWord(word);
});

/**
 * words:remove - Remove a word
 * Payload: { word: string }
 */
registerHandler('words:remove', async ({ word }) => {
  const removed = wordStore.removeWord(word);
  await wordStore.save();
  return removed;
});

/**
 * words:updatePoints - Update word points
 * Payload: { word: string, delta: number }
 */
registerHandler('words:updatePoints', async ({ word, delta }) => {
  const entry = wordStore.updatePoints(word, delta);
  await wordStore.save();
  return entry;
});

/**
 * words:setInterval - Set spaced repetition interval
 * Payload: { word: string, interval: number }
 */
registerHandler('words:setInterval', async ({ word, interval }) => {
  const entry = wordStore.setInterval(word, interval);
  await wordStore.save();
  return entry;
});

/**
 * words:updateTranslation - Update linguistic info
 * Payload: { word: string, info: { translation, gender, number, partOfSpeech, article } }
 */
registerHandler('words:updateTranslation', async ({ word, info }) => {
  const entry = wordStore.updateTranslation(word, info);
  await wordStore.save();
  return entry;
});

/**
 * words:addContext - Add context sentence
 * Payload: { word: string, sentence: string, source?: string }
 */
registerHandler('words:addContext', async ({ word, sentence, source }) => {
  const entry = wordStore.addContext(word, sentence, source);
  await wordStore.save();
  return entry;
});

/**
 * words:setUserHint - Set user's custom note
 * Payload: { word: string, hint: string }
 */
registerHandler('words:setUserHint', async ({ word, hint }) => {
  const entry = wordStore.setUserHint(word, hint);
  await wordStore.save();
  return entry;
});

/**
 * words:findInText - Find tracked words in text
 * Payload: { text: string }
 */
registerHandler('words:findInText', ({ text }) => {
  const found = wordStore.findWordsInText(text);
  return Array.from(found);
});

/**
 * words:getByStatus - Get words by learning status
 * Payload: { status: 'learning' | 'learned' | 'all' }
 */
registerHandler('words:getByStatus', ({ status }) => {
  return wordStore.getWordsByStatus(status);
});

/**
 * words:getStats - Get statistics
 * Payload: none
 */
registerHandler('words:getStats', () => {
  return wordStore.getStats();
});

/**
 * words:getAll - Get all words
 * Payload: none
 */
registerHandler('words:getAll', () => {
  return wordStore.getAllWords();
});

// ============================================================
// REPETITION HANDLERS
// ============================================================

/**
 * repetition:getConfig - Get repetition configuration
 * Payload: none
 */
registerHandler('repetition:getConfig', () => {
  return REPETITION_CONFIG;
});

/**
 * repetition:processSession - Process a learning session
 * Payload: { clickedWords: string[] }
 *
 * Call after user finishes reading. Pass words they clicked (forgot).
 * Returns updates for all words on page.
 */
registerHandler('repetition:processSession', async ({ wordsOnPage, clickedWords }) => {
  // Get full word entries
  const entries = wordsOnPage
    .map(w => wordStore.getWord(w))
    .filter(Boolean);

  // Calculate updates
  const updates = processSession(entries, clickedWords);

  // Apply updates to word store
  for (const update of updates) {
    if (update.action === 'known' || update.action === 'forgotten') {
      const entry = wordStore.getWord(update.word);
      if (entry) {
        entry.points = update.newPoints;
        entry.interval = update.newInterval;
        entry.lastUpdated = Date.now();
      }
    }
  }

  await wordStore.save();
  return updates;
});

/**
 * repetition:getDueWords - Get words due for review
 * Payload: none
 */
registerHandler('repetition:getDueWords', () => {
  const allWords = wordStore.getAllWords();
  return getWordsDueForReview(allWords);
});

/**
 * repetition:getLearningStatus - Get detailed learning status
 * Payload: none
 */
registerHandler('repetition:getLearningStatus', () => {
  const allWords = wordStore.getAllWords();
  return getLearningStatus(allWords);
});

/**
 * repetition:canReview - Check if a word can receive points
 * Payload: { word: string }
 */
registerHandler('repetition:canReview', ({ word }) => {
  const entry = wordStore.getWord(word);
  if (!entry) return { canReview: false, reason: 'not_found' };

  const can = canAddPoints(entry);
  const timeLeft = getTimeUntilReview(entry);

  return {
    canReview: can,
    timeLeftMs: timeLeft,
    timeLeftHours: Math.ceil(timeLeft / (1000 * 60 * 60))
  };
});

// ============================================================
// INITIALIZATION
// ============================================================

async function init() {
  await wordStore.load();
  console.log('[Bobby] Service worker initialized, words loaded:', wordStore.getStats());
}

init();
