# Personal website (Astro + Cloudflare Pages)

Minimal, always-on personal site: **About**, **Projects** (with detail pages + external links), **Contact**.

Stack:

- **Astro** — static HTML at build time  
- **GitHub** — source of truth  
- **Cloudflare Pages** — free global hosting (site stays up without your PC)

Inspired by clean academic homepages (e.g. text-first layout, clear project links), with a slightly more modern card UI and dark-mode support via `prefers-color-scheme`.

---

## Quick start (local)

```bash
cd personal-website
npm install
npm run dev
```

Open the URL Astro prints (usually `http://localhost:4321`).

```bash
npm run build    # output → dist/
npm run preview  # preview production build
```

---

## Customize your content

| What | File |
|------|------|
| Name, email, social links, tagline | `src/data/site.ts` |
| Projects / papers / demos | `src/data/projects.ts` |
| About page text | `src/pages/index.astro` |
| Site URL (SEO / absolute links) | `astro.config.mjs` → `site` |
| CV PDF | put `cv.pdf` in `public/`, set `links.cv: "/cv.pdf"` in `site.ts` |
| Favicon | `public/favicon.svg` |

### Add a project

In `src/data/projects.ts`:

```ts
{
  slug: "my-cool-app",
  title: "My cool app",
  summary: "One-line pitch.",
  description: `Longer paragraphs.

Separate with blank lines.`,
  tags: ["TypeScript", "Hardware"],
  year: "2026",
  featured: true,
  links: [
    { label: "GitHub", href: "https://github.com/you/repo" },
    { label: "Demo", href: "https://..." },
  ],
},
```

`featured: true` shows it on the home page. Detail URL: `/projects/my-cool-app`.

---

## Deploy: always online (no PC required)

### 1. Put the project on GitHub

```bash
cd personal-website
git init
git add .
git commit -m "Initial personal website"
# Create an empty repo on GitHub, then:
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git branch -M main
git push -u origin main
```

### 2. Connect Cloudflare Pages

1. Sign up / log in at [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Authorize GitHub and select this repository.
3. Build settings:

   | Setting | Value |
   |---------|--------|
   | Framework preset | Astro (or None) |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Node version | `22` (or latest LTS) |

4. **Save and Deploy**. Cloudflare gives you a URL like  
   `https://YOUR_PROJECT.pages.dev` — **public 24/7**.

5. Optional: **Custom domains** in the Pages project → add `yourname.com` and follow DNS instructions.

6. Set `site` in `astro.config.mjs` to that final URL, commit, push — Pages rebuilds automatically.

### 3. How updates work

```text
Edit files → git push → Cloudflare rebuilds → live site updates
```

Your computer only needs to be on when **you** edit. Visitors always hit Cloudflare’s CDN.

---

## Why this is “modern” for a personal site

| Need | How this project does it |
|------|---------------------------|
| Detailed bio + projects | Pages + structured `projects.ts` data |
| Links to GitHub / demos / papers | Per-project `links[]` |
| Always accessible | Cloudflare Pages static hosting |
| Free HTTPS + global speed | Included on Pages |
| No server maintenance | No Node process at runtime |

---

## Optional next steps

- [ ] Replace placeholder bio and sample projects  
- [ ] Add a real photo under `public/` and link it from About  
- [ ] Custom domain  
- [ ] Blog via Astro content collections  
- [ ] Analytics (e.g. Cloudflare Web Analytics — privacy-friendly)

---

## License

Your content is yours. Astro is MIT. Use this template freely.
