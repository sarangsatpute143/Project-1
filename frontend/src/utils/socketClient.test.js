import assert from "node:assert/strict";
import test from "node:test";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { getSocketUrl } = await import("../services/socketClient.ts");

test("getSocketUrl strips trailing /api and slashes cleanly", () => {
  assert.equal(getSocketUrl("http://localhost:5000/api"), "http://localhost:5000");
  assert.equal(
    getSocketUrl("https://api.markethub.in/api/"),
    "https://api.markethub.in",
  );
  assert.equal(getSocketUrl("https://api.markethub.in"), "https://api.markethub.in");
  assert.equal(getSocketUrl(""), "http://localhost:5000");
});
