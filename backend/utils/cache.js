/**
 * Lightweight bounded in-memory TTL cache for expensive aggregate analytics.
 * Automatically disabled in automated test runs unless explicitly enabled so
 * tests mutating MySQL directly always observe fresh database state.
 */
const store = new Map();
const MAX_ENTRIES = 500;

const isEnabled = () => {
  if (process.env.DISABLE_ANALYTICS_CACHE === 'true') return false;
  if (process.env.ENABLE_ANALYTICS_CACHE === 'true') return true;
  return process.env.NODE_ENV !== 'test';
};

const getCached = (key) => {
  if (!isEnabled()) return null;
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
};

const setCached = (key, value, ttlMs = 15000) => {
  if (!isEnabled()) return;
  if (store.size >= MAX_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
};

const invalidateCachePrefix = (prefix = '') => {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
};

const clearAnalyticsCache = () => {
  store.clear();
};

module.exports = {
  getCached,
  setCached,
  invalidateCachePrefix,
  clearAnalyticsCache,
};
