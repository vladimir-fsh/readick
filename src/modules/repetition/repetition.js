/**
 * Bobby - Spaced Repetition Engine
 *
 * Handles the learning logic:
 * - When user reads text without clicking a word → they know it → add points
 * - When user clicks a word → they forgot it → subtract points, decrease interval
 * - Points only added if enough time passed (based on interval)
 *
 * FLOW:
 * 1. User enables Bobby on a page
 * 2. Page text is scanned for tracked words
 * 3. User clicks "Start Learning" button
 * 4. User reads the text
 *    - If they DON'T click a word → markAsKnown(word)
 *    - If they DO click a word → markAsForgotten(word)
 * 5. After reading, call processSession(wordsOnPage, clickedWords)
 *
 * INTERVAL LOGIC:
 * - Each word has an interval index (0, 1, 2, 3, 4)
 * - Intervals are: [1, 3, 5, 10, 30] days
 * - Points can only be added if (now - lastUpdated) >= interval days
 * - This prevents gaming the system by reading the same page repeatedly
 */

import { REPETITION_CONFIG, getIntervalMs } from './config.js';

/**
 * Check if enough time has passed to add points to a word
 *
 * @param {Object} wordEntry - Word entry from WordStore
 * @returns {boolean}
 *
 * @example
 * if (canAddPoints(wordEntry)) {
 *   // Enough time passed, can give points
 * }
 */
export function canAddPoints(wordEntry) {
  if (!wordEntry) return false;

  const now = Date.now();
  const lastUpdated = wordEntry.lastUpdated || 0;
  const interval = wordEntry.interval || 0;
  const requiredMs = getIntervalMs(interval);

  return (now - lastUpdated) >= requiredMs;
}

/**
 * Get time remaining until points can be added
 *
 * @param {Object} wordEntry
 * @returns {number} milliseconds remaining (0 if ready)
 */
export function getTimeUntilReview(wordEntry) {
  if (!wordEntry) return 0;

  const now = Date.now();
  const lastUpdated = wordEntry.lastUpdated || 0;
  const interval = wordEntry.interval || 0;
  const requiredMs = getIntervalMs(interval);
  const elapsed = now - lastUpdated;

  return Math.max(0, requiredMs - elapsed);
}

/**
 * Calculate new state when user KNOWS a word (didn't click it)
 *
 * - Add points (if enough time passed)
 * - Move to next interval (if not at max)
 *
 * @param {Object} wordEntry - Current word entry
 * @returns {Object} { points, interval, shouldUpdate }
 */
export function calculateKnownWord(wordEntry) {
  if (!wordEntry) return null;

  const result = {
    points: wordEntry.points,
    interval: wordEntry.interval,
    shouldUpdate: false
  };

  // Check if enough time passed
  if (!canAddPoints(wordEntry)) {
    return result; // No changes, not enough time
  }

  // Add points
  result.points = Math.min(
    REPETITION_CONFIG.LEARNED_THRESHOLD,
    wordEntry.points + REPETITION_CONFIG.POINTS_CORRECT
  );

  // Move to next interval (if not at max)
  const maxInterval = REPETITION_CONFIG.INTERVALS_DAYS.length - 1;
  if (wordEntry.interval < maxInterval) {
    result.interval = wordEntry.interval + 1;
  }

  result.shouldUpdate = true;
  return result;
}

/**
 * Calculate new state when user FORGETS a word (clicked it)
 *
 * - Subtract points
 * - Decrease interval by INTERVAL_PENALTY
 *
 * @param {Object} wordEntry - Current word entry
 * @returns {Object} { points, interval, shouldUpdate }
 */
export function calculateForgottenWord(wordEntry) {
  if (!wordEntry) return null;

  // Subtract points (min 0)
  const newPoints = Math.max(0, wordEntry.points - REPETITION_CONFIG.POINTS_WRONG);

  // Decrease interval
  const newInterval = Math.max(
    REPETITION_CONFIG.MIN_INTERVAL,
    wordEntry.interval - REPETITION_CONFIG.INTERVAL_PENALTY
  );

  return {
    points: newPoints,
    interval: newInterval,
    shouldUpdate: true
  };
}

/**
 * Check if word is fully learned
 *
 * @param {Object} wordEntry
 * @returns {boolean}
 */
export function isWordLearned(wordEntry) {
  return wordEntry && wordEntry.points >= REPETITION_CONFIG.LEARNED_THRESHOLD;
}

/**
 * Get learning progress as percentage
 *
 * @param {Object} wordEntry
 * @returns {number} 0-100
 */
export function getProgress(wordEntry) {
  if (!wordEntry) return 0;
  return Math.round((wordEntry.points / REPETITION_CONFIG.LEARNED_THRESHOLD) * 100);
}

/**
 * Process a learning session
 *
 * Call this after user finishes reading a text section.
 * Returns list of words that should be updated.
 *
 * @param {Object[]} wordsOnPage - All tracked word entries found on page
 * @param {Set<string>|string[]} clickedWords - Words user clicked (forgot)
 * @returns {Object[]} Array of { word, action, newPoints, newInterval }
 *
 * @example
 * const wordsOnPage = [entry1, entry2, entry3];
 * const clickedWords = new Set(['haus']);  // User clicked 'haus'
 * const updates = processSession(wordsOnPage, clickedWords);
 * // [
 * //   { word: 'auto', action: 'known', newPoints: 40, newInterval: 1 },
 * //   { word: 'haus', action: 'forgotten', newPoints: 0, newInterval: 0 },
 * //   { word: 'buch', action: 'skipped', reason: 'not_enough_time' }
 * // ]
 */
export function processSession(wordsOnPage, clickedWords) {
  const clicked = clickedWords instanceof Set
    ? clickedWords
    : new Set(clickedWords.map(w => w.toLowerCase()));

  const updates = [];

  for (const entry of wordsOnPage) {
    const word = entry.word.toLowerCase();

    // Skip already learned words
    if (isWordLearned(entry)) {
      updates.push({
        word,
        action: 'skipped',
        reason: 'already_learned',
        newPoints: entry.points,
        newInterval: entry.interval
      });
      continue;
    }

    if (clicked.has(word)) {
      // User forgot this word
      const result = calculateForgottenWord(entry);
      updates.push({
        word,
        action: 'forgotten',
        newPoints: result.points,
        newInterval: result.interval
      });
    } else {
      // User knew this word (or didn't need to click)
      const result = calculateKnownWord(entry);

      if (result.shouldUpdate) {
        updates.push({
          word,
          action: 'known',
          newPoints: result.points,
          newInterval: result.interval
        });
      } else {
        updates.push({
          word,
          action: 'skipped',
          reason: 'not_enough_time',
          newPoints: entry.points,
          newInterval: entry.interval
        });
      }
    }
  }

  return updates;
}

/**
 * Get words that are due for review
 *
 * @param {Object[]} words - All word entries
 * @returns {Object[]} Words where enough time has passed
 */
export function getWordsDueForReview(words) {
  return words.filter(entry => {
    if (isWordLearned(entry)) return false;
    return canAddPoints(entry);
  });
}

/**
 * Get summary of learning status
 *
 * @param {Object[]} words - All word entries
 * @returns {Object}
 */
export function getLearningStatus(words) {
  const learned = words.filter(w => isWordLearned(w));
  const learning = words.filter(w => !isWordLearned(w));
  const dueForReview = getWordsDueForReview(words);

  return {
    total: words.length,
    learned: learned.length,
    learning: learning.length,
    dueForReview: dueForReview.length,
    learnedPercentage: words.length > 0
      ? Math.round((learned.length / words.length) * 100)
      : 0
  };
}
