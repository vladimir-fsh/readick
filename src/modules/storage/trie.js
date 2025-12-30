/**
 * Bobby - Trie Data Structure
 *
 * WHY TRIE?
 * When user views a page with 1000 words, we need to quickly find which ones
 * are in our learning list. Trie allows O(m) lookup where m = word length,
 * regardless of how many words we're tracking (5k+).
 *
 * HOW IT WORKS:
 * Trie stores words as a tree where each node is a letter.
 * Example with words "cat", "car", "card":
 *
 *        (root)
 *           |
 *           c
 *           |
 *           a
 *          / \
 *         t   r  ← "car" ends here (isEndOfWord=true)
 *             |
 *             d  ← "card" ends here
 *
 * To check if "car" exists: traverse c→a→r, check isEndOfWord=true ✓
 */

/**
 * Single node in the Trie tree
 */
class TrieNode {
  constructor() {
    /** @type {Map<string, TrieNode>} - Child nodes keyed by character */
    this.children = new Map();

    /** @type {boolean} - True if a word ends at this node */
    this.isEndOfWord = false;
  }
}

/**
 * Trie (prefix tree) for fast word lookup
 *
 * @example
 * const trie = new Trie();
 * trie.insert('hello');
 * trie.insert('help');
 * trie.has('hello');  // true
 * trie.has('hel');    // false (not a complete word)
 * trie.findWordsInText('I need help with hello world');  // Set {'help', 'hello'}
 */
export class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  /**
   * Add a word to the trie
   * Time: O(m) where m = word length
   *
   * @param {string} word - Word to insert
   */
  insert(word) {
    let node = this.root;
    const normalized = word.toLowerCase();

    // Walk through each character, creating nodes as needed
    for (const char of normalized) {
      if (!node.children.has(char)) {
        node.children.set(char, new TrieNode());
      }
      node = node.children.get(char);
    }

    // Mark the last node as end of word
    node.isEndOfWord = true;
  }

  /**
   * Remove a word from the trie
   * Time: O(m) where m = word length
   *
   * @param {string} word - Word to remove
   */
  remove(word) {
    this._removeHelper(this.root, word.toLowerCase(), 0);
  }

  /**
   * Recursive helper for remove - cleans up empty nodes
   * @private
   */
  _removeHelper(node, word, index) {
    // Base case: reached end of word
    if (index === word.length) {
      if (!node.isEndOfWord) return false; // Word doesn't exist
      node.isEndOfWord = false;
      return node.children.size === 0; // Delete node if no children
    }

    const char = word[index];
    const child = node.children.get(char);
    if (!child) return false; // Word doesn't exist

    const shouldDelete = this._removeHelper(child, word, index + 1);

    if (shouldDelete) {
      node.children.delete(char);
      return node.children.size === 0 && !node.isEndOfWord;
    }
    return false;
  }

  /**
   * Check if a word exists in the trie
   * Time: O(m) where m = word length
   *
   * @param {string} word - Word to check
   * @returns {boolean}
   */
  has(word) {
    const node = this._findNode(word.toLowerCase());
    return node !== null && node.isEndOfWord;
  }

  /**
   * Find all tracked words that appear in a text
   *
   * USE CASE: Page has 1000 words, we have 5000 tracked words.
   * This efficiently finds which tracked words appear on the page.
   *
   * Time: O(n * m) where n = text length, m = avg word length
   * Much faster than checking each of 5000 words against text!
   *
   * @param {string} text - Text to search in
   * @returns {Set<string>} - Set of found words (lowercase)
   *
   * @example
   * trie.insert('haus');
   * trie.insert('auto');
   * trie.findWordsInText('Das Haus ist groß');  // Set {'haus'}
   */
  findWordsInText(text) {
    const found = new Set();
    const normalized = text.toLowerCase();
    const len = normalized.length;

    // Try to match a word starting at each position
    for (let i = 0; i < len; i++) {
      // Skip non-letters (spaces, punctuation, etc.)
      if (!this._isLetter(normalized[i])) continue;

      // Try to match the longest word starting here
      let node = this.root;
      let j = i;

      while (j < len && node) {
        const char = normalized[j];
        if (!this._isLetter(char)) break; // Word boundary

        node = node.children.get(char);

        if (node && node.isEndOfWord) {
          // Found a complete word - but make sure it's not part of a larger word
          // e.g., don't match "car" in "card"
          const nextChar = normalized[j + 1];
          if (!nextChar || !this._isLetter(nextChar)) {
            found.add(normalized.substring(i, j + 1));
          }
        }
        j++;
      }
    }
    return found;
  }

  /**
   * Navigate to the node for a given word
   * @private
   */
  _findNode(word) {
    let node = this.root;
    for (const char of word) {
      if (!node.children.has(char)) return null;
      node = node.children.get(char);
    }
    return node;
  }

  /**
   * Check if character is a letter (supports Unicode: ä, ö, ü, etc.)
   * @private
   */
  _isLetter(char) {
    return /\p{L}/u.test(char);
  }

  /**
   * Export all words as array (for saving to storage)
   * @returns {string[]}
   */
  serialize() {
    const words = [];
    this._collect(this.root, '', words);
    return words;
  }

  /**
   * Recursively collect all words
   * @private
   */
  _collect(node, prefix, words) {
    if (node.isEndOfWord) words.push(prefix);
    for (const [char, child] of node.children) {
      this._collect(child, prefix + char, words);
    }
  }

  /**
   * Load words from array (from storage)
   * @param {string[]} words
   */
  load(words) {
    this.root = new TrieNode();
    words.forEach(w => this.insert(w));
  }
}
