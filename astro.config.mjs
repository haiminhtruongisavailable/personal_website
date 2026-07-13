// @ts-check
import { defineConfig } from "astro/config";

import cloudflare from "@astrojs/cloudflare";

// Static site → Cloudflare Pages (or any static host).
// Build output: dist/
// https://docs.astro.build/en/guides/deploy/cloudflare/
export default defineConfig({
  // TODO: set to your real domain or *.pages.dev URL
  site: "https://example.com",

  output: "static",
  trailingSlash: "never",

  build: {
    format: "directory",
  },

  adapter: cloudflare(),
});