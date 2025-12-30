/**
 * Bobby - Storage Module
 *
 * Public API for word storage.
 * Import this in other modules to access the word store.
 *
 * @example
 * import { wordStore } from '../storage/index.js';
 *
 * await wordStore.load();
 * wordStore.addWord('haus');
 * await wordStore.save();
 */

export { Trie } from './trie.js';
export { WordStore, wordStore } from './word-store.js';
