import type { PostCategory } from "./site";

export interface Project {
  id: string;
  category: Exclude<PostCategory, "homelab">;
  year: string;
  title: string;
  description: string;
  stack: string[];
  featured?: boolean;
  preview?: { src: string; alt: string; width: number; height: number };
  articleSlug?: string;
  repoUrl?: string;
  liveUrl?: string;
}

export const projects: Project[] = [
  {
    id: "homelab-status-dashboard",
    category: "apps",
    year: "2026",
    title: "Homelab Status Dashboard",
    description:
      "A public dashboard for host health, container activity, and site uptime. A Python publisher queries Prometheus over Tailscale and sends a limited snapshot to a Cloudflare Worker.",
    stack: ["Astro", "Cloudflare Workers", "Python", "Prometheus", "Tailscale"],
    featured: true,
    preview: {
      src: "/images/projects/homelab-status.webp",
      alt: "Homelab dashboard showing host status, container counts, and CPU, RAM, and disk charts",
      width: 752,
      height: 705,
    },
    articleSlug: "public-status-page-private-homelab",
    repoUrl: "https://github.com/evanhfw/evanhfw.my.id",
    liveUrl: "/status/",
  },
];
