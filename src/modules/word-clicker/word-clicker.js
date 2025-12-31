/**
 * Bobby - Word Clicker
 *
 * Enables clicking on words in content areas.
 * Clicked word = user doesn't know it → add to learning.
 *
 * USAGE:
 * ```js
 * import { wordClicker } from './word-clicker.js';
 *
 * // Enable on content areas
 * wordClicker.enable(detector.getContentAreas());
 *
 * // Listen for clicks
 * wordClicker.onClick((word, element) => {
 *   console.log('User clicked:', word);
 * });
 *
 * // Disable when done
 * wordClicker.disable();
 * ```
 */

import { CLICKER_CONFIG } from '../../constants/word-clicker.js';

class WordClicker {
  constructor() {
    this.enabled = false;
    this.areas = [];
    this.clickedWords = new Set();
    this.callbacks = [];
    this._onClick = this._onClick.bind(this);
  }

  /**
   * Enable word clicking on content areas
   * @param {HTMLElement[]} areas - Content areas from detector
   */
  enable(areas) {
    if (this.enabled) return;

    this.areas = areas;
    this.enabled = true;

    // Wrap words in spans for click detection
    areas.forEach(area => {
      this._wrapWords(area);
      area.addEventListener('click', this._onClick);
      area.classList.add(CLICKER_CONFIG.ACTIVE_CLASS);
    });
  }

  /**
   * Disable word clicking
   */
  disable() {
    if (!this.enabled) return;

    this.areas.forEach(area => {
      area.removeEventListener('click', this._onClick);
      area.classList.remove(CLICKER_CONFIG.ACTIVE_CLASS);
    });

    this.enabled = false;
  }

  /**
   * Register click callback
   * @param {Function} callback - (word: string, element: HTMLElement) => void
   */
  onClick(callback) {
    this.callbacks.push(callback);
  }

  /**
   * Remove click callback
   * @param {Function} callback
   */
  offClick(callback) {
    this.callbacks = this.callbacks.filter(cb => cb !== callback);
  }

  /**
   * Get all clicked words in this session
   * @returns {Set<string>}
   */
  getClickedWords() {
    return new Set(this.clickedWords);
  }

  /**
   * Clear clicked words
   */
  clearClickedWords() {
    this.clickedWords.clear();
    this.areas.forEach(area => {
      area.querySelectorAll(`.${CLICKER_CONFIG.CLICKED_CLASS}`).forEach(el => {
        el.classList.remove(CLICKER_CONFIG.CLICKED_CLASS);
      });
    });
  }

  /**
   * Check if a word was clicked
   * @param {string} word
   * @returns {boolean}
   */
  wasClicked(word) {
    return this.clickedWords.has(word.toLowerCase());
  }

  /**
   * Handle click event
   * @private
   */
  _onClick(event) {
    const target = event.target;

    // Check if clicked on a word span
    if (!target.classList.contains(CLICKER_CONFIG.WORD_CLASS)) {
      return;
    }

    const word = target.textContent.trim().toLowerCase();

    // Skip if empty or too short
    if (!word || word.length < CLICKER_CONFIG.MIN_WORD_LENGTH) {
      return;
    }

    // Skip if not a real word (only letters)
    if (!this._isWord(word)) {
      return;
    }

    // Mark as clicked
    target.classList.add(CLICKER_CONFIG.CLICKED_CLASS);
    this.clickedWords.add(word);

    // Notify callbacks
    this.callbacks.forEach(cb => cb(word, target));
  }

  /**
   * Wrap individual words in spans for click detection
   * @private
   */
  _wrapWords(element) {
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    const textNodes = [];
    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }

    textNodes.forEach(node => {
      const text = node.textContent;
      if (!text.trim()) return;

      const fragment = document.createDocumentFragment();
      const parts = text.split(/(\s+)/);

      parts.forEach(part => {
        if (/^\s+$/.test(part)) {
          // Whitespace - keep as text
          fragment.appendChild(document.createTextNode(part));
        } else {
          // Split into words and non-words (handles "Sie,", "schützen.", etc.)
          // Words can contain hyphens (e.g., "AD-Umgebung")
          const tokens = part.split(/(\p{L}+(?:-\p{L}+)*)/u);
          tokens.forEach(token => {
            if (!token) return;
            if (/^\p{L}+(?:-\p{L}+)*$/u.test(token)) {
              // Word (may contain hyphens) - wrap in span
              const span = document.createElement('span');
              span.className = CLICKER_CONFIG.WORD_CLASS;
              span.textContent = token;
              fragment.appendChild(span);
            } else {
              // Non-word (punctuation, symbols) - keep as text
              fragment.appendChild(document.createTextNode(token));
            }
          });
        }
      });

      node.parentNode.replaceChild(fragment, node);
    });
  }

  /**
   * Check if string is a valid word (letters only, supports Unicode)
   * @private
   */
  _isWord(str) {
    return /^\p{L}+$/u.test(str);
  }
}

// Singleton
export const wordClicker = new WordClicker();
export { WordClicker };
