import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ASSET_EXT_RE = /\.(css|png|jpg|jpeg|svg|webp)(\?.*)?$/i;
const TS_OR_JSX_RE = /\.(jsx|ts|tsx)$/i;
let registered = false;

/**
 * Registers lightweight Node ESM hooks so `.ts`, `.tsx`, `.jsx` components and `.css` imports
 * can run directly inside `node --test` alongside Vitest DOM tests.
 */
export function ensureJsxTestLoader() {
  if (registered) return;
  registered = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (ASSET_EXT_RE.test(specifier)) {
        const assetUrl = context.parentURL
          ? new URL(specifier, context.parentURL).href
          : pathToFileURL(resolvePath(specifier)).href;
        return { shortCircuit: true, url: assetUrl };
      }

      if (specifier.startsWith("./") || specifier.startsWith("../")) {
        try {
          return nextResolve(specifier, context);
        } catch {
          const baseDir = context.parentURL
            ? dirname(fileURLToPath(context.parentURL))
            : process.cwd();
          const candidates = [
            `${specifier}.tsx`,
            `${specifier}.ts`,
            `${specifier}.jsx`,
            `${specifier}.js`,
            `${specifier}/index.tsx`,
            `${specifier}/index.ts`,
            `${specifier}/index.jsx`,
            `${specifier}/index.js`,
          ];
          for (const candidate of candidates) {
            const absPath = resolvePath(baseDir, candidate);
            if (existsSync(absPath)) {
              return { shortCircuit: true, url: pathToFileURL(absPath).href };
            }
          }
        }
      }

      return nextResolve(specifier, context);
    },

    load(url, context, nextLoad) {
      if (ASSET_EXT_RE.test(url)) {
        return {
          shortCircuit: true,
          format: "module",
          source: "export default '';",
        };
      }

      if (TS_OR_JSX_RE.test(url)) {
        const source = readFileSync(fileURLToPath(url), "utf8");
        const isTsxOrJsx = url.endsWith(".jsx") || url.endsWith(".tsx");
        const compiled = ts.transpileModule(source, {
          compilerOptions: {
            jsx: isTsxOrJsx ? ts.JsxEmit.ReactJSX : ts.JsxEmit.None,
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
          },
        });
        return {
          shortCircuit: true,
          format: "module",
          source: compiled.outputText,
        };
      }

      return nextLoad(url, context);
    },
  });
}
