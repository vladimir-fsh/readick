---
name: Language Learning Extension
overview: Build a modular Chrome extension for learning foreign language words using spaced repetition. The extension will detect text on user-approved sites, allow word selection, show translations via ChatGPT, and track learning progress with a configurable interval system.
todos:
  - id: project-setup
    content: Create manifest.json, folder structure, and base extension files
    status: completed
  - id: storage-module
    content: Build Word Store API with Trie + Map structure for fast lookups (5k words)
    status: completed
  - id: repetition-module
    content: Implement spaced repetition engine with configurable intervals
    status: completed
  - id: onboarding-module
    content: Create onboarding page for language selection and ChatGPT API key input
    status: pending
  - id: site-permissions
    content: Build popup with site approval button and permission management
    status: pending
    dependencies:
      - onboarding-module
  - id: detector-module
    content: Create content detector using hardcoded className
    status: completed
    dependencies:
      - site-permissions
  - id: learning-button
    content: Add floating button near detected divs showing unlearned word count
    status: completed
    dependencies:
      - detector-module
      - storage-module
  - id: word-clicker
    content: Implement word clicking/highlighting in detected content areas
    status: completed
    dependencies:
      - detector-module
  - id: translation-module
    content: Build ChatGPT translation service in background worker
    status: pending
    dependencies:
      - onboarding-module
  - id: card-module
    content: Create word card popup with translation display
    status: pending
    dependencies:
      - word-clicker
      - translation-module
  - id: settings-page
    content: Build settings page for language and config changes
    status: pending
    dependencies:
      - onboarding-module
---

# Language Learning Chrome Extension

## Architecture Overview

```mermaid
graph TB
    subgraph ContentScripts [Content Scripts]
        Detector[Detector Module]
        WordClicker[Word Clicker Module]
        LearningButton[Learning Button Module]
        CardPopup[Card Popup Module]
    end
    
    subgraph BackgroundService [Background Service Worker]
        MessageRouter[Message Router]
        TranslationAPI[Translation Module]
        RepetitionEngine[Repetition Engine]
        WordStore[Word Store API]
    end
    
    subgraph Pages [Extension Pages]
        Onboarding[Onboarding Page]
        Settings[Settings Page]
        Popup[Popup Page]
    end
    
    subgraph Storage [Chrome Storage Local]
        WordsDB[Words Trie + Map]
        ConfigDB[Config/Settings]
        SitesDB[Allowed Sites]
    end
    
    Detector --> MessageRouter
    WordClicker --> MessageRouter
    LearningButton --> MessageRouter
    CardPopup --> MessageRouter
    
    MessageRouter --> TranslationAPI
    MessageRouter --> RepetitionEngine
    MessageRouter --> WordStore
    
    WordStore --> WordsDB
    RepetitionEngine --> ConfigDB
    Onboarding --> ConfigDB
    Settings --> ConfigDB

```