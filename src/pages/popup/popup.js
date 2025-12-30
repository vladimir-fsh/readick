/**
 * Bobby - Popup Script
 * Handles site permissions and displays stats
 */

(async function() {
  'use strict';

  const elements = {
    notConfigured: document.getElementById('not-configured'),
    siteControl: document.getElementById('site-control'),
    stats: document.getElementById('stats'),
    btnOnboarding: document.getElementById('btn-onboarding'),
    btnToggleSite: document.getElementById('btn-toggle-site'),
    btnSettings: document.getElementById('btn-settings'),
    currentSite: document.getElementById('current-site'),
    wordsLearning: document.getElementById('words-learning'),
    wordsLearned: document.getElementById('words-learned')
  };

  let currentHostname = '';

  async function isOnboardingComplete() {
    const result = await chrome.storage.local.get('config');
    return !!(result.config && result.config.targetLanguage && result.config.nativeLanguage);
  }

  async function getAllowedSites() {
    const result = await chrome.storage.local.get('allowedSites');
    return result.allowedSites || [];
  }

  async function isSiteAllowed(hostname) {
    const allowedSites = await getAllowedSites();
    return allowedSites.includes(hostname);
  }

  async function addSite(hostname) {
    const allowedSites = await getAllowedSites();
    if (!allowedSites.includes(hostname)) {
      allowedSites.push(hostname);
      await chrome.storage.local.set({ allowedSites });
    }
  }

  async function removeSite(hostname) {
    const allowedSites = await getAllowedSites();
    const index = allowedSites.indexOf(hostname);
    if (index > -1) {
      allowedSites.splice(index, 1);
      await chrome.storage.local.set({ allowedSites });
    }
  }

  async function updateSiteButton() {
    const allowed = await isSiteAllowed(currentHostname);

    if (allowed) {
      elements.btnToggleSite.textContent = 'Disable on this site';
      elements.btnToggleSite.className = 'w-full py-2.5 px-4 bg-red-100 hover:bg-red-200 text-red-600 font-medium rounded-md transition-colors';
    } else {
      elements.btnToggleSite.textContent = 'Enable on this site';
      elements.btnToggleSite.className = 'w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md transition-colors';
    }
  }

  async function init() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      try {
        const url = new URL(tab.url);
        currentHostname = url.hostname;
        elements.currentSite.textContent = currentHostname;
      } catch (e) {
        elements.currentSite.textContent = 'Invalid URL';
      }
    }

    const configured = await isOnboardingComplete();

    if (!configured) {
      elements.notConfigured.classList.remove('hidden');
    } else {
      elements.siteControl.classList.remove('hidden');
      elements.stats.classList.remove('hidden');
      await updateSiteButton();

      // Load real stats from word store
      try {
        const response = await chrome.runtime.sendMessage({ action: 'words:getStats', payload: {} });
        if (response.success) {
          elements.wordsLearning.textContent = response.data.learning;
          elements.wordsLearned.textContent = response.data.learned;
        }
      } catch (e) {
        console.error('[Bobby] Failed to load stats:', e);
        elements.wordsLearning.textContent = '0';
        elements.wordsLearned.textContent = '0';
      }
    }

    elements.btnOnboarding.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('src/pages/onboarding/onboarding.html') });
      window.close();
    });

    elements.btnToggleSite.addEventListener('click', async () => {
      const allowed = await isSiteAllowed(currentHostname);

      if (allowed) {
        await removeSite(currentHostname);
      } else {
        await addSite(currentHostname);
      }

      await updateSiteButton();

      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        chrome.tabs.reload(tab.id);
      }
    });

    elements.btnSettings.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('src/pages/settings/settings.html') });
      window.close();
    });
  }

  init();
})();
