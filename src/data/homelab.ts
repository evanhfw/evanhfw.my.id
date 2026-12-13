// Public labels describe roles without revealing the internal inventory.
export const nodes = [
  {
    name: "Jakarta", role: "Monitoring VPS", network: "Public IP · Tailscale",
    detail: "Collects metrics and logs from the four always-on hosts. Grafana brings their health checks, resource usage and alerts together.",
    icon: "M3 4h18v13H3z M8 21h8 M12 17v4 M6 11h3l2-4 3 7 2-3h2",
  },
  {
    name: "Singapore", role: "Gateway VPS", network: "Public IP · Tailscale",
    detail: "Provides a public entry point for selected services. It also joins the same private network as the monitoring VPS and both home nodes.",
    icon: "M3 4h18v6H3z M3 14h18v6H3z M6 7h1 M6 17h1",
  },
  {
    name: "MyBook Z6", role: "Home server", network: "Home LAN · Tailscale",
    detail: "Runs the applications I keep available around the clock, including Docker workloads and local computer vision processing.",
    icon: "M4 5h16v14H4z M4 13h16 M7 16h1 M11 16h1",
  },
  {
    name: "Armbian", role: "DNS & power", network: "Home LAN · Tailscale",
    detail: "Handles local DNS with Pi-hole and sends Wake-on-LAN packets from inside the home network when I need the workstation.",
    icon: "M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3",
  },
  {
    name: "Ryzen 9 9900X", role: "On demand", network: "Home LAN · Wake-on-LAN",
    detail: "My AMD workstation pairs a Ryzen 9 9900X with an NVIDIA GTX 1660. It can stay powered down while the other four nodes keep serving requests.",
    icon: "M13 2 4 14h7l-1 8 10-13h-8z",
  },
];

export const serviceGroups = [
  { title: "Observability", services: ["Grafana", "Prometheus", "Umami"] },
  { title: "Infrastructure", services: ["Docker", "Caddy", "Pi-hole"] },
  { title: "Applications", services: ["Frigate", "Paperless-ngx", "Wake-on-LAN"] },
];
