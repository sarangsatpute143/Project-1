import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

function readFrontendFile(relPath) {
  return readFileSync(resolve(process.cwd(), relPath), "utf8");
}

test("index.html configures mobile viewport and notched safe-area fit", () => {
  const html = readFrontendFile("index.html");
  assert.match(html, /name="viewport"/);
  assert.match(html, /width=device-width/);
  assert.match(html, /initial-scale=1\.0/);
  assert.match(html, /viewport-fit=cover/);
});

test("All interactive CSS modules enforce iOS 16px touch input size and breakpoints", () => {
  const inputStyles = [
    "src/index.css",
    "src/css/SearchBar.css",
    "src/css/Footer.css",
    "src/css/CartCheckout.css",
    "src/css/StorefrontPages.css",
    "src/css/ProductDetail.css",
    "src/css/Loaction.css",
    "src/css/LoginPage.css",
    "src/css/ForgotPassword.css",
    "src/Admin/admin/AdminResponsive.css",
  ];

  for (const file of inputStyles) {
    const css = readFrontendFile(file);
    assert.match(
      css,
      /font-size:\s*16px/,
      `Expected ${file} to specify 16px font-size on mobile inputs to prevent iOS zoom`,
    );
    assert.match(
      css,
      /\(hover:\s*none\)\s*and\s*\(pointer:\s*coarse\)/,
      `Expected ${file} to target coarse touch pointers (Android/iOS)`,
    );
  }
});

test("Header, modals, sidebars, and shells include safe-area insets and desktop-to-mobile breakpoints", () => {
  const safeAreaFiles = [
    "src/index.css",
    "src/css/Header.css",
    "src/css/NavBottom.css",
    "src/css/SideBar.css",
    "src/css/Footer.css",
    "src/css/CartCheckout.css",
    "src/css/OrdersProfile.css",
    "src/css/LoginPage.css",
    "src/css/ForgotPassword.css",
    "src/css/NotFoundPage.css",
    "src/Admin/admin/AdminModals.css",
    "src/Admin/admin/AdminResponsive.css",
  ];

  for (const file of safeAreaFiles) {
    const css = readFrontendFile(file);
    assert.match(
      css,
      /env\(safe-area-inset-(top|right|bottom|left)\)/,
      `Expected ${file} to account for notched device safe-area insets`,
    );
  }

  const headerCss = readFrontendFile("src/css/Header.css");
  assert.match(headerCss, /@media\s*\(max-width:\s*1024px\)/);
  assert.match(headerCss, /@media\s*\(max-width:\s*900px\)/);
  assert.match(headerCss, /@media\s*\(max-width:\s*600px\)/);
  assert.match(headerCss, /@media\s*\(max-width:\s*480px\)/);
  assert.match(headerCss, /@media\s*\(max-width:\s*380px\)/);
  assert.match(
    headerCss,
    /\.cart-badge\s*\{[\s\S]*?position:\s*absolute;/,
    "Expected mobile .cart-badge to use position: absolute inside .cart-icon-wrapper",
  );
});

test("Global and component stylesheets respect reduced motion preferences", () => {
  const motionFiles = [
    "src/index.css",
    "src/css/Header.css",
    "src/css/Footer.css",
    "src/css/NavBottom.css",
    "src/css/SideBar.css",
    "src/css/CartCheckout.css",
    "src/css/StorefrontPages.css",
    "src/css/LoginPage.css",
    "src/css/Register.css",
    "src/css/ForgotPassword.css",
    "src/css/Loaction.css",
    "src/css/NotFoundPage.css",
    "src/Admin/admin/AdminResponsive.css",
  ];

  for (const file of motionFiles) {
    const css = readFrontendFile(file);
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)/,
      `Expected ${file} to honor prefers-reduced-motion`,
    );
  }
});

test("Storefront filters, product card heart button, header, and location modal avoid regressions", () => {
  const storefrontCss = readFrontendFile("src/css/StorefrontPages.css");
  assert.match(storefrontCss, /\.sf-tab\s*\{/);
  assert.match(storefrontCss, /\.sf-tab\.is-active\s*\{/);
  assert.match(storefrontCss, /\.sf-list-item\s*\{/);
  assert.match(storefrontCss, /\.sf-link-arrow,\s*[\r\n]+\s*\.sf-back-link/);

  const indexCss = readFrontendFile("src/index.css");
  assert.match(
    indexCss,
    /\.product-grid\s*>\s*article\s*>\s*button:not\(\.product-card-heart\)/,
    "Expected Add-to-Cart rule not to override .product-card-heart",
  );
  assert.match(
    indexCss,
    /@media\s*\(max-width:\s*335px\)/,
    "Expected 2-column product grid on 360px/375px Android and iOS devices",
  );

  const headerCss = readFrontendFile("src/css/Header.css");
  assert.match(headerCss, /padding-top:\s*env\(safe-area-inset-top\)/);
  assert.doesNotMatch(
    headerCss,
    /\.site-header\s*\*[^}]*\{[^}]*border:\s*none;/,
    "Header wildcard reset must not strip borders from nested widgets",
  );

  const locationCss = readFrontendFile("src/css/Loaction.css");
  assert.match(
    locationCss,
    /\.location-modal-dialog\s+\.location-page-header\s*\{[\s\S]*?padding-right:/,
  );
});
