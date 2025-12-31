/**
 * Bobby - Content Script
 *
 * Entry point. Uses dynamic import() for ES modules.
 */

(async function() {
  'use strict';

  const hostname = window.location.hostname;

  async function isSiteAllowed() {
    const result = await chrome.storage.local.get('allowedSites');
    const allowedSites = result.allowedSites || [];
    return allowedSites.includes(hostname);
  }

  async function getConfig() {
    const result = await chrome.storage.local.get('config');
    return result.config || {};
  }

  async function init() {
    const allowed = await isSiteAllowed();

    if (!allowed) {
      console.log('[Bobby] Site not allowed, skipping');
      return;
    }

    console.log('[Bobby] Site allowed, initializing...');

    const config = await getConfig();

    // Dynamic import modules
    const { detector } = await import(chrome.runtime.getURL('src/modules/detector/index.js'));
    const { wordClicker, injectStyles: injectClickerStyles } = await import(chrome.runtime.getURL('src/modules/word-clicker/index.js'));
    const { learningButton, injectStyles: injectButtonStyles } = await import(chrome.runtime.getURL('src/modules/learning-button/index.js'));
    const { wordCard, injectStyles: injectCardStyles } = await import(chrome.runtime.getURL('src/modules/card/index.js'));

    // Load site-specific selector if configured
    const result = await chrome.storage.local.get('siteSelectors');
    const selectors = result.siteSelectors || {};
    if (selectors[hostname]) {
      detector.setSelector(selectors[hostname]);
    }

    // Get content areas
    const areas = detector.getContentAreas();
    console.log(`[Bobby] Found ${areas.length} content areas`);

    // Expose for other modules
    window.__bobby = { detector, wordClicker, learningButton, wordCard };

    if (areas.length === 0) {
      console.log('[Bobby] No content areas found');
      return;
    }

    // Inject styles
    injectClickerStyles();
    injectCardStyles();

    // Handle word deletion from card
    wordCard.onDelete(async (word) => {
      try {
        await chrome.runtime.sendMessage({
          action: 'words:remove',
          payload: { word }
        });
        console.log(`[Bobby] Word removed: "${word}"`);

        // Remove highlight from word
        document.querySelectorAll('.bobby-word-clicked').forEach(el => {
          if (el.textContent.toLowerCase() === word.toLowerCase()) {
            el.classList.remove('bobby-word-clicked');
          }
        });
      } catch (err) {
        console.error('[Bobby] Failed to remove word:', err);
      }
    });

    // Show learning button if enabled (default: true)
    if (config.showLearningButton !== false) {
      injectButtonStyles();

      // Get word count for areas
      const getWordCount = async (area) => {
        const text = detector.getText(area);
        const response = await chrome.runtime.sendMessage({
          action: 'words:findInText',
          payload: { text }
        });
        const found = response.success ? response.data : [];
        return { total: found.length, learning: found.length };
      };

      learningButton.attach(areas, getWordCount);

      // When learning starts
      learningButton.onStart((area) => {
        console.log('[Bobby] Learning started');
        wordClicker.enable([area]);
      });

      // When learning finishes
      learningButton.onFinish(async (area) => {
        console.log('[Bobby] Learning finished');
        const clickedWords = wordClicker.getClickedWords();
        console.log('[Bobby] Clicked words:', Array.from(clickedWords));

        // Process session via background
        const text = detector.getText(area);
        const response = await chrome.runtime.sendMessage({
          action: 'words:findInText',
          payload: { text }
        });
        const wordsOnPage = response.success ? response.data : [];

        if (wordsOnPage.length > 0) {
          await chrome.runtime.sendMessage({
            action: 'repetition:processSession',
            payload: { wordsOnPage, clickedWords: Array.from(clickedWords) }
          });
        }

        wordClicker.disable();
        wordClicker.clearClickedWords();
      });

      console.log('[Bobby] Learning button attached');
    } else {
      // No learning button - enable word clicker directly
      wordClicker.enable(areas);
      console.log('[Bobby] Word clicker enabled (no learning button)');
    }

    // Handle word clicks - add to learning and show card
    wordClicker.onClick(async (word, element) => {
      console.log(`[Bobby] Word clicked: "${word}"`);

      try {
        const response = await chrome.runtime.sendMessage({
          action: 'words:add',
          payload: { word }
        });

        if (response.success) {
          console.log(`[Bobby] Word added:`, response.data);
          // Show card with word data (translation shows "Loading...")
          wordCard.show(response.data, element);

          // Request translation if not already translated
          if (!response.data.translation) {
            try {
              const translationResponse = await chrome.runtime.sendMessage({
                action: 'translation:translateAndSave',
                payload: { word }
              });

              if (wordCard.isVisible()) {
                if (translationResponse.success) {
                  wordCard.update(translationResponse.data);
                } else {
                  wordCard.update({ ...response.data, translation: `Error: ${translationResponse.error}` });
                }
              }
            } catch (translationErr) {
              console.error('[Bobby] Translation failed:', translationErr);
              if (wordCard.isVisible()) {
                wordCard.update({ ...response.data, translation: 'Translation failed' });
              }
            }
          }
        }
      } catch (err) {
        console.error('[Bobby] Failed to add word:', err);
      }
    });
  }

  init();
})();
