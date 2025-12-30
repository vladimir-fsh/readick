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

    // Dynamic import for ES modules
    const { detector } = await import(chrome.runtime.getURL('src/modules/detector/index.js'));

    // Load site-specific selector if configured
    const result = await chrome.storage.local.get('siteSelectors');
    const selectors = result.siteSelectors || {};
    if (selectors[hostname]) {
      detector.setSelector(selectors[hostname]);
    }

    // Check for content areas
    const areas = detector.getContentAreas();
    console.log(`[Bobby] Found ${areas.length} content areas with selector: ${detector.getSelector()}`);

    // Expose for other modules
    window.__bobby = { detector };

    // TODO: Initialize other modules
    // - Learning button
    // - Word clicker
    // - Card popup
  }

  init();
})();
