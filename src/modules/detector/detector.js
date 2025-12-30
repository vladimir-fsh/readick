/**
 * Bobby - Content Detector
 *
 * Finds content areas on the page where user can learn words.
 * Uses a configurable CSS selector to find target elements.
 *
 * WHY?
 * Not all text on a page is useful for learning. We want to focus on
 * main content (articles, posts, comments) and ignore navigation,
 * footers, ads, etc.
 *
 * HOW IT WORKS:
 * 1. Site owner (or user) adds a specific class to content divs
 * 2. Or we use a default selector for common content patterns
 * 3. Detector finds these elements and returns them
 *
 * USAGE:
 * ```js
 * import { detector } from './detector.js';
 *
 * // Set selector for this site (or use default)
 * detector.setSelector('.article-content');
 *
 * // Get all content areas
 * const areas = detector.getContentAreas();
 *
 * // Get text from all areas
 * const text = detector.getAllText();
 * ```
 */

import { DEFAULT_SELECTOR } from '../../constants/detector.js';

/**
 * Content Detector
 */
class ContentDetector {
  constructor() {
    this.selector = DEFAULT_SELECTOR;
  }

  /**
   * Set CSS selector for content detection
   *
   * @param {string} selector - CSS selector
   *
   * @example
   * detector.setSelector('.post-content');
   * detector.setSelector('[data-article]');
   * detector.setSelector('article, .blog-post');
   */
  setSelector(selector) {
    this.selector = selector;
  }

  /**
   * Get current selector
   * @returns {string}
   */
  getSelector() {
    return this.selector;
  }

  /**
   * Reset to default selector
   */
  resetSelector() {
    this.selector = DEFAULT_SELECTOR;
  }

  /**
   * Find all content areas on the page
   *
   * @returns {HTMLElement[]} Array of detected elements
   */
  getContentAreas() {
    const elements = document.querySelectorAll(this.selector);
    return Array.from(elements);
  }

  /**
   * Check if any content areas exist
   *
   * @returns {boolean}
   */
  hasContentAreas() {
    return document.querySelector(this.selector) !== null;
  }

  /**
   * Get count of content areas
   *
   * @returns {number}
   */
  getContentAreasCount() {
    return document.querySelectorAll(this.selector).length;
  }

  /**
   * Get combined text from all content areas
   *
   * @returns {string}
   */
  getAllText() {
    const areas = this.getContentAreas();
    return areas.map(el => el.innerText || el.textContent).join(' ');
  }

  /**
   * Get text from a specific content area
   *
   * @param {HTMLElement} element
   * @returns {string}
   */
  getText(element) {
    return element.innerText || element.textContent || '';
  }

  /**
   * Observe DOM for new content areas (for dynamic pages)
   *
   * @param {Function} callback - Called when new areas found
   * @returns {MutationObserver} - Call .disconnect() to stop
   *
   * @example
   * const observer = detector.observe((newAreas) => {
   *   console.log('New content areas:', newAreas);
   * });
   * // Later: observer.disconnect();
   */
  observe(callback) {
    const seen = new Set(this.getContentAreas());

    const observer = new MutationObserver(() => {
      const current = this.getContentAreas();
      const newAreas = current.filter(el => !seen.has(el));

      if (newAreas.length > 0) {
        newAreas.forEach(el => seen.add(el));
        callback(newAreas);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return observer;
  }
}

// Singleton instance
export const detector = new ContentDetector();

// Also export class for testing
export { ContentDetector };
