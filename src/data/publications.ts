/**
 * Publications. Change them in the local editor: npm run edit
 * The saved copy is src/data/content.json.
 */
import content from "./content.json";

export type Publication = {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: string;
  href: string;
  note?: string;
};

export const publications: Publication[] = content.publications;
