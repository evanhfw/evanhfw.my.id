import type { PostCategory } from "./site";

export interface Project {
  id: string;
  category: Exclude<PostCategory, "homelab">;
  title: string;
  description: string;
  featured?: boolean;
  thumbnail?: string;
  articleSlug?: string;
  repoUrl?: string;
  liveUrl?: string;
}

export const projects: Project[] = [
  {
    id: "scoreboard",
    category: "apps",
    title: "Scoreboard — Live Football Dashboard",
    description: "Follow several matches live and keep final scores hidden until you’re ready to see them.",
    featured: true,
    thumbnail: "/images/projects/scoreboard-preview.webp",
    articleSlug: "scoreboard",
    repoUrl: "https://github.com/evanhfw/scoreboard",
  },
  {
    id: "personal-portfolio",
    category: "apps",
    title: "evanhfw.my.id — Personal Portfolio",
    description: "My portfolio for projects, technical writing, and homelab notes.",
    featured: true,
    thumbnail: "/images/projects/portfolio-homelab.webp",
    articleSlug: "personal-portfolio",
    repoUrl: "https://github.com/evanhfw/evanhfw.my.id",
    liveUrl: "/",
  },
];

export function findProjectCaseStudy(slug: string) {
  return projects.find((project) => project.articleSlug === slug);
}
