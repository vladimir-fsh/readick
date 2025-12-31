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
import { translator } from '../modules/translation/index.js';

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
// TRANSLATION HANDLERS
// ============================================================

/**
 * translation:translate - Translate a word
 * Payload: { word: string, fromLang: string, toLang: string, context?: string }
 */
registerHandler('translation:translate', async ({ word, fromLang, toLang, context }) => {
  return translator.translate(word, fromLang, toLang, context);
});

/**
 * translation:translateAndSave - Translate and update word in store
 * Payload: { word: string, context?: string }
 * Uses languages from config
 */
registerHandler('translation:translateAndSave', async ({ word, context }) => {
  // Get language config
  const result = await chrome.storage.local.get('config');
  const config = result.config || {};
  const fromLang = config.targetLanguage || 'de';
  const toLang = config.nativeLanguage || 'ru';

  // Translate
  const translation = await translator.translate(word, fromLang, toLang, context);

  // Update word in store
  const entry = wordStore.updateTranslation(word, {
    translation: translation.translation,
    gender: translation.gender,
    article: translation.article,
    partOfSpeech: translation.partOfSpeech
  });

  await wordStore.save();
  return entry;
});

/**
 * translation:hasApiKey - Check if API key is configured
 * Payload: none
 */
registerHandler('translation:hasApiKey', async () => {
  await translator.loadApiKey();
  return translator.hasApiKey();
});

// ============================================================
// INITIALIZATION
// ============================================================

async function init() {
  await wordStore.load();
  await translator.loadApiKey();
  await updateActionBehavior();
  console.log('[Bobby] Service worker initialized, words loaded:', wordStore.getStats());
}

// Check onboarding and set action behavior
async function updateActionBehavior() {
  const result = await chrome.storage.local.get('config');
  const completed = result.config?.onboardingCompleted;

  if (completed) {
    // Show popup when clicking extension
    chrome.action.setPopup({ popup: 'src/pages/popup/popup.html' });
  } else {
    // Disable popup, handle click manually
    chrome.action.setPopup({ popup: '' });
  }
}

// Handle extension icon click (only fires when popup is empty)
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('src/pages/onboarding/onboarding.html')
  });
});

// Update behavior on install
chrome.runtime.onInstalled.addListener(async () => {
  await updateActionBehavior();
});

// Update behavior when storage changes (e.g., after onboarding)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.config) {
    updateActionBehavior();
  }
});

init();
