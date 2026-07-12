/**
 * Your publications (papers, preprints, theses).
 * Edit this file to add or update entries.
 */
export type Publication = {
  /** Unique id for keys */
  id: string;
  title: string;
  authors: string;
  /** Venue short name, e.g. "IEEE CICN 2025" */
  venue: string;
  year: string;
  /** Primary link (IEEE Xplore, arXiv, DOI, PDF) */
  href: string;
  /** Optional note, e.g. "Best paper", "to appear" */
  note?: string;
};

export const publications: Publication[] = [
  {
    id: "ieee-11594403",
    title:
      "Outage-Aware Hash-Based Opportunistic Hybrid Beamforming for High-Mobility mmWave UAVs",
    authors:
      "Thuan Van Le, Hai Minh Truong, Trong Dai Hoang, Ngoc Thanh Nguyen",
    venue:
      "2026 IEEE 18th International Conference on Computational Intelligence and Communication Networks (CICN)",
    year: "2026",
    href: "https://ieeexplore.ieee.org/document/11594403",
  },
  {
    id: "ieee-11594390",
    title:
      "Reduced-Complexity Bitmask Dynamic Programming for Proportional-Fair Scheduling in mmWave MU-MIMO Systems",
    authors:
      "Nam Van Dinh, Hai Minh Truong, Ngoc Thanh Nguyen, Thuan Van Le",
    venue:
      "2026 IEEE 18th International Conference on Computational Intelligence and Communication Networks (CICN)",
    year: "2026",
    href: "https://ieeexplore.ieee.org/document/11594390",
  },
];
