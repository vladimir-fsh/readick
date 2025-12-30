/**
 * Bobby - Learning Button Styles
 */

import { BUTTON_CONFIG } from '../../constants/learning-button.js';

export const LEARNING_BUTTON_STYLES = `
  .${BUTTON_CONFIG.CONTAINER_CLASS} {
    position: absolute;
    top: 8px;
    left: -40px;
    z-index: 9999;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 4px;

    background: #2563eb;
    color: white;
    border-radius: 50%;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    transition: all 0.3s ease;
  }

  .${BUTTON_CONFIG.CONTAINER_CLASS}:hover {
    background: #1d4ed8;
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }

  .${BUTTON_CONFIG.CONTAINER_CLASS}.bobby-btn-hiding {
    opacity: 0;
    transform: scale(0.5);
  }

  .bobby-btn-count {
    font-size: 14px;
    font-weight: 600;
    line-height: 1;
  }

  .bobby-btn-text {
    font-size: 7px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    opacity: 0.9;
  }
`;

/**
 * Inject styles into page
 */
export function injectStyles() {
  const existing = document.getElementById('bobby-learning-button-styles');
  if (existing) return existing;

  const style = document.createElement('style');
  style.id = 'bobby-learning-button-styles';
  style.textContent = LEARNING_BUTTON_STYLES;
  document.head.appendChild(style);
  return style;
}

/**
 * Remove injected styles
 */
export function removeStyles() {
  const style = document.getElementById('bobby-learning-button-styles');
  if (style) style.remove();
}
