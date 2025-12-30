/**
 * Bobby - Learning Button
 *
 * Floating button near content areas showing unlearned word count.
 * Click to start learning session.
 *
 * USAGE:
 * ```js
 * import { learningButton } from './learning-button.js';
 *
 * learningButton.attach(contentAreas);
 * learningButton.onStart((area) => { ... });
 * learningButton.onFinish((area, clickedWords) => { ... });
 * ```
 */

import { BUTTON_CONFIG } from '../../constants/learning-button.js';

class LearningButton {
  constructor() {
    this.buttons = new Map();  // area -> button element
    this.activeArea = null;
    this.startCallbacks = [];
    this.finishCallbacks = [];
  }

  /**
   * Attach learning buttons to content areas
   * @param {HTMLElement[]} areas
   * @param {Function} getWordCount - (area) => { total, learning }
   */
  attach(areas, getWordCount) {
    areas.forEach(area => {
      if (this.buttons.has(area)) return;

      const btn = this._createButton(area, getWordCount);
      this.buttons.set(area, btn);
    });
  }

  /**
   * Remove all buttons
   */
  detach() {
    this.buttons.forEach((btn, area) => {
      btn.remove();
    });
    this.buttons.clear();
    this.activeArea = null;
  }

  /**
   * Update word count for an area
   * @param {HTMLElement} area
   * @param {number} learning - words being learned
   * @param {number} total - total tracked words
   */
  updateCount(area, learning, total) {
    const btn = this.buttons.get(area);
    if (!btn) return;

    const countEl = btn.querySelector('.bobby-btn-count');
    if (countEl) {
      countEl.textContent = learning;
    }
  }

  /**
   * Register callback for when learning starts
   * @param {Function} callback - (area: HTMLElement) => void
   */
  onStart(callback) {
    this.startCallbacks.push(callback);
  }

  /**
   * Register callback for when learning finishes
   * @param {Function} callback - (area: HTMLElement) => void
   */
  onFinish(callback) {
    this.finishCallbacks.push(callback);
  }

  /**
   * Check if learning is active
   * @returns {boolean}
   */
  isActive() {
    return this.activeArea !== null;
  }

  /**
   * Get currently active area
   * @returns {HTMLElement|null}
   */
  getActiveArea() {
    return this.activeArea;
  }

  /**
   * Finish learning session
   */
  finish() {
    if (!this.activeArea) return;

    const area = this.activeArea;
    const btn = this.buttons.get(area);

    if (btn) {
      btn.classList.remove(BUTTON_CONFIG.ACTIVE_CLASS);
    }

    this.activeArea = null;
    this.finishCallbacks.forEach(cb => cb(area));
  }

  /**
   * Create button element for area
   * @private
   */
  _createButton(area, getWordCount) {
    const btn = document.createElement('div');
    btn.className = BUTTON_CONFIG.CONTAINER_CLASS;

    btn.innerHTML = `
      <span class="bobby-btn-count">0</span>
      <span class="bobby-btn-text">words</span>
    `;

    // Position relative to area - force it
    const computedPosition = window.getComputedStyle(area).position;
    if (computedPosition === 'static') {
      area.style.position = 'relative';
    }
    area.appendChild(btn);

    // Get initial count (async)
    if (getWordCount) {
      Promise.resolve(getWordCount(area)).then(({ total, learning }) => {
        this.updateCount(area, learning, total);
      });
    }

    // Click handler
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._handleClick(area, btn);
    });

    return btn;
  }

  /**
   * Handle button click
   * @private
   */
  _handleClick(area, btn) {
    // Show collecting message
    btn.innerHTML = `<span style="font-size:8px;text-align:center;">Collecting<br>words...</span>`;
    btn.style.pointerEvents = 'none';

    // Animate out after showing message
    setTimeout(() => {
      btn.classList.add('bobby-btn-hiding');
    }, 600);

    // Remove after animation and start learning
    setTimeout(() => {
      btn.remove();
      this.buttons.delete(area);

      this.activeArea = area;
      this.startCallbacks.forEach(cb => cb(area));
    }, 900);
  }
}

// Singleton
export const learningButton = new LearningButton();
export { LearningButton };
