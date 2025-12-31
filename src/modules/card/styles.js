/**
 * Bobby - Word Card Styles
 */

import { CARD_CONFIG } from '../../constants/card.js';

export const CARD_STYLES = `
  .${CARD_CONFIG.CONTAINER_CLASS} {
    position: absolute;
    z-index: 99999;
    width: 280px;
    padding: 16px;

    background: white;
    border-radius: 12px;
    border: 1px solid #e5e7eb;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 10px 20px -5px rgba(0, 0, 0, 0.15);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

    opacity: 0;
    transform: translateY(-8px);
    transition: opacity 0.2s ease, transform 0.2s ease, top 0.2s ease, left 0.2s ease;
  }

  .${CARD_CONFIG.CONTAINER_CLASS}.visible {
    opacity: 1;
    transform: translateY(0);
  }

  .bobby-card-delete {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 24px;
    height: 24px;
    border: none;
    background: none;
    color: #9ca3af;
    cursor: pointer;
    border-radius: 4px;
    transition: all 0.15s ease;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .bobby-card-delete:hover {
    background: #fee2e2;
    color: #dc2626;
  }

  .bobby-card-loading {
    display: flex;
    justify-content: center;
    padding: 8px 0;
  }

  .bobby-card-spinner {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 2px solid #e5e7eb;
    border-top-color: #3b82f6;
    border-radius: 50%;
    animation: bobby-spin 0.8s linear infinite;
  }

  @keyframes bobby-spin {
    to { transform: rotate(360deg); }
  }

  .bobby-card-translation {
    font-size: 18px;
    color: #1f2937;
    margin-bottom: 12px;
    line-height: 1.4;
  }

  .bobby-card-hint {
    font-size: 13px;
    color: #6b7280;
    background: #fef3c7;
    padding: 8px 10px;
    border-radius: 6px;
    margin-bottom: 12px;
    border-left: 3px solid #f59e0b;
  }

  .bobby-card-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .bobby-card-tag {
    font-size: 11px;
    color: #6b7280;
    background: #f3f4f6;
    padding: 3px 8px;
    border-radius: 4px;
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
