import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, type Plugin } from "vite";

/**
 * Generates dist/precache-manifest.json during production builds so sw.js
 * can precache hashed Vite JS/CSS chunks immediately on install.
 */
function precacheManifestPlugin(): Plugin {
  return {
    name: "markethub-precache-manifest",
    apply: "build",
    writeBundle(outputOptions, bundle) {
      const outDir = outputOptions.dir || "dist";
      const assetUrls = Object.keys(bundle)
        .filter((file) => /\.(js|css)$/i.test(file))
        .map((file) => `/${file.replace(/^\/+/, "")}`);

      const manifest = Array.from(
        new Set([
          "/",
          "/index.html",
          "/manifest.webmanifest",
          "/favicon.svg",
          "/icon-192.png",
          "/icon-512.png",
          ...assetUrls,
        ]),
      );

      writeFileSync(
        resolve(outDir, "precache-manifest.json"),
        JSON.stringify(manifest, null, 2),
        "utf8",
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    precacheManifestPlugin(),
  ],
});
