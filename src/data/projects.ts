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

export const projects: Project[] = [
  {
    id: "retail-cctv",
    preview: { src: "/images/cctv-cover.svg", alt: "Simulated YOLO tracking boxes over a store entrance" },
    category: "cv",
    year: "2026 · Active",
    title: "Retail CCTV Customer Analytics",
    description:
      "Counts shoppers entering a store in real time. A three-stage pipeline separates video capture, tracking, and entrance counting.",
    stack: ["YOLO", "Python", "OpenCV", "RTSP"],
    featured: true,
    articleSlug: "cctv-pipeline-notebook-vs-real-world",
  },
  {
    id: "rtsp-speed",
    category: "cv",
    year: "2026",
    title: "RTSP Vehicle Speed Calibration",
    description:
      "Uses frame timestamps instead of nominal FPS to estimate vehicle speed from HEVC recordings.",
    stack: ["FFmpeg", "PyTorch", "HEVC", "RTSP"],
    featured: true,
    articleSlug: "dont-trust-nominal-fps-hevc",
  },
  {
    id: "hauling-detection",
    category: "cv",
    year: "2026",
    title: "Hauling Vehicle Detection (YOLOv8m)",
    description:
      "Fine-tuning YOLOv8m on rear-view mining truck datasets where dust and harsh lighting break off-the-shelf models.",
    stack: ["YOLOv8m", "PyTorch", "Dataset"],
  },
  {
    id: "wol-controller",
    category: "apps",
    year: "2025 – 2026",
    title: "Wake-on-LAN Web Controller",
    description:
      "A self-hosted web app to wake my local machines from my phone and track uptime stats without SSHing in.",
    stack: ["Next.js", "TypeScript", "Tailwind", "Docker"],
    featured: true,
  },
  {
    id: "quiz-controller",
    category: "apps",
    year: "2026",
    title: "Online Quiz Controller & Live Board",
    description:
      "Real-time host control panel and synced participant info board built for interactive live quizzes.",
    stack: ["Next.js", "WebSockets", "Nginx"],
  },
];
