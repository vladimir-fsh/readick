/**
 * Bobby - Repetition Module
 *
 * @example
 * import { REPETITION_CONFIG, processSession } from '../repetition/index.js';
 */

export { REPETITION_CONFIG, getIntervalMs, getIntervalDays } from './config.js';
export {
  canAddPoints,
  getTimeUntilReview,
  calculateKnownWord,
  calculateForgottenWord,
  isWordLearned,
  getProgress,
  processSession,
  getWordsDueForReview,
  getLearningStatus
} from './repetition.js';
