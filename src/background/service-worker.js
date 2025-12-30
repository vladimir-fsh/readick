/**
 * Bobby - Background Service Worker
 * Central message router for all extension modules
 */

// Message handler registry
const messageHandlers = new Map();

/**
 * Register a message handler for a specific action
 * @param {string} action - The action name
 * @param {Function} handler - The handler function
 */
export function registerHandler(action, handler) {
  messageHandlers.set(action, handler);
}

/**
 * Main message listener
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { action, payload } = message;

  const handler = messageHandlers.get(action);
  if (handler) {
    // Handle async responses
    const result = handler(payload, sender);
    if (result instanceof Promise) {
      result.then(sendResponse).catch(err => sendResponse({ error: err.message }));
      return true; // Keep channel open for async response
    }
    sendResponse(result);
  } else {
    console.warn(`[Bobby] No handler registered for action: ${action}`);
    sendResponse({ error: `Unknown action: ${action}` });
  }

  return false;
});

console.log('[Bobby] Service worker initialized');
