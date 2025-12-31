/**
 * Bobby - Settings Script
 * Manage languages, API key, and allowed sites
 */

import { TARGET_LANGUAGES, NATIVE_LANGUAGES } from '../../constants/languages.js';

(function() {
  'use strict';

  const elements = {
    form: document.getElementById('settings-form'),
    targetLanguage: document.getElementById('target-language'),
    nativeLanguage: document.getElementById('native-language'),
    apiKey: document.getElementById('api-key'),
    showLearningButton: document.getElementById('show-learning-button'),
    sitesList: document.getElementById('sites-list'),
    btnResetOnboarding: document.getElementById('btn-reset-onboarding')
  };

  function populateLanguages() {
    TARGET_LANGUAGES.forEach(lang => {
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = lang.name;
      elements.targetLanguage.appendChild(option);
    });

    NATIVE_LANGUAGES.forEach(lang => {
      const option = document.createElement('option');
      option.value = lang.code;
      option.textContent = lang.name;
      elements.nativeLanguage.appendChild(option);
    });
  }

  async function loadConfig() {
    const result = await chrome.storage.local.get(['config', 'allowedSites']);
    const config = result.config || {};
    const allowedSites = result.allowedSites || [];

    if (config.targetLanguage) {
      elements.targetLanguage.value = config.targetLanguage;
    }
    if (config.nativeLanguage) {
      elements.nativeLanguage.value = config.nativeLanguage;
    }

    // Default to true if not set
    elements.showLearningButton.checked = config.showLearningButton !== false;

    renderSitesList(allowedSites);
  }

  function renderSitesList(sites) {
    elements.sitesList.innerHTML = '';

    if (sites.length === 0) {
      const li = document.createElement('li');
      li.className = 'text-gray-400 italic text-center py-3 bg-gray-50 rounded-md';
      li.textContent = 'No sites added yet';
      elements.sitesList.appendChild(li);
      return;
    }

    sites.forEach(site => {
      const li = document.createElement('li');
      li.className = 'flex justify-between items-center p-3 bg-gray-50 rounded-md mb-2';

      const span = document.createElement('span');
      span.className = 'text-sm';
      span.textContent = site;

      const btn = document.createElement('button');
      btn.className = 'text-red-600 text-xs hover:underline';
      btn.textContent = 'Remove';
      btn.type = 'button';
      btn.addEventListener('click', () => removeSite(site));

      li.appendChild(span);
      li.appendChild(btn);
      elements.sitesList.appendChild(li);
    });
  }

  async function removeSite(hostname) {
    const result = await chrome.storage.local.get('allowedSites');
    const allowedSites = result.allowedSites || [];
    const index = allowedSites.indexOf(hostname);

    if (index > -1) {
      allowedSites.splice(index, 1);
      await chrome.storage.local.set({ allowedSites });
      renderSitesList(allowedSites);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const result = await chrome.storage.local.get('config');
    const currentConfig = result.config || {};

    const newConfig = {
      ...currentConfig,
      targetLanguage: elements.targetLanguage.value,
      nativeLanguage: elements.nativeLanguage.value,
      showLearningButton: elements.showLearningButton.checked,
      updatedAt: Date.now()
    };

    if (elements.apiKey.value.trim()) {
      newConfig.chatgptApiKey = elements.apiKey.value.trim();
    }

    if (newConfig.targetLanguage === newConfig.nativeLanguage) {
      alert('Target and native language must be different');
      return;
    }

    await chrome.storage.local.set({ config: newConfig });
    alert('Settings saved!');
  }

  async function resetOnboarding() {
    if (!confirm('Reset onboarding? This will clear your config.')) return;

    await chrome.storage.local.remove('config');
    chrome.tabs.create({ url: chrome.runtime.getURL('src/pages/onboarding/onboarding.html') });
    window.close();
  }

  function init() {
    populateLanguages();
    loadConfig();
    elements.form.addEventListener('submit', handleSubmit);
    elements.btnResetOnboarding.addEventListener('click', resetOnboarding);
  }

  init();
})();
