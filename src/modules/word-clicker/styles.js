/**
 * Bobby - Word Clicker Styles
 *
 * Injected into page when word clicker is enabled.
 */

import { CLICKER_CONFIG } from '../../constants/word-clicker.js';

export const WORD_CLICKER_STYLES = `
  /* Active content area */
  .${CLICKER_CONFIG.ACTIVE_CLASS} {
    cursor: pointer;
  }

  /* Clickable word */
  .${CLICKER_CONFIG.WORD_CLASS} {
    cursor: pointer;
    border-radius: 2px;
    transition: background-color 0.15s;
  }

  .${CLICKER_CONFIG.WORD_CLASS}:hover {
    background-color: rgba(37, 99, 235, 0.1);
  }

  /* Clicked word (user doesn't know it) */
  .${CLICKER_CONFIG.CLICKED_CLASS} {
    background-color: rgba(239, 68, 68, 0.2);
    border-bottom: 2px solid #ef4444;
  }

  .${CLICKER_CONFIG.CLICKED_CLASS}:hover {
    background-color: rgba(239, 68, 68, 0.3);
  }
`;

/**
 * Inject styles into page
 * @returns {HTMLStyleElement}
 */
export function injectStyles() {
  const existing = document.getElementById('bobby-word-clicker-styles');
  if (existing) return existing;

  const style = document.createElement('style');
  style.id = 'bobby-word-clicker-styles';
  style.textContent = WORD_CLICKER_STYLES;
  document.head.appendChild(style);
  return style;
}

/**
 * Remove injected styles
 */
export function removeStyles() {
  const style = document.getElementById('bobby-word-clicker-styles');
  if (style) style.remove();
}
