/**
 * Bobby - Content Script
 * Entry point for content scripts, loads modules based on site permissions
 */

(async function() {
  'use strict';

  /**
   * Check if current site is allowed
   */
  async function isSiteAllowed() {
    const hostname = window.location.hostname;
    const result = await chrome.storage.local.get('allowedSites');
    const allowedSites = result.allowedSites || [];
    return allowedSites.includes(hostname);
  }

  /**
   * Initialize content scripts for allowed sites
   */
  async function init() {
    const allowed = await isSiteAllowed();

    if (!allowed) {
      console.log('[Bobby] Site not allowed, skipping initialization');
      return;
    }

    console.log('[Bobby] Site allowed, initializing modules...');

    // Modules will be loaded here as we build them
    // - Detector module
    // - Learning button module
    // - Word clicker module
    // - Card module
  }

  init();
})();
