/**
 * localStorage-based storage adapter
 * Mimics the window.storage API used in the Claude artifact version
 * so the main App code works without modification.
 */

const PREFIX = 'hyundai_sales_';

export const storage = {
  async get(key) {
    try {
      const value = localStorage.getItem(PREFIX + key);
      if (value === null) throw new Error('not found');
      return { key, value, shared: false };
    } catch (e) {
      throw e;
    }
  },

  async set(key, value, shared = false) {
    try {
      localStorage.setItem(PREFIX + key, value);
      return { key, value, shared };
    } catch (e) {
      // Storage quota exceeded — try to free space
      console.error('Storage full:', e);
      return null;
    }
  },

  async delete(key, shared = false) {
    try {
      localStorage.removeItem(PREFIX + key);
      return { key, deleted: true, shared };
    } catch (e) {
      return null;
    }
  },

  async list(prefix = '', shared = false) {
    try {
      const fullPrefix = PREFIX + prefix;
      const keys = Object.keys(localStorage)
        .filter(k => k.startsWith(fullPrefix))
        .map(k => k.slice(PREFIX.length));
      return { keys, prefix, shared };
    } catch (e) {
      return { keys: [], prefix, shared };
    }
  }
};

// Install globally so App.js can use window.storage without changes
if (typeof window !== 'undefined') {
  window.storage = storage;
}
