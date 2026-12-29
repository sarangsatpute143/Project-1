/**
 * In-Memory TTL Cache
 * Clean, lightweight cache for high-throughput endpoints (products, categories)
 * with zero external dependencies.
 */
class MemoryCache {
  constructor() {
    this.store = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  set(key, value, ttlSeconds = 60) {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.store.set(key, { value, expiresAt });
  }

  get(key) {
    const record = this.store.get(key);
    if (!record) {
      this.misses++;
      return null;
    }

    if (Date.now() > record.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }

    this.hits++;
    return record.value;
  }

  del(key) {
    this.store.delete(key);
  }

  /**
   * Invalidates all keys starting with a given prefix, e.g., 'products:'
   */
  delPrefix(prefix) {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  flush() {
    this.store.clear();
  }

  getStats() {
    // Purge expired keys for accurate size
    const now = Date.now();
    for (const [key, record] of this.store.entries()) {
      if (now > record.expiresAt) {
        this.store.delete(key);
      }
    }

    return {
      activeKeys: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRate:
        this.hits + this.misses === 0
          ? "0%"
          : `${Math.round((this.hits / (this.hits + this.misses)) * 100)}%`,
    };
  }
}

export const appCache = new MemoryCache();

