# control-site

Tiny CLI so an agent (or you) can verify this website without reinventing a browser script every time.

```bash
node tools/control-site.mjs help
node tools/control-site.mjs doctor --start
node tools/control-site.mjs goto /projects
node tools/control-site.mjs snapshot
node tools/control-site.mjs screenshot tools/screenshots/proof.png
```

First-time machine: `npx playwright install chromium`
