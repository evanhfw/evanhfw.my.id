// Public labels describe roles without revealing the internal inventory.
export const nodes = [
  {
    name: "Jakarta", role: "Monitoring VPS", network: "Public IP · Tailscale",
    specs: "2 vCPU · 8 GB RAM · 80 GB · Ubuntu",
    detail: "Collects metrics and logs from the four always-on hosts. Grafana brings their health checks, resource usage and alerts together.",
    icon: "M3 4h18v13H3z M8 21h8 M12 17v4 M6 11h3l2-4 3 7 2-3h2",
  },
  {
    name: "Singapore", role: "Gateway VPS", network: "Public IP · Tailscale",
    specs: "2 vCPU · 4 GB RAM · 70 GB · OpenCloudOS",
    detail: "Provides a public entry point for selected services. It also joins the same private network as the monitoring VPS and both home nodes.",
    icon: "M3 4h18v6H3z M3 14h18v6H3z M6 7h1 M6 17h1",
  },
  {
    name: "MyBook Z6", role: "Home server", network: "Home LAN · Tailscale",
    specs: "Intel Core i3-1215U · 16 GB RAM · 512 GB SSD · NixOS",
    detail: "Runs the applications I keep available around the clock, including Docker workloads and local computer vision processing.",
    icon: "M4 5h16v14H4z M4 13h16 M7 16h1 M11 16h1",
  },
  {
    name: "Armbian", role: "DNS & power", network: "Home LAN · Tailscale",
    specs: "FiberHome HG680-P (Amlogic S905X) · 4 core · 2 GB RAM · 8 GB eMMC · Armbian",
    detail: "Handles local DNS with Pi-hole and sends Wake-on-LAN packets from inside the home network when I need the workstation.",
    icon: "M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3",
  },
  {
    name: "Workstation", role: "On demand", network: "Home LAN · Tailscale when awake",
    specs: "Ryzen 9 9900X · 32 GB RAM · GTX 1660 Super · 512 GB SSD · Windows 11 / WSL Ubuntu",
    detail: "Once awake, the workstation joins the same Tailscale mesh as the other four nodes. It pairs a Ryzen 9 9900X with an NVIDIA GTX 1660 Super. It can stay powered down while the other four nodes keep serving requests.",
    icon: "M13 2 4 14h7l-1 8 10-13h-8z",
  },
];

// Curated public inventory of containerized and host services.
const [jakarta, singapore, home, armbian] = nodes.map(node => node.name);
const dockerHosts = [jakarta, singapore, home];
export const serviceHosts = [...dockerHosts, armbian];

type Service = {
  name: string;
  icon?: string;
  description: string;
  hosts: string[];
};

export const serviceGroups: { title: string; services: Service[] }[] = [
  {
    title: "Observability",
    services: [
      { name: "Grafana", icon: "grafana", description: "Infrastructure dashboards", hosts: [jakarta] },
      { name: "Prometheus", icon: "prometheus", description: "Time-series metrics", hosts: [jakarta] },
      { name: "Loki", icon: "loki", description: "Centralized logs", hosts: [jakarta] },
      { name: "Telegraf", icon: "telegraf", description: "Docker metrics collection", hosts: dockerHosts },
    ],
  },
  {
    title: "Infrastructure & data",
    services: [
      { name: "Caddy", icon: "caddy", description: "HTTPS reverse proxy · Native on Jakarta and MyBook Z6, Docker on Singapore", hosts: dockerHosts },
      { name: "NGINX", icon: "nginx", description: "Web server", hosts: [home] },
      { name: "PostgreSQL", icon: "postgresql", description: "Relational databases", hosts: [singapore, home] },
      { name: "Redis", icon: "redis", description: "In-memory data store", hosts: dockerHosts },
      { name: "Mosquitto", icon: "mosquitto", description: "MQTT message broker", hosts: [home] },
      { name: "Syncthing", icon: "syncthing", description: "Peer-to-peer file sync", hosts: [jakarta, home] },
    ],
  },
  {
    title: "Host services",
    services: [
      { name: "Pi-hole", description: "Local DNS and network-wide ad blocking", hosts: [armbian] },
      { name: "Wake-on-LAN", description: "Wakes the workstation over the home network", hosts: [armbian] },
      { name: "Prometheus Node Exporter", icon: "prometheus", description: "Metrics from the Armbian host", hosts: [armbian] },
      { name: "Portfolio metrics publisher", description: "Publishes dashboard snapshots on a schedule", hosts: [jakarta] },
      { name: "Frigate watchdog", icon: "frigate", description: "Runs scheduled checks on Frigate", hosts: [home] },
    ],
  },
  {
    title: "Applications",
    services: [
      { name: "Frigate", icon: "frigate", description: "Local video object detection", hosts: [home] },
      { name: "Paperless-ngx", icon: "paperless-ngx", description: "Searchable document archive", hosts: [singapore] },
      { name: "Stirling PDF", icon: "stirling-pdf", description: "PDF editing and conversion", hosts: [jakarta] },
      { name: "IT Tools", icon: "it-tools", description: "Browser-based developer tools", hosts: [singapore] },
      { name: "Jellyfin", icon: "jellyfin", description: "Media library and streaming", hosts: [home] },
    ],
  },
];
