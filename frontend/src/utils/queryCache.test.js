import assert from "node:assert/strict";
import test from "node:test";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { cachedFetch, invalidateQueryCache } = await import("./queryCache.ts");

test("cachedFetch deduplicates concurrent calls, caches within TTL, and invalidates by prefix", async () => {
  invalidateQueryCache();
  let calls = 0;

  const fetcher = async () => {
    calls += 1;
    return [{ id: calls }];
  };

  // Concurrent calls share one in-flight promise
  const [first, second] = await Promise.all([
    cachedFetch("products:all", fetcher, 10_000),
    cachedFetch("products:all", fetcher, 10_000),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(first, second);

  // Subsequent call within TTL returns cached result
  const third = await cachedFetch("products:all", fetcher, 10_000);
  assert.equal(calls, 1);
  assert.deepEqual(third, first);

  // Prefix invalidation clears entry so next call re-fetches
  invalidateQueryCache("products:");
  const fourth = await cachedFetch("products:all", fetcher, 10_000);
  assert.equal(calls, 2);
  assert.deepEqual(fourth, [{ id: 2 }]);
});
