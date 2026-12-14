// Runs after `next build`: bundles the service worker and precaches all of `out/`.
import { readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { injectManifest } from "@serwist/build";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "out");
const bundle = path.join(root, ".next", "sw-bundle.js");

/**
 * Next 16.5 on Windows writes route segment data as `__next.setup/__PAGE__.txt`,
 * but the browser requests `__next.setup.__PAGE__.txt`. Flatten those folders so
 * prefetching and offline navigation work. Does nothing for Linux/macOS builds.
 */
async function flattenSegmentFolders(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folder = path.join(directory, entry.name);
    if (!entry.name.startsWith("__next.")) {
      await flattenSegmentFolders(folder);
      continue;
    }
    for (const file of await readdir(folder, { withFileTypes: true, recursive: true })) {
      if (!file.isFile()) continue;
      const source = path.join(file.parentPath, file.name);
      const name = path.relative(directory, source).split(path.sep).join(".");
      await rename(source, path.join(directory, name));
    }
    await rm(folder, { recursive: true });
  }
}

await flattenSegmentFolders(outDir);

await build({
  entryPoints: [path.join(root, "src/infrastructure/pwa/sw.ts")],
  outfile: bundle,
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  define: { "process.env.NODE_ENV": '"production"' },
});

const { count, size, warnings } = await injectManifest({
  swSrc: bundle,
  swDest: path.join(outDir, "sw.js"),
  globDirectory: outDir,
  globPatterns: ["**/*"],
  // Host configuration files are not served as assets.
  // og-image.png is only fetched by link previews, never by the app.
  globIgnores: ["sw.js", "_headers", "og-image.png"],
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
  // Hashed by Next already.
  dontCacheBustURLsMatching: /^_next\/static\//,
});
await rm(bundle);

// A skipped file would silently break offline play, so treat warnings as failures.
if (warnings.length > 0) {
  console.error(warnings.join("\n"));
  process.exit(1);
}
console.log(`Service worker: ${count} files precached (${(size / 1024).toFixed(0)} KiB).`);
