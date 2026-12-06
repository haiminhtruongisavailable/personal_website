#!/usr/bin/env node
/**
 * Local editor for the personal site. Listens only on this computer.
 * Saves into src/data/content.json. Does not publish.
 */
import { createServer } from "node:http";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeContent } from "./content-schema.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const contentPath = join(root, "src/data/content.json");
const editorPath = join(root, "tools/editor.html");
const port = Number(process.env.EDIT_PORT || 4322);

function send(res, status, body, type) {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");

  if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/editor")) {
    send(res, 200, readFileSync(editorPath), "text/html; charset=utf-8");
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/content") {
    send(res, 200, readFileSync(contentPath), "application/json; charset=utf-8");
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/content") {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        res.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      let parsed;
      try {
        parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        send(res, 400, JSON.stringify({ error: "That save was not readable." }), "application/json; charset=utf-8");
        return;
      }
      const result = normalizeContent(parsed);
      if (!result.ok) {
        send(res, 400, JSON.stringify({ error: result.error }), "application/json; charset=utf-8");
        return;
      }
      const next = JSON.stringify(result.content, null, 2) + "\n";
      const tmp = contentPath + ".tmp";
      writeFileSync(tmp, next);
      renameSync(tmp, contentPath);
      send(res, 200, JSON.stringify({ ok: true, content: result.content }), "application/json; charset=utf-8");
    });
    return;
  }

  send(res, 404, "Not found", "text/plain; charset=utf-8");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Editor: http://127.0.0.1:${port}`);
  console.log("Open that address in your browser. Saving writes the site files on this computer.");
  console.log("The public site changes only after you commit and push.");
});
