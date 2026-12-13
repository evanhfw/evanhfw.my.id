export const site = {
  name: "Evan Hanif Widiatama",
  role: "Backend & AI Engineer",
  domain: "ehw.my.id",
  url: "https://ehw.my.id",
  description:
    "Backend & AI Engineer. I build backend systems and real-time computer vision pipelines.",
  avatar: "/images/avatar.jpg",
  socials: [
    { label: "GitHub", href: "https://github.com/evanhfw" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/evanhfw/" },
    { label: "Email", href: "mailto:evan.hanif.w@gmail.com" },
    { label: "Status", href: "/status" },
  ],
  tabs: [
    { id: "overview", label: "Overview", href: "/" },
    { id: "cv", label: "AI & Vision", href: "/ai-vision" },
    { id: "apps", label: "Apps", href: "/apps" },
    { id: "homelab", label: "Homelab", href: "/homelab" },
    { id: "writing", label: "Writing", href: "/writing" },
  ],
} as const;

export type PostCategory = "cv" | "apps" | "homelab";

export const categoryMeta: Record<
  PostCategory,
  { label: string; badgeClass: string }
> = {
  cv: { label: "AI & Vision", badgeClass: "badge-cv" },
  apps: { label: "Apps", badgeClass: "badge-apps" },
  homelab: { label: "Homelab", badgeClass: "badge-homelab" },
};
