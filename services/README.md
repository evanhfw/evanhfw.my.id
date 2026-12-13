# Portfolio metrics

The publisher queries Prometheus over the tailnet. HOSTS is a comma-separated list in display order (Jakarta, Singapore, MyBook Z6, Armbian). The first three provide Telegraf Docker counts. Do not commit host labels, private addresses or tokens. Without PUBLISH_URL the publisher prints the sanitized snapshot locally.

## Local preview

From the repository root, generate a random PUBLISH_TOKEN in services/metrics-api/.dev.vars (ignored, mode 600). Start the local Worker with:

    npx wrangler@4 dev --config services/metrics-api/wrangler.jsonc --local --test-scheduled --port 8791

Export HOSTS, PROMETHEUS_URL, PUBLISH_TOKEN and PUBLISH_URL=http://127.0.0.1:8791/api/status in a separate shell. Run:

    python3 services/metrics-publisher/publish.py
    curl http://127.0.0.1:8791/cdn-cgi/handler/scheduled
    PUBLIC_STATUS_URL=http://127.0.0.1:8791/api/status npm run build
    npm run preview

The scheduled handler measures the public portfolio from the environment executing the Worker. Local samples stay in local KV. The frontend refreshes every minute. Snapshots are delayed at ten minutes and hidden at thirty. Site checks are counted separately. Missing checks are excluded from uptime.

## Production

The separate portfolio-metrics Worker handles only https://evanhfw.my.id/api/status on the portfolio domain. The frontend uses the same-origin /api/status default. Leave PUBLIC_STATUS_URL unset for production. The root Wrangler configuration deploys the static site separately.

Deploy metrics changes with `npx wrangler@4 deploy --config services/metrics-api/wrangler.jsonc`. Keep the existing STATUS namespace to preserve probe history. The Worker secret PUBLISH_TOKEN must match the publisher token on Jakarta. Never expose the token in a public build variable. Verify unauthorized POST returns 401 and GET returns the latest snapshot.

On Jakarta install publish.py under /opt/portfolio-metrics, the two units in /etc/systemd/system, and the four publisher variables in root-only /etc/portfolio-metrics.env (0600). Run systemctl daemon-reload, start portfolio-metrics.service and inspect the public JSON before enabling portfolio-metrics.timer with --now. Disable the timer to stop publication. The Worker probes the public homepage separately every five minutes. The probe is not independent of Cloudflare.

## Measurements and privacy

Set WORKSTATION to the short MagicDNS name to enable peer observations. The publisher must have read access to the local Tailscale status command. It publishes current connectivity and hours since last seen. The Worker keeps seven days of five-minute observations with the snapshot in KV. Its public response exposes daily totals, weekly totals by hour of day (WIB), and reconnect counts for that history. Missing slots never count as offline. A tailnet reconnect is not a power event.

Optional PromQL variables must return a single scalar or series. GPU_QUERY is utilization in percent, POWER_QUERY is watts, ENERGY_KWH_QUERY is energy consumed over 24 hours in kWh, and WAKE_COUNT_QUERY is a whole number of confirmed wake requests over seven days. Leave these unset when no trustworthy meter or event counter exists.

The public API includes per-node utilization, temperature where available, uptime, per-host running container counts, hourly totals for three Docker hosts, estimated 24-hour restarts from Prometheus counter increases, and hourly network totals for the last 168 completed hours. Hourly network totals require samples for all four hosts and include traffic between hosts. Hostnames, addresses, container names and raw peer history must stay private. Only the public portfolio has an HTTP probe.

Run node --test services/metrics-api/tests/worker.test.mjs to check the contract and history logic.
The Worker also retains six hours of CPU, RAM and disk samples, up to ten host and container changes over 24 hours, and exposes seven days of HTTP timings. Deploy the Worker alongside the site. Existing publishers need no changes.

## Continuous deployment

GitHub Actions deploys from main only. Use the Actions tab to run either workflow manually on main. Changing articles, UI, tests or documentation does not deploy monitoring. A workflow checks that its sources still match main before deployment.

- Changes to worker.mjs or wrangler.jsonc run metrics-worker.yml. The metrics-worker environment holds CLOUDFLARE_ACCOUNT_ID as a variable and CLOUDFLARE_API_TOKEN as a secret. Scope the token to Workers Scripts edit for the account, Workers Routes edit and Zone read for the portfolio zone. Keep PUBLISH_TOKEN in Cloudflare and on the server only.
- Changes to publish.py run publisher.yml. The metrics-publisher environment holds TS_CLIENT_ID and TS_AUDIENCE as variables, plus DEPLOY_SSH_KEY, DEPLOY_HOST (tailnet IPv4) and DEPLOY_KNOWN_HOSTS as secrets. Pin the Ed25519 host key through an existing trusted session. Restrict both environments to the main branch.
- Configure Tailscale OpenID Connect with issuer https://token.actions.githubusercontent.com and the repository's immutable subject prefix from the GitHub Actions OIDC customization API followed by `:environment:metrics-publisher`. Require ref `refs/heads/main`. Grant auth_keys write for tag:portfolio-ci only. Allow that tag to reach only publisher TCP 22. Check for overlapping wildcard rules.

The portfolio-deploy system account uses a root-owned authorized_keys file with restrict, a tailnet source restriction and forced command /usr/bin/sudo -n /usr/local/sbin/deploy-portfolio-metrics. Sudo permits only that root-owned command without arguments. Install deploy-publisher there manually after review, mode 0755. Systemd units and the helper are outside automatic deployment. The helper checks the digest, compiles as nobody, atomically replaces publish.py, and restores publish.py.previous on service failure. Deploy access allows running code with publisher service credentials, so review changes to main carefully. Revert the relevant commit on main to roll back a successful release.
