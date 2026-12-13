# Portfolio metrics

The publisher queries Prometheus over the tailnet. HOSTS is a comma-separated list in display order (Jakarta, Singapore, MyBook Z6, Armbian). The first three provide Telegraf Docker counts. Do not commit host labels, private addresses or tokens. Without PUBLISH_URL the publisher prints the sanitized snapshot locally.

## Local preview

From the repository root, generate a random PUBLISH_TOKEN in monitoring/.dev.vars (ignored, mode 600). Start the local Worker with:

    npx wrangler@4 dev --config monitoring/wrangler.jsonc --local --test-scheduled --port 8791

Export HOSTS, PROMETHEUS_URL, PUBLISH_TOKEN and PUBLISH_URL=http://127.0.0.1:8791/api/status in a separate shell. Run:

    python3 monitoring/publish.py
    curl http://127.0.0.1:8791/cdn-cgi/handler/scheduled
    PUBLIC_STATUS_URL=http://127.0.0.1:8791/api/status npm run build
    npm run preview

The scheduled handler measures the public portfolio from the environment executing the Worker. Local samples stay in local KV. The frontend refreshes every minute. Snapshots are delayed at ten minutes and hidden at thirty. Site checks are counted separately. Missing checks are excluded from uptime.

## Production

The separate portfolio-metrics Worker handles only https://evanhfw.my.id/api/status on the portfolio domain. The frontend uses the same-origin /api/status default. Leave PUBLIC_STATUS_URL unset for production. The root Wrangler configuration deploys the static site separately.

Deploy metrics changes with `npx wrangler@4 deploy --config monitoring/wrangler.jsonc`. Keep the existing STATUS namespace to preserve probe history. The Worker secret PUBLISH_TOKEN must match the publisher token on Jakarta. Never expose the token in a public build variable. Verify unauthorized POST returns 401 and GET returns the latest snapshot.

On Jakarta install publish.py under /opt/portfolio-metrics, the two units in /etc/systemd/system, and the four publisher variables in root-only /etc/portfolio-metrics.env (0600). Run systemctl daemon-reload, start portfolio-metrics.service and inspect the public JSON before enabling portfolio-metrics.timer with --now. Disable the timer to stop publication. The Worker probes the public homepage separately every five minutes. The probe is not independent of Cloudflare.

## Measurements and privacy

Set WORKSTATION to the short MagicDNS name to enable peer observations. The publisher must have read access to the local Tailscale status command. It publishes current connectivity and hours since last seen. The Worker keeps seven days of five-minute observations with the snapshot in KV. Its public response exposes daily totals, weekly totals by hour of day (WIB), and reconnect counts for that history. Missing slots never count as offline. A tailnet reconnect is not a power event.

Optional PromQL variables must return a single scalar or series. GPU_QUERY is utilization in percent, POWER_QUERY is watts, ENERGY_KWH_QUERY is energy consumed over 24 hours in kWh, and WAKE_COUNT_QUERY is a whole number of confirmed wake requests over seven days. Leave these unset when no trustworthy meter or event counter exists.

The public API includes per-node utilization, temperature where available, uptime, per-host running container counts, hourly totals for three Docker hosts, estimated 24-hour restarts from Prometheus counter increases, and hourly network totals for the last 168 completed hours. Hourly network totals require samples for all four hosts and include traffic between hosts. Hostnames, addresses, container names and raw peer history must stay private. Only the public portfolio has an HTTP probe.

Run node --test monitoring/worker.test.mjs to check the contract and history logic.
The Worker also retains six hours of CPU, RAM and disk samples, up to ten host and container changes over 24 hours, and exposes seven days of HTTP timings. Deploy the Worker alongside the site. Existing publishers need no changes.
