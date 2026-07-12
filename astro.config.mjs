// @ts-check
import { defineConfig } from "astro/config";

// Static site → Cloudflare Pages (or any static host).
// Build output: dist/
// https://docs.astro.build/en/guides/deploy/cloudflare/
export default defineConfig({
  site: "https://example.com", // TODO: set to your real domain or *.pages.dev URL
  output: "static",
  trailingSlash: "never",
  build: {
    format: "directory",
  },
});
