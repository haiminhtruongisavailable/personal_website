/**
 * Projects. Change them in the local editor: npm run edit
 * The saved copy is src/data/content.json.
 */
import content from "./content.json";

export type ProjectLink = {
  label: string;
  href: string;
};

export type Project = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  tags: string[];
  year: string;
  featured?: boolean;
  links: ProjectLink[];
};

export const projects: Project[] = content.projects;

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function featuredProjects(): Project[] {
  return projects.filter((p) => p.featured);
}
