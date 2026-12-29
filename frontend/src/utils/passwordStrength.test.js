import test from "node:test";
import assert from "node:assert/strict";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { getPasswordStrength } = await import("./passwordStrength.ts");

test("getPasswordStrength classifies empty, weak, medium, and strong passwords", () => {
  assert.deepEqual(getPasswordStrength(""), {
    score: 0,
    level: "empty",
    label: "",
  });

  const weak = getPasswordStrength("abc");
  assert.equal(weak.level, "weak");
  assert.equal(weak.label, "Weak password");

  const medium = getPasswordStrength("Password1");
  assert.equal(medium.level, "medium");
  assert.equal(medium.label, "Medium password");

  const strong = getPasswordStrength("MarketHub#2026");
  assert.equal(strong.level, "strong");
  assert.equal(strong.score, 4);
  assert.equal(strong.label, "Strong password");
});
