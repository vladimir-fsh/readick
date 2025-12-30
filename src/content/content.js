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

  async function init() {
    const allowed = await isSiteAllowed();

    if (!allowed) {
      console.log('[Bobby] Site not allowed, skipping');
      return;
    }

    console.log('[Bobby] Site allowed, initializing...');

    // Dynamic import modules
    const { detector } = await import(chrome.runtime.getURL('src/modules/detector/index.js'));
    const { wordClicker, injectStyles } = await import(chrome.runtime.getURL('src/modules/word-clicker/index.js'));

    // Load site-specific selector if configured
    const result = await chrome.storage.local.get('siteSelectors');
    const selectors = result.siteSelectors || {};
    if (selectors[hostname]) {
      detector.setSelector(selectors[hostname]);
    }

    // Get content areas
    const areas = detector.getContentAreas();
    console.log(`[Bobby] Found ${areas.length} content areas`);

    if (areas.length === 0) {
      console.log('[Bobby] No content areas found, waiting for learning button');
      // Expose for other modules
      window.__bobby = { detector, wordClicker };
      return;
    }

    // Inject styles and enable word clicking
    injectStyles();
    wordClicker.enable(areas);

    // Handle word clicks
    wordClicker.onClick(async (word, element) => {
      console.log(`[Bobby] Word clicked: "${word}"`);

      // Add word to learning via background
      try {
        const response = await chrome.runtime.sendMessage({
          action: 'words:add',
          payload: { word }
        });

        if (response.success) {
          console.log(`[Bobby] Word added:`, response.data);
        }
      } catch (err) {
        console.error('[Bobby] Failed to add word:', err);
      }
    });

    // Expose for other modules
    window.__bobby = { detector, wordClicker };

    console.log('[Bobby] Word clicker enabled');
  }

  init();
})();
