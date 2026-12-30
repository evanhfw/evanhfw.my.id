---
title: "How I Built a Public Status Page for a Private Homelab"
excerpt: "How a Python job sends Prometheus metrics to Cloudflare, how GitHub Actions deploys it over Tailscale, and what it would take to update the dashboard every five seconds."
date: 2026-12-13
category: homelab
tags: [observability, prometheus, cloudflare-workers, tailscale, ci-cd]
readTime: "4 min read"
projectId: personal-portfolio
coverImage: "/images/projects/homelab-status.webp"
coverCaption: "The public homelab dashboard shows host status, container counts, and CPU, RAM, and disk usage."
draft: false
---

I wanted a public page where I could see which homelab machines were reporting, how busy they were, and whether anything had changed since my last visit. Prometheus and SSH had to stay on my private network. That left me with one practical question: what is the smallest snapshot the dashboard needs?

## Send a snapshot out

A Python job in Jakarta queries Prometheus over Tailscale. It turns those results into a snapshot with a timestamp, host utilization, running container counts, and selected history. Prometheus labels, private addresses, and container names stay inside the tailnet.

```text
Prometheus → Python publisher → Cloudflare Worker + KV → Astro dashboard
             private tailnet     public status API
```

The publisher sends the snapshot to the Worker over HTTPS. The Worker requires a bearer token for writes, validates the payload, and stores the public fields in Cloudflare KV. The [homelab page](/homelab/#status) reads from `/api/status` on the same origin. Astro can serve the page as static assets while the browser fetches current data.

The Worker also checks the public homepage on its own schedule. Keeping that probe separate lets the page distinguish an aging homelab snapshot from the result of the last portfolio uptime check.

![Portfolio availability bars and a chart of recent HTTP response times](/images/projects/homelab-availability.webp)

## Deploy to a server on the tailnet

The publisher is a Python script that exits after each run. A systemd timer starts it every five minutes. GitHub Actions uses an OIDC identity to join the tailnet temporarily, then connects to Jakarta with OpenSSH. The tailnet policy allows the runner to reach the server on TCP port 22, and the deploy account's SSH key is restricted to a single deployment command.

The deployment helper checks the incoming file, installs it, and runs the systemd service to verify the release. If the new script fails, it restores the previous file. I can update the publisher from GitHub without opening SSH on the public internet.

The first workflow run failed before it reached SSH. I had passed `--accept-routes=false` even though the Tailscale Action already supplied that flag, and the CLI rejected the duplicate. Removing it let the runner join the tailnet and get to the actual deploy step. That was a useful distinction for debugging: first check whether the runner joined the network, then check whether SSH accepted the key.

## Why the numbers don't move every five seconds

The dashboard's refresh rate depends on several clocks. Prometheus collects the measurements, but the publisher currently sends a public snapshot every five minutes. The browser polls once a minute, and the API response can be cached for 30 seconds. Polling the page every five seconds would mostly return the same snapshot.

Sending a snapshot every five seconds would mean **17,280 writes per day** before counting uptime probes. It would also leave the dashboard subject to how quickly KV makes those writes visible across locations. For a view that feels live, I'd give the latest snapshot its own read path and keep the five-minute history for charts. That separation would let me tune the live view and the history independently.

The current design gives me enough information to spot a missing host or see whether the portfolio responded, while keeping the systems that collect and publish those measurements on the private network. You can try the [live dashboard](/homelab/#status) or browse the [source on GitHub](https://github.com/evanhfw/evanhfw.my.id).
