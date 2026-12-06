/**
 * Checks a site-editor payload and returns the object that gets written
 * to src/data/content.json. Rejects anything that is not that shape.
 */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(value, label, max) {
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new Error(`${label} is too long.`);
  return trimmed;
}

function isLink(value) {
  if (value === "") return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function slugify(value) {
  const slug = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "item";
}

export function normalizeContent(input) {
  try {
    return { ok: true, content: build(input) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not read that site." };
  }
}

function build(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("The editor sent something that is not a site.");
  }

  const siteIn = input.site;
  const pagesIn = input.pages;
  const aboutIn = input.about;
  if (!siteIn || !pagesIn || !aboutIn) {
    throw new Error("Profile, page text, or About is missing.");
  }

  const name = text(siteIn.name, "Name", 120);
  const title = text(siteIn.title, "Browser title", 160);
  const description = text(siteIn.description, "Short description", 300);
  const tagline = text(siteIn.tagline ?? "", "Tagline", 160);
  const email = text(siteIn.email ?? "", "Email", 160);
  const location = text(siteIn.location ?? "", "Location", 160);
  const pronouns = text(siteIn.pronouns ?? "", "Pronouns", 80);
  const footerNote = text(siteIn.footerNote ?? "", "Footer", 200);
  if (!name) throw new Error("Name is required.");
  if (!title) throw new Error("Browser title is required.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Email does not look like an email address.");
  }

  const linksIn = siteIn.links ?? {};
  const links = {};
  for (const key of ["github", "linkedin", "scholar", "twitter", "cv"]) {
    const href = text(linksIn[key] ?? "", key, 300);
    if (!isLink(href)) throw new Error(`${key} must be a web address, or empty.`);
    links[key] = href;
  }

  const pages = {};
  for (const key of ["projectsIntro", "publicationsIntro", "contactIntro"]) {
    pages[key] = text(pagesIn[key] ?? "", key, 400);
  }

  if (!Array.isArray(aboutIn.paragraphs)) {
    throw new Error("About needs a list of paragraphs.");
  }
  const paragraphs = [];
  for (const paragraph of aboutIn.paragraphs) {
    const line = text(paragraph, "About paragraph", 4000);
    if (line) paragraphs.push(line);
  }
  if (paragraphs.length === 0) throw new Error("About needs at least one paragraph.");
  if (paragraphs.length > 12) throw new Error("About has too many paragraphs.");

  const planIn = input.plan;
  if (!planIn || !Array.isArray(planIn.parts)) {
    throw new Error("Plan is missing.");
  }
  const planHeading = text(planIn.heading, "Plan heading", 80);
  const planIntro = text(planIn.intro ?? "", "Plan introduction", 400);
  if (!planHeading) throw new Error("Plan needs a heading.");
  if (planIn.parts.length === 0 || planIn.parts.length > 6) {
    throw new Error("Plan needs one to six parts.");
  }
  const planParts = [];
  for (const part of planIn.parts) {
    const partTitle = text(part?.title, "Plan part title", 80);
    const body = text(part?.body, "Plan part", 2000);
    if (!partTitle || !body) throw new Error("Each plan part needs a title and a paragraph.");
    planParts.push({ title: partTitle, body });
  }

  if (!Array.isArray(input.projects) || input.projects.length > 40) {
    throw new Error("Projects must be a list.");
  }
  const projects = [];
  const slugs = new Set();
  for (const project of input.projects) {
    const projectTitle = text(project?.title, "Project title", 200);
    if (!projectTitle) throw new Error("Every project needs a title.");
    let slug = text(project?.slug ?? "", "Project address", 80);
    if (!slug) slug = slugify(projectTitle);
    if (!SLUG.test(slug)) {
      throw new Error(`Project address "${slug}" can use only lowercase letters, numbers, and hyphens.`);
    }
    if (slugs.has(slug)) throw new Error(`Two projects use the address "${slug}".`);
    slugs.add(slug);
    const summary = text(project?.summary, "Project summary", 400);
    if (!summary) throw new Error(`Project "${projectTitle}" needs a short summary.`);
    let description = text(project?.description ?? "", "Project description", 8000);
    if (!description) description = summary;
    const year = text(project?.year, "Project year", 20);
    if (!year) throw new Error(`Project "${projectTitle}" needs a year.`);
    const tags = [];
    const tagSource = Array.isArray(project?.tags)
      ? project.tags
      : String(project?.tags ?? "").split(",");
    for (const tag of tagSource) {
      const label = text(tag, "Tag", 40);
      if (label) tags.push(label);
    }
    if (tags.length > 8) throw new Error(`Project "${projectTitle}" has too many tags.`);
    const linksOut = [];
    const rawLinks = Array.isArray(project?.links) ? project.links : [];
    if (rawLinks.length > 8) throw new Error(`Project "${projectTitle}" has too many links.`);
    for (const link of rawLinks) {
      const label = text(link?.label ?? "", "Link label", 40);
      const href = text(link?.href ?? "", "Link address", 300);
      if (!label && !href) continue;
      if (!label || !href) throw new Error(`A link on "${projectTitle}" needs both a label and an address.`);
      if (!isLink(href)) throw new Error(`The link "${label}" on "${projectTitle}" is not a web address.`);
      linksOut.push({ label, href });
    }
    projects.push({
      slug,
      title: projectTitle,
      summary,
      description,
      tags,
      year,
      featured: Boolean(project?.featured),
      links: linksOut,
    });
  }

  if (!Array.isArray(input.publications) || input.publications.length > 80) {
    throw new Error("Publications must be a list.");
  }
  const publications = [];
  const ids = new Set();
  for (const pub of input.publications) {
    const pubTitle = text(pub?.title, "Paper title", 300);
    if (!pubTitle) throw new Error("Every paper needs a title.");
    const authors = text(pub?.authors, "Authors", 500);
    const venue = text(pub?.venue, "Venue", 300);
    const year = text(pub?.year, "Year", 20);
    const href = text(pub?.href, "Paper link", 300);
    const note = text(pub?.note ?? "", "Note", 80);
    if (!authors || !venue || !year) {
      throw new Error(`Paper "${pubTitle}" needs authors, a venue, and a year.`);
    }
    if (!isLink(href) || !href) throw new Error(`Paper "${pubTitle}" needs a web address.`);
    let id = text(pub?.id ?? "", "Paper id", 80);
    if (!id || !SLUG.test(id)) id = slugify(pubTitle);
    let unique = id;
    let n = 2;
    while (ids.has(unique)) {
      unique = `${id}-${n}`;
      n += 1;
    }
    ids.add(unique);
    const item = { id: unique, title: pubTitle, authors, venue, year, href };
    if (note) item.note = note;
    publications.push(item);
  }

  return {
    site: {
      name,
      title,
      description,
      tagline,
      email,
      location,
      pronouns,
      links,
      footerNote,
    },
    pages,
    about: { paragraphs },
    plan: { heading: planHeading, intro: planIntro, parts: planParts },
    projects,
    publications,
  };
}
