import type { PostCategory } from "./site";

export interface Project {
  id: string;
  category: Exclude<PostCategory, "homelab">;
  year: string;
  title: string;
  description: string;
  stack: string[];
  featured?: boolean;
  preview?: { src: string; alt: string };
  articleSlug?: string;
  repoUrl?: string;
}

export const projects: Project[] = [];
