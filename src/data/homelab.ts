export interface HomelabNode {
  name: string;
  kind: string;
  role: string;
  stack: string[];
}

export interface CoreService {
  name: string;
  detail: string;
}

export const homelabIntro =
  "I run a 4-node hybrid setup across two local machines at home and two lightweight cloud VPSes. Local hardware handles storage, NVR video analytics, and LAN duties, while the VPSes handle public ingress and off-site monitoring.";

export const homelabNodes: HomelabNode[] = [
  {
    name: "mybook-z6",
    kind: "Mini-PC · 24/7",
    role: "Primary local node running Frigate NVR + object detection and my main Docker stack.",
    stack: ["Frigate", "Docker", "Linux"],
  },
  {
    name: "armbian",
    kind: "STB · Low Power",
    role: "Always-on tiny box dedicated to network-wide DNS filtering and Wake-on-LAN.",
    stack: ["Pi-hole", "WoL", "Armbian"],
  },
  {
    name: "sumo-sg",
    kind: "VPS · Singapore",
    role: "Public entry point and reverse proxy, keeping my home IP off public DNS.",
    stack: ["Reverse Proxy", "TLS", "Gateway"],
  },
  {
    name: "sumo-jkt",
    kind: "VPS · Jakarta",
    role: "Off-site observability hub collecting metrics and logs across all 4 hosts with Telegram alerts.",
    stack: ["Grafana", "Metrics", "Telegram Alerts"],
  },
];

export const homelabServices: CoreService[] = [
  { name: "Grafana", detail: "4-host metrics & alerts" },
  { name: "Frigate", detail: "NVR + object detection" },
  { name: "Pi-hole", detail: "Local DNS" },
  { name: "Paperless-ngx", detail: "OCR archive" },
  { name: "Umami", detail: "Web analytics" },
  { name: "Docker", detail: "60+ containers" },
];
