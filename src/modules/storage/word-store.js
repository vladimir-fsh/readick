/**
 * Bobby - Word Store
 *
 * Central storage for all words the user is learning.
 * Uses Trie for fast text scanning + Map for O(1) data access.
 *
 * WORD DATA STRUCTURE:
 * {
 *   word: "Haus",                    // The word itself (lowercase key)
 *
 *   // === LEARNING STATUS ===
 *   points: 0,                       // 0-100, word is "learned" at 100
 *   interval: 0,                     // Current spaced repetition interval index
 *   lastUpdated: 1704067200000,      // Timestamp of last points change
 *   createdAt: 1704067200000,        // When word was first added
 *
 *   // === LINGUISTIC INFO (filled by ChatGPT) ===
 *   translation: "house",            // Translation to native language
 *   gender: "neutral",               // "masculine" | "feminine" | "neutral" | null
 *   number: "singular",              // "singular" | "plural" | null
 *   partOfSpeech: "noun",            // "noun" | "verb" | "adjective" | "adverb" | etc.
 *   article: "das",                  // For German: der/die/das
 *
 *   // === USER CONTENT ===
 *   contexts: [                      // Sentences where word was found
 *     {
 *       sentence: "Das Haus ist groß",
 *       source: "https://example.com/page",
 *       addedAt: 1704067200000
 *     }
 *   ],
 *   images: ["https://..."],         // User-added images
 *   similarWords: ["Gebäude"],       // Related words
 *   userHint: "My grandma's house",  // Custom user note
 *
 *   // === FLEXIBLE STORAGE ===
 *   meta: {}                         // Any additional data
 * }
 */

import { Trie } from './trie.js';

/**
 * Create a new word entry with default values
 * @param {string} word
 * @returns {Object}
 */
function createWordEntry(word) {
  const now = Date.now();
  return {
    word: word.toLowerCase(),

    // Learning
    points: 0,
    interval: 0,
    lastUpdated: now,
    createdAt: now,

    // Linguistic (null = not yet fetched)
    translation: null,
    gender: null,
    number: null,
    partOfSpeech: null,
    article: null,

    // User content
    contexts: [],
    images: [],
    similarWords: [],
    userHint: null,

    // Flexible
    meta: {}
  };
}

/**
 * Word Store - manages all learning words
 *
 * @example
 * const store = new WordStore();
 * await store.load();  // Load from Chrome storage
 *
 * store.addWord('haus');
 * store.addContext('haus', 'Das Haus ist groß', 'https://example.com');
 * store.updateTranslation('haus', { translation: 'house', gender: 'neutral' });
 *
 * const wordsOnPage = store.findWordsInText(pageText);
 * const stats = store.getStats();
 */
export class WordStore {
  constructor() {
    /**
     * Map for O(1) access to word data
     * Key: lowercase word, Value: word entry object
     * @type {Map<string, Object>}
     */
    this.words = new Map();

    /**
     * Trie for fast word detection in text
     * @type {Trie}
     */
    this.trie = new Trie();
  }

  // ============================================================
  // BASIC OPERATIONS
  // ============================================================

  /**
   * Add a new word to track
   *
   * @param {string} word - Word to add
   * @returns {Object} - The created word entry
   *
   * @example
   * store.addWord('Haus');  // Returns word entry with points=0
   */
  addWord(word) {
    const key = word.toLowerCase();

    if (this.words.has(key)) {
      return this.words.get(key); // Already exists
    }

    const entry = createWordEntry(word);
    this.words.set(key, entry);
    this.trie.insert(key);

    return entry;
  }

  /**
   * Get word data
   *
   * @param {string} word
   * @returns {Object|null} - Word entry or null if not found
   */
  getWord(word) {
    return this.words.get(word.toLowerCase()) || null;
  }

  /**
   * Check if word is being tracked
   *
   * @param {string} word
   * @returns {boolean}
   */
  hasWord(word) {
    return this.words.has(word.toLowerCase());
  }

  /**
   * Remove a word completely
   *
   * @param {string} word
   * @returns {boolean} - True if word was removed
   */
  removeWord(word) {
    const key = word.toLowerCase();
    if (!this.words.has(key)) return false;

    this.words.delete(key);
    this.trie.remove(key);
    return true;
  }

  /**
   * Get all words as array
   *
   * @returns {Object[]} - Array of word entries
   */
  getAllWords() {
    return Array.from(this.words.values());
  }

  // ============================================================
  // LEARNING STATUS
  // ============================================================

  /**
   * Update word points (for spaced repetition)
   *
   * @param {string} word
   * @param {number} delta - Points to add (positive) or subtract (negative)
   * @returns {Object|null} - Updated entry or null if not found
   *
   * @example
   * store.updatePoints('haus', 20);   // User knew the word: +20
   * store.updatePoints('haus', -40);  // User clicked it (forgot): -40
   */
  updatePoints(word, delta) {
    const entry = this.getWord(word);
    if (!entry) return null;

    entry.points = Math.max(0, Math.min(100, entry.points + delta));
    entry.lastUpdated = Date.now();

    return entry;
  }

  /**
   * Set spaced repetition interval
   *
   * @param {string} word
   * @param {number} interval - Interval index (0, 1, 2, ...)
   * @returns {Object|null}
   */
  setInterval(word, interval) {
    const entry = this.getWord(word);
    if (!entry) return null;

    entry.interval = Math.max(0, interval);
    entry.lastUpdated = Date.now();

    return entry;
  }

  /**
   * Check if word is fully learned (100 points)
   *
   * @param {string} word
   * @returns {boolean}
   */
  isLearned(word) {
    const entry = this.getWord(word);
    return entry ? entry.points >= 100 : false;
  }

  // ============================================================
  // LINGUISTIC INFO (from ChatGPT)
  // ============================================================

  /**
   * Update translation and linguistic info
   *
   * @param {string} word
   * @param {Object} info - Linguistic information
   * @param {string} [info.translation]
   * @param {string} [info.gender] - "masculine" | "feminine" | "neutral"
   * @param {string} [info.number] - "singular" | "plural"
   * @param {string} [info.partOfSpeech] - "noun" | "verb" | etc.
   * @param {string} [info.article] - "der" | "die" | "das"
   * @returns {Object|null}
   *
   * @example
   * store.updateTranslation('haus', {
   *   translation: 'house',
   *   gender: 'neutral',
   *   article: 'das',
   *   partOfSpeech: 'noun'
   * });
   */
  updateTranslation(word, info) {
    const entry = this.getWord(word);
    if (!entry) return null;

    if (info.translation !== undefined) entry.translation = info.translation;
    if (info.gender !== undefined) entry.gender = info.gender;
    if (info.number !== undefined) entry.number = info.number;
    if (info.partOfSpeech !== undefined) entry.partOfSpeech = info.partOfSpeech;
    if (info.article !== undefined) entry.article = info.article;

    return entry;
  }

  // ============================================================
  // USER CONTENT
  // ============================================================

  /**
   * Add a context sentence where the word was found
   *
   * @param {string} word
   * @param {string} sentence - The sentence containing the word
   * @param {string} [source] - URL where it was found
   * @returns {Object|null}
   *
   * @example
   * store.addContext('haus', 'Das Haus ist sehr groß', 'https://news.de/article');
   */
  addContext(word, sentence, source = null) {
    const entry = this.getWord(word);
    if (!entry) return null;

    // Avoid duplicates
    const exists = entry.contexts.some(c => c.sentence === sentence);
    if (!exists) {
      entry.contexts.push({
        sentence,
        source,
        addedAt: Date.now()
      });
    }

    return entry;
  }

  /**
   * Add an image URL
   *
   * @param {string} word
   * @param {string} imageUrl
   * @returns {Object|null}
   */
  addImage(word, imageUrl) {
    const entry = this.getWord(word);
    if (!entry) return null;

    if (!entry.images.includes(imageUrl)) {
      entry.images.push(imageUrl);
    }

    return entry;
  }

  /**
   * Add similar/related words
   *
   * @param {string} word
   * @param {string[]} similarWords
   * @returns {Object|null}
   */
  addSimilarWords(word, similarWords) {
    const entry = this.getWord(word);
    if (!entry) return null;

    similarWords.forEach(w => {
      const lower = w.toLowerCase();
      if (!entry.similarWords.includes(lower)) {
        entry.similarWords.push(lower);
      }
    });

    return entry;
  }

  /**
   * Set user's custom hint/note
   *
   * @param {string} word
   * @param {string} hint
   * @returns {Object|null}
   */
  setUserHint(word, hint) {
    const entry = this.getWord(word);
    if (!entry) return null;

    entry.userHint = hint;
    return entry;
  }

  /**
   * Set custom meta data
   *
   * @param {string} word
   * @param {string} key
   * @param {*} value
   * @returns {Object|null}
   */
  setMeta(word, key, value) {
    const entry = this.getWord(word);
    if (!entry) return null;

    entry.meta[key] = value;
    return entry;
  }

  // ============================================================
  // SEARCH & FILTER
  // ============================================================

  /**
   * Find all tracked words in a text
   * Uses Trie for fast detection
   *
   * @param {string} text - Text to search
   * @returns {Set<string>} - Found words (lowercase)
   *
   * @example
   * const found = store.findWordsInText(document.body.innerText);
   * // Set { 'haus', 'auto', 'buch' }
   */
  findWordsInText(text) {
    return this.trie.findWordsInText(text);
  }

  /**
   * Get words filtered by learning status
   *
   * @param {'learning'|'learned'|'all'} status
   * @returns {Object[]}
   *
   * @example
   * store.getWordsByStatus('learning');  // Words with points < 100
   * store.getWordsByStatus('learned');   // Words with points = 100
   */
  getWordsByStatus(status) {
    const all = this.getAllWords();

    switch (status) {
      case 'learning':
        return all.filter(w => w.points < 100);
      case 'learned':
        return all.filter(w => w.points >= 100);
      default:
        return all;
    }
  }

  /**
   * Get words without translation (need to fetch from ChatGPT)
   *
   * @returns {Object[]}
   */
  getWordsWithoutTranslation() {
    return this.getAllWords().filter(w => w.translation === null);
  }

  // ============================================================
  // STATISTICS
  // ============================================================

  /**
   * Get learning statistics
   *
   * @returns {Object}
   *
   * @example
   * store.getStats();
   * // {
   * //   total: 150,
   * //   learning: 120,
   * //   learned: 30,
   * //   withoutTranslation: 5
   * // }
   */
  getStats() {
    const all = this.getAllWords();
    const learning = all.filter(w => w.points < 100);
    const learned = all.filter(w => w.points >= 100);
    const withoutTranslation = all.filter(w => w.translation === null);

    return {
      total: all.length,
      learning: learning.length,
      learned: learned.length,
      withoutTranslation: withoutTranslation.length
    };
  }

  // ============================================================
  // PERSISTENCE (Chrome Storage)
  // ============================================================

  /**
   * Save all words to Chrome storage
   *
   * @returns {Promise<void>}
   */
  async save() {
    const data = this.getAllWords();
    await chrome.storage.local.set({ words: data });
  }

  /**
   * Load words from Chrome storage
   *
   * @returns {Promise<void>}
   */
  async load() {
    const result = await chrome.storage.local.get('words');
    const data = result.words || [];

    // Clear and rebuild
    this.words.clear();
    this.trie = new Trie();

    data.forEach(entry => {
      const key = entry.word.toLowerCase();
      this.words.set(key, entry);
      this.trie.insert(key);
    });
  }

  /**
   * Export all data (for backup)
   *
   * @returns {Object[]}
   */
  export() {
    return this.getAllWords();
  }

  /**
   * Import data (from backup)
   *
   * @param {Object[]} data
   */
  import(data) {
    data.forEach(entry => {
      const key = entry.word.toLowerCase();
      this.words.set(key, entry);
      this.trie.insert(key);
    });
  }
}

// Singleton instance for use across the extension
export const wordStore = new WordStore();
