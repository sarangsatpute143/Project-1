import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { ensureJsxTestLoader } from "../test/jsxLoader.js";

ensureJsxTestLoader();

const { registerServiceWorker } = await import("./serviceWorker.ts");
const api = await import("../services/api.ts");

test("registerServiceWorker skips registration outside production", () => {
  let called = false;
  const didSchedule = registerServiceWorker({
    isProd: false,
    nav: {
      serviceWorker: {
        register: () => {
          called = true;
          return Promise.resolve();
        },
      },
    },
    win: { addEventListener: (_event, fn) => fn() },
  });

  assert.equal(didSchedule, false);
  assert.equal(called, false);
});

test("registerServiceWorker registers /sw.js on production load", () => {
  let registeredPath = "";
  const didSchedule = registerServiceWorker({
    isProd: true,
    nav: {
      serviceWorker: {
        register: (path) => {
          registeredPath = path;
          return Promise.resolve();
        },
      },
    },
    win: { addEventListener: (event, fn) => event === "load" && fn() },
  });

  assert.equal(didSchedule, true);
  assert.equal(registeredPath, "/sw.js");
});

test("PWA manifest and service worker files include PNG icons, update listener, and skip API caching", () => {
  const manifestPath = resolve(process.cwd(), "public/manifest.webmanifest");
  const swPath = resolve(process.cwd(), "public/sw.js");

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.start_url, "/");
  assert.ok(manifest.theme_color);
  assert.ok(
    manifest.icons.some((icon) => icon.src === "/icon-192.png"),
    "Expected 192x192 PNG icon in manifest",
  );
  assert.ok(
    manifest.icons.some((icon) => icon.src === "/icon-512.png"),
    "Expected 512x512 PNG icon in manifest",
  );

  const swSource = readFileSync(swPath, "utf8");
  assert.match(swSource, /\/api\//);
  assert.match(swSource, /mode === "navigate"/);
  assert.match(swSource, /SKIP_WAITING/);
});

test("services/api.ts barrel re-exports all split domain API functions", () => {
  const expectedExports = [
    "signIn",
    "registerUser",
    "changePassword",
    "addSavedAddress",
    "sendEmailOtp",
    "getProductsPage",
    "getProduct",
    "getWishlist",
    "getCart",
    "createOrder",
    "getMyOrders",
    "getOrder",
    "cancelOrder",
    "downloadInvoice",
    "applyCoupon",
    "checkPincode",
    "getAdminData",
    "getRevenueAnalytics",
    "getWarehouses",
    "listStaff",
    "getIntegrationStatus",
    "submitContactMessage",
    "subscribeNewsletter",
  ];

  for (const name of expectedExports) {
    assert.equal(
      typeof api[name],
      "function",
      `Expected api.${name} to be exported as a function`,
    );
  }
});
