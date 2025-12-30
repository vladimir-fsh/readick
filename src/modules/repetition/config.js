/**
 * Bobby - Spaced Repetition Configuration
 *
 * All constants for the spaced repetition system.
 * Modify these values to tune the learning algorithm.
 */

export const REPETITION_CONFIG = {
  /**
   * Points needed to consider a word "learned"
   */
  LEARNED_THRESHOLD: 100,

  /**
   * Points added when user knows a word (didn't click it)
   */
  POINTS_CORRECT: 20,

  /**
   * Points subtracted when user clicks a word (forgot it)
   */
  POINTS_WRONG: 40,

  /**
   * Spaced repetition intervals in DAYS
   *
   * Index 0 = first time seeing the word (must wait 1 day)
   * Index 1 = after first successful review (must wait 3 days)
   * etc.
   *
   * After reaching the last interval, word stays at that interval
   * until it reaches LEARNED_THRESHOLD points.
   */
  INTERVALS_DAYS: [1, 3, 5, 10, 30],

  /**
   * How many intervals to decrease when user forgets a word
   *
   * Example: if word is at interval 3 and user clicks it,
   * it goes back to interval 1 (3 - 2 = 1)
   */
  INTERVAL_PENALTY: 2,

  /**
   * Minimum interval index (can't go below this)
   */
  MIN_INTERVAL: 0,

  /**
   * Points given for a brand new word (first time added)
   */
  INITIAL_POINTS: 0,

  /**
   * Initial interval for new words
   */
  INITIAL_INTERVAL: 0
};

/**
 * Get interval duration in milliseconds
 * @param {number} intervalIndex
 * @returns {number} milliseconds
 */
export function getIntervalMs(intervalIndex) {
  const days = REPETITION_CONFIG.INTERVALS_DAYS[intervalIndex] ||
    REPETITION_CONFIG.INTERVALS_DAYS[REPETITION_CONFIG.INTERVALS_DAYS.length - 1];
  return days * 24 * 60 * 60 * 1000;
}

/**
 * Get interval duration in days
 * @param {number} intervalIndex
 * @returns {number} days
 */
export function getIntervalDays(intervalIndex) {
  return REPETITION_CONFIG.INTERVALS_DAYS[intervalIndex] ||
    REPETITION_CONFIG.INTERVALS_DAYS[REPETITION_CONFIG.INTERVALS_DAYS.length - 1];
}
