/**
 * Bobby - Word Card
 *
 * Shows popup card with word information when clicked.
 *
 * USAGE:
 * ```js
 * import { wordCard } from './card.js';
 *
 * wordCard.show(wordData, targetElement);
 * wordCard.hide();
 * ```
 */

import { CARD_CONFIG } from '../../constants/card.js';

class WordCard {
  constructor() {
    this.card = null;
    this.currentWord = null;
  }

  /**
   * Show card for a word
   * @param {Object} wordData - Word entry from storage
   * @param {HTMLElement} target - Element that was clicked
   */
  show(wordData, target) {
    this.currentWord = wordData;

    // If card exists, just update content and move
    if (this.card) {
      this.card.innerHTML = this._renderContent(wordData);
      this._positionCard(target);
      return;
    }

    // Create card
    this.card = document.createElement('div');
    this.card.className = CARD_CONFIG.CONTAINER_CLASS;
    this.card.innerHTML = this._renderContent(wordData);

    // Position card near target
    document.body.appendChild(this.card);

    this._positionCard(target);

    // Animate in
    requestAnimationFrame(() => {
      this.card.classList.add('visible');
    });

    // Close on click outside (but not on words)
    this._clickOutsideHandler = (e) => {
      if (this.card && !this.card.contains(e.target) && !e.target.classList.contains('bobby-word')) {
        this.hide();
      }
    };
    setTimeout(() => {
      document.addEventListener('click', this._clickOutsideHandler);
    }, 10);

    // Close on escape
    this._escHandler = (e) => {
      if (e.key === 'Escape') this.hide();
    };
    document.addEventListener('keydown', this._escHandler);
  }

  /**
   * Hide card
   */
  hide() {
    if (this.card) {
      this.card.classList.remove('visible');

      setTimeout(() => {
        this.card?.remove();
        this.card = null;
      }, 200);
    }

    if (this._escHandler) {
      document.removeEventListener('keydown', this._escHandler);
      this._escHandler = null;
    }

    if (this._clickOutsideHandler) {
      document.removeEventListener('click', this._clickOutsideHandler);
      this._clickOutsideHandler = null;
    }

    this.currentWord = null;
  }

  /**
   * Check if card is visible
   */
  isVisible() {
    return this.card !== null;
  }

  /**
   * Update card with new word data (e.g., after translation)
   * @param {Object} wordData - Updated word entry
   */
  update(wordData) {
    if (!this.card) return;

    this.currentWord = wordData;
    this.card.innerHTML = this._renderContent(wordData);
  }

  /**
   * Render card content
   * @private
   */
  _renderContent(word) {
    const translation = word.translation || 'Loading...';
    const gender = word.gender ? this._formatGender(word.gender) : '';
    const article = word.article || '';
    const partOfSpeech = word.partOfSpeech || '';
    const hint = word.userHint || '';

    const tags = [article, gender, partOfSpeech].filter(Boolean);

    return `
      <div class="bobby-card-word">${word.word}</div>
      <div class="bobby-card-translation">${translation}</div>
      ${hint ? `<div class="bobby-card-hint">${hint}</div>` : ''}
      ${tags.length ? `<div class="bobby-card-tags">${tags.map(t => `<span class="bobby-card-tag">${t}</span>`).join('')}</div>` : ''}
    `;
  }

  /**
   * Format gender for display
   * @private
   */
  _formatGender(gender) {
    const map = {
      masculine: 'm',
      feminine: 'f',
      neutral: 'n'
    };
    return map[gender] || gender;
  }

  /**
   * Position card near target element
   * @private
   */
  _positionCard(target) {
    const rect = target.getBoundingClientRect();
    const cardRect = this.card.getBoundingClientRect();

    let top = rect.bottom + 8;
    let left = rect.left;

    // Keep within viewport
    if (left + cardRect.width > window.innerWidth - 16) {
      left = window.innerWidth - cardRect.width - 16;
    }
    if (left < 16) left = 16;

    if (top + cardRect.height > window.innerHeight - 16) {
      top = rect.top - cardRect.height - 8;
    }

    this.card.style.top = `${top + window.scrollY}px`;
    this.card.style.left = `${left}px`;
  }
}

// Singleton
export const wordCard = new WordCard();
export { WordCard };
