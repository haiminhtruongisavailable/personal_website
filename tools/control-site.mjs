#!/usr/bin/env node
/**
 * Tiny agent-friendly remote control for the personal website.
 *
 * Commands: doctor | goto | snapshot | screenshot | help
 *
 * Always prints one JSON object to stdout (except `help`).
 * On failure, exit 1 and include an `error` + `hint` telling you what to run next.
 */

import { spawn } from "node:child_process";
import {
  access,
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const STATE_PATH = join(HERE, ".control-site-state.json");
const DEFAULT_SCREENSHOT_DIR = join(HERE, "screenshots");
const DEFAULT_BASE = "http://127.0.0.1:4321";

const USAGE = `control-site — drive the local personal-website for verification

Usage:
  node tools/control-site.mjs <command> [args]

Commands:
  doctor [--start]          Is the dev server up? Optionally start it.
  goto <path>               Remember + open a page (e.g. /  /projects  /contact)
  snapshot [path]           Text dump of headings, nav, and links on the page
  screenshot [file] [path]  Save a PNG. Default: tools/screenshots/<stamp>.png
  help                      Show this help

Examples:
  node tools/control-site.mjs doctor
  node tools/control-site.mjs doctor --start
  node tools/control-site.mjs goto /projects
  node tools/control-site.mjs snapshot
  node tools/control-site.mjs screenshot tools/screenshots/proof.png

All commands except help print JSON. Destructive-ish actions: none yet
(screenshot only writes a PNG; use --dry-run to print the path without writing).
`;

function fail(error, hint, extra = {}) {
  process.stdout.write(JSON.stringify({ ok: false, error, hint, ...extra }, null, 2) + "\n");
  process.exit(1);
}

function ok(payload) {
  process.stdout.write(JSON.stringify({ ok: true, ...payload }, null, 2) + "\n");
}

function parseArgs(argv) {
  const flags = new Set();
  const positional = [];
  for (const a of argv) {
    if (a.startsWith("--")) flags.add(a.slice(2));
    else positional.push(a);
  }
  return { flags, positional };
}

function normalizePath(path) {
  if (!path || path === "home") return "/";
  if (!path.startsWith("/")) return "/" + path;
  return path;
}

function pageUrl(baseUrl, path) {
  const base = baseUrl.replace(/\/$/, "");
  return path === "/" ? base + "/" : base + path;
}

async function loadState() {
  try {
    const raw = await readFile(STATE_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return { baseUrl: DEFAULT_BASE, path: "/" };
  }
}

async function saveState(state) {
  await writeFile(STATE_PATH, JSON.stringify(state, null, 2) + "\n");
}

async function ping(baseUrl) {
  const url = baseUrl.replace(/\/$/, "") + "/";
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "manual" });
    return { up: true, status: res.status, url };
  } catch (err) {
    return { up: false, status: null, url, reason: err.name === "AbortError" ? "timeout" : err.message };
  } finally {
    clearTimeout(t);
  }
}

async function startDevServer() {
  // AGENTS.md: astro dev --background. Fall back to npm run dev detached.
  const child = spawn("npx", ["astro", "dev", "--host", "127.0.0.1", "--port", "4321"], {
    cwd: ROOT,
    detached: true,
    stdio: "ignore",
    env: { ...process.env },
  });
  child.unref();
  return child.pid;
}

async function waitUntilUp(baseUrl, attempts = 30) {
  for (let i = 0; i < attempts; i++) {
    const p = await ping(baseUrl);
    if (p.up) return p;
    await new Promise((r) => setTimeout(r, 400));
  }
  return ping(baseUrl);
}

async function collectVisible(page) {
  const root = page.locator("body > header, body > main, body > footer");
  const headings = await root.locator("h1, h2, h3").evaluateAll((els) =>
    els
      .map((el) => ({
        level: Number(el.tagName.slice(1)),
        text: (el.textContent || "").trim(),
      }))
      .filter((h) => h.text),
  );
  const links = await root.locator("a").evaluateAll((els) =>
    els
      .map((el) => ({
        text: (el.textContent || "").replace(/\s+/g, " ").trim(),
        href: el.getAttribute("href") || "",
      }))
      .filter((l) => l.text || l.href),
  );
  const buttons = await root.locator("button, [role='button']").evaluateAll((els) =>
    els.map((el) => (el.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean),
  );
  const paragraphs = await root.locator("p").evaluateAll((els) =>
    els
      .map((el) => (el.textContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean),
  );
  return { headings, links, buttons, paragraphs };
}

async function withPage(url, fn) {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (err) {
    fail(
      `Could not launch Chromium via Playwright: ${err.message}`,
      "From personal-website run: npx playwright install chromium\nThen re-run the same control-site command.",
    );
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const res = await page.goto(url, { waitUntil: "networkidle", timeout: 15000 });
    // Astro's floating dev toolbar is not part of the site — hide it for proof.
    await page.addStyleTag({
      content: "astro-dev-toolbar, astro-dev-toolbar-window { display: none !important; }",
    }).catch(() => {});
    if (!res) {
      fail("Navigation returned no response", `Check that ${url} is being served. Run: node tools/control-site.mjs doctor`);
    }
    if (res.status() >= 400) {
      fail(
        `Page ${url} returned HTTP ${res.status()}`,
        "Use `goto` with a real path such as /, /projects, /publications, /contact.",
        { status: res.status(), url },
      );
    }
    return await fn(page, res);
  } catch (err) {
    if (err.message?.includes("Could not launch") || err.exitCode) throw err;
    fail(
      `Failed to open ${url}: ${err.message}`,
      "Run `node tools/control-site.mjs doctor`. If the server is down: `node tools/control-site.mjs doctor --start`.",
      { url },
    );
  } finally {
    if (browser) await browser.close();
  }
}

async function cmdDoctor(flags) {
  const state = await loadState();
  const baseUrl = state.baseUrl || DEFAULT_BASE;
  let health = await ping(baseUrl);
  let started = false;
  let pid = null;

  if (!health.up && flags.has("start")) {
    pid = await startDevServer();
    started = true;
    health = await waitUntilUp(baseUrl);
  }

  if (!health.up) {
    fail(
      `Dev server is not running at ${baseUrl}`,
      flags.has("start")
        ? "Start did not become ready in time. From personal-website run: npm run dev\nThen: node tools/control-site.mjs doctor"
        : "Start it with: node tools/control-site.mjs doctor --start\nOr: npm run dev\nThen re-run: node tools/control-site.mjs doctor",
      { baseUrl, lastPath: state.path || "/", ping: health },
    );
  }

  state.baseUrl = baseUrl;
  await saveState(state);
  ok({
    command: "doctor",
    baseUrl,
    lastPath: state.path || "/",
    status: health.status,
    started,
    pid,
    next: "node tools/control-site.mjs goto /",
  });
}

async function cmdGoto(pathArg) {
  if (!pathArg) {
    fail(
      "goto needs a path",
      "Example: node tools/control-site.mjs goto /projects\nValid starters: /  /projects  /publications  /contact",
    );
  }
  const state = await loadState();
  const health = await ping(state.baseUrl || DEFAULT_BASE);
  if (!health.up) {
    fail(
      `Dev server is not running at ${state.baseUrl || DEFAULT_BASE}`,
      "Run: node tools/control-site.mjs doctor --start",
    );
  }
  const path = normalizePath(pathArg);
  const url = pageUrl(state.baseUrl, path);
  const pageInfo = await withPage(url, async (page, res) => ({
    status: res.status(),
    title: await page.title(),
    finalUrl: page.url(),
  }));
  state.path = path;
  await saveState(state);
  ok({
    command: "goto",
    path,
    url,
    ...pageInfo,
    next: "node tools/control-site.mjs snapshot",
  });
}

async function cmdSnapshot(pathArg) {
  const state = await loadState();
  const health = await ping(state.baseUrl || DEFAULT_BASE);
  if (!health.up) {
    fail(
      `Dev server is not running at ${state.baseUrl || DEFAULT_BASE}`,
      "Run: node tools/control-site.mjs doctor --start",
    );
  }
  const path = normalizePath(pathArg || state.path || "/");
  const url = pageUrl(state.baseUrl, path);
  const result = await withPage(url, async (page) => {
    const bits = await collectVisible(page);
    const h1 = await page.locator("main h1").allTextContents();
    const nav = await page.locator("header nav a").allTextContents();
    return {
      title: await page.title(),
      h1: h1.map((t) => t.trim()).filter(Boolean),
      nav: nav.map((t) => t.trim()).filter(Boolean),
      headings: bits.headings,
      links: bits.links,
      buttons: bits.buttons,
      paragraphs: bits.paragraphs,
    };
  });
  state.path = path;
  await saveState(state);
  ok({
    command: "snapshot",
    path,
    url,
    ...result,
    next: `node tools/control-site.mjs screenshot tools/screenshots/${path.replace(/\W+/g, "_") || "home"}.png`,
  });
}

async function cmdScreenshot(flags, fileArg, pathArg) {
  const state = await loadState();
  const health = await ping(state.baseUrl || DEFAULT_BASE);
  if (!health.up) {
    fail(
      `Dev server is not running at ${state.baseUrl || DEFAULT_BASE}`,
      "Run: node tools/control-site.mjs doctor --start",
    );
  }
  const path = normalizePath(pathArg || state.path || "/");
  const url = pageUrl(state.baseUrl, path);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fallback = join(DEFAULT_SCREENSHOT_DIR, `${stamp}.png`);
  const file = fileArg
    ? isAbsolute(fileArg)
      ? fileArg
      : resolve(ROOT, fileArg)
    : fallback;

  if (flags.has("dry-run")) {
    ok({
      command: "screenshot",
      dryRun: true,
      wouldWrite: file,
      path,
      url,
      hint: "Re-run without --dry-run to actually save the PNG.",
    });
    return;
  }

  await mkdir(dirname(file), { recursive: true });
  await withPage(url, async (page) => {
    await page.screenshot({ path: file, fullPage: true });
  });
  try {
    await access(file);
  } catch {
    fail("Screenshot command finished but the file was not created", `Expected file at ${file}`);
  }
  state.path = path;
  await saveState(state);
  ok({
    command: "screenshot",
    path,
    url,
    file,
    next: "Open the PNG and check it matches the snapshot.",
  });
}

const { flags, positional } = parseArgs(process.argv.slice(2));
const [command, ...rest] = positional;

if (!command || command === "help" || flags.has("help") || command === "-h") {
  process.stdout.write(USAGE);
  process.exit(0);
}

switch (command) {
  case "doctor":
    await cmdDoctor(flags);
    break;
  case "goto":
    await cmdGoto(rest[0]);
    break;
  case "snapshot":
    await cmdSnapshot(rest[0]);
    break;
  case "screenshot":
    await cmdScreenshot(flags, rest[0], rest[1]);
    break;
  default:
    fail(
      `Unknown command: ${command}`,
      "Valid commands: doctor, goto, snapshot, screenshot, help\nRun: node tools/control-site.mjs help",
    );
}
