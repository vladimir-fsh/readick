/**
 * Bobby - Word Card Styles
 */

import { CARD_CONFIG } from '../../constants/card.js';

export const CARD_STYLES = `
  .${CARD_CONFIG.OVERLAY_CLASS} {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.3);
    z-index: 99998;
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  .${CARD_CONFIG.OVERLAY_CLASS}.visible {
    opacity: 1;
  }

  .${CARD_CONFIG.CONTAINER_CLASS} {
    position: absolute;
    z-index: 99999;
    width: 280px;
    padding: 16px;

    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

    opacity: 0;
    transform: translateY(-8px);
    transition: opacity 0.2s ease, transform 0.2s ease;
  }

  .${CARD_CONFIG.CONTAINER_CLASS}.visible {
    opacity: 1;
    transform: translateY(0);
  }

  .bobby-card-header {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 12px;
  }

  .bobby-card-word {
    font-size: 20px;
    font-weight: 600;
    color: #1f2937;
  }

  .bobby-card-gender {
    font-size: 12px;
    color: #6b7280;
    background: #f3f4f6;
    padding: 2px 6px;
    border-radius: 4px;
  }

  .bobby-card-pos {
    font-size: 11px;
    color: #9ca3af;
    font-style: italic;
  }

  .bobby-card-translation {
    font-size: 16px;
    color: #374151;
    margin-bottom: 12px;
    line-height: 1.4;
  }

  .bobby-card-hint {
    font-size: 13px;
    color: #6b7280;
    background: #fef3c7;
    padding: 8px 10px;
    border-radius: 6px;
    border-left: 3px solid #f59e0b;
  }
`;

/**
 * Inject styles into page
 */
export function injectStyles() {
  const existing = document.getElementById('bobby-card-styles');
  if (existing) return existing;

  const style = document.createElement('style');
  style.id = 'bobby-card-styles';
  style.textContent = CARD_STYLES;
  document.head.appendChild(style);
  return style;
}

/**
 * Remove injected styles
 */
export function removeStyles() {
  const style = document.getElementById('bobby-card-styles');
  if (style) style.remove();
}
