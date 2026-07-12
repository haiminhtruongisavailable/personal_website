/**
 * Edit this file to customize your site.
 * Rebuild / redeploy after changes (git push if using Cloudflare Pages).
 */
export const site = {
  name: "Hai Minh Truong",
  title: "Hai Minh Truong — personal site",
  description:
    "Personal website: research, projects, and contact. Hosted on Cloudflare Pages.",
  // Short line under your name in the header (optional)
  tagline: "Engineer · Researcher · Learner",
  email: "truonghaiminh7@gmail.com",
  location: "Ha Noi, Viet Nam",
  // Pronouns optional — leave empty string to hide
  pronouns: "",
  // Social / profile links (leave url empty to hide a row)
  links: {
    github: "https://github.com/haiminhtruongisavailable",
    linkedin: "", // unused — X is used instead
    scholar: "", // e.g. https://scholar.google.com/citations?user=...
    twitter: "https://x.com/THM2701",
    cv: "", // e.g. /cv.pdf after you put a file in public/
  },
  // Footer line
  footerNote: "Built with Astro · Deployed on Cloudflare Pages",
} as const;

export type Site = typeof site;
