set -eu

host=$(tailscale status --json | bun -p 'JSON.parse(require("node:fs").readFileSync(0)).Self.DNSName.replace(/\.$/, "")')
test -n "$host"

bun run dev --background --host 127.0.0.1 --port 4322 --allowed-hosts "$host"
echo "Tailnet preview: https://$host:4321/writing"
