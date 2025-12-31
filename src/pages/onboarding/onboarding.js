/**
 * Bobby - Onboarding Script
 * Handles initial setup: language selection and API key
 */

import { TARGET_LANGUAGES, NATIVE_LANGUAGES } from '../../constants/languages.js';

(function() {
  'use strict';

  const elements = {
    form: document.getElementById('onboarding-form'),
    targetLanguage: document.getElementById('target-language'),
    nativeLanguage: document.getElementById('native-language'),
    apiKey: document.getElementById('api-key')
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

    // Auto-select if only one option
    if (NATIVE_LANGUAGES.length === 1) {
      elements.nativeLanguage.value = NATIVE_LANGUAGES[0].code;
    }
  }

  async function saveConfig(config) {
    await chrome.storage.local.set({ config });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const config = {
      targetLanguage: elements.targetLanguage.value,
      nativeLanguage: elements.nativeLanguage.value,
      chatgptApiKey: elements.apiKey.value,
      onboardingCompleted: true,
      createdAt: Date.now()
    };

    if (config.targetLanguage === config.nativeLanguage) {
      alert('Target and native language must be different');
      return;
    }

    await saveConfig(config);
    window.close();
  }

  function init() {
    populateLanguages();
    elements.form.addEventListener('submit', handleSubmit);
  }

  init();
})();
