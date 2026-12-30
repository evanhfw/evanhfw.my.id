---
title: "Four always on, one on demand: my hybrid homelab"
excerpt: "A small Armbian box lets me switch off my Ryzen workstation without losing the ability to wake it remotely. Here’s how it fits into my five-node network."
date: 2026-12-13
category: homelab
tags: [homelab, tailscale, wake-on-lan, observability]
readTime: "3 min read"
draft: true
---

The machine I want to use for a heavy workload is also the one I’m most comfortable switching off. My workstation has a Ryzen 9 9900X and a GTX 1660 Super. Most of the time, the jobs I need running at home are much smaller. A DNS query shouldn’t need that workstation to be awake.

I split those responsibilities across five machines. Four stay on. The fifth wakes when I need it. The interesting part is what still works when I shut the biggest machine down.

## Two public addresses and a private network

I run two VPS instances, one in Singapore and one in Jakarta. Both have public IP addresses. Singapore handles public access for selected applications. Jakarta is where I look at metrics, logs and alerts.

At home, a MyBook Z6 runs my always-on applications and local computer vision workloads. A small device running Armbian handles DNS with Pi-hole and gives me a way to wake the workstation.

The two VPS instances, the Z6 and the Armbian device share a private Tailscale network. The home devices also share a physical LAN with the workstation. That distinction matters whenever the workstation is asleep.

[Explore the five nodes in the interactive topology](/homelab/)

## How I wake the workstation

Suppose I’m away from home and want to run a compute job. I can reach the Armbian device through Tailscale because it stays online. The workstation can be completely absent from that connection.

1. I request a wake-up through my private controller on Armbian.
2. Armbian sends a Wake-on-LAN magic packet on the home LAN.
3. Once the workstation starts, I check that it’s ready before starting the job.

Sending the packet and confirming the machine is ready are two separate steps. The controller can send a packet even when the workstation fails to boot. That’s why I want the interface to distinguish a wake request from a successful start.

This arrangement has a useful trade-off. I can shut the workstation down after a job and keep my usual services running. If Armbian loses power, I also lose my remote wake path, even if the Z6 is still serving applications.

## A sleeping workstation is an awkward uptime metric

For the four always-on hosts, losing contact is worth investigating. For the workstation, the same observation could mean I finished a job and switched it off.

Imagine a dashboard that expects all five hosts to respond at all times. Every evening I shut down the workstation, it would report four out of five hosts online. That’s 80% even when everything is working exactly as intended.

I’d rather track the workstation separately. A deliberate shutdown can be shown as **standby**. A missing signal with no record of intent should stay **unknown**. After I request a wake-up, the useful measurement is how long it takes to become ready.

## What I watch in Grafana

On December 13, my dashboard showed 67 running containers across the four monitored hosts. The total is a useful starting point. It tells me much less about whether a particular application works.

If a page stops loading, I want three different answers. Can I reach the page? Is the host reporting metrics? Did a container restart around the same time? Each question narrows down where to look next. A healthy host alone can’t answer the first one.

That’s also why the [homelab dashboard](/homelab/#status) separates infrastructure data from service availability. A timestamped snapshot can describe the lab at a particular moment. Reporting uptime over a month takes a history of actual checks.

## What I’d measure next

I’d like to record wake requests, successful starts and shutdowns. That would let me compare time spent computing with time spent waiting for the machine to start.

For energy use, I’d start with a power meter at the wall. A CPU model and a GPU spec sheet can’t tell me how much power the whole workstation draws while idle. Measuring it would give me a way to put a number on the benefit of switching it off.
