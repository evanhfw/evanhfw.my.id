"""Publish aggregated metrics. No raw labels leave the tailnet."""
import json
import math
import os
import subprocess
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

hosts = os.environ['HOSTS'].split(',')
if len(set(hosts)) != 4:
    raise ValueError('Expected four distinct hosts')


def query(expr):
    url = os.environ['PROMETHEUS_URL'].rstrip('/') + '/api/v1/query?'
    with urllib.request.urlopen(url + urllib.parse.urlencode({'query': expr}), timeout=10) as r:
        rows = json.load(r)['data']['result']
    result = {}
    for row in rows:
        host = row['metric'].get('host')
        value = float(row['value'][1])
        if host in hosts and math.isfinite(value):
            result[host] = round(value, 1)
    return result


up = query('up{job="node"} and (time() - timestamp(up{job="node"}) < 120)')
cpu = query('100 * (1 - avg by(host)(rate(node_cpu_seconds_total{job="node", mode="idle"}[5m])))')
ram = query('100 * (1 - node_memory_MemAvailable_bytes{job="node"} / node_memory_MemTotal_bytes{job="node"})')
running_expr = 'docker_n_containers_running and on(host) (up{job="telegraf"} == 1)'
containers = query(running_expr)
docker = hosts[:3]
disk = query('100 * (1 - node_filesystem_free_bytes{job="node",mountpoint="/"} / node_filesystem_size_bytes{job="node",mountpoint="/"})')
uptime = query('floor((time() - node_boot_time_seconds{job="node"}) / 60)')
temperature = query('node_hwmon_temp_celsius{chip="platform_coretemp_0",sensor="temp1"} or node_thermal_zone_temp{type="cpu-thermal"}')
def total(values):
    if all(h in values and h in containers for h in docker):
        return round(sum(values[h] for h in docker))


def traffic(direction):
    # One estimate per completed hour. Exclude virtual bridges and tunnels.
    expr = ('sum by(host)(increase(node_network_' + direction +
            '_bytes_total{job="node",device=~"eth[0-9]+|en.+|wlan[0-9]+"}[1h]))')
    return hourly(expr, hosts, 1e6)


def hourly(expr, group, divisor=1):
    end = int(time.time()) // 3600 * 3600
    start = end - 167 * 3600
    params = urllib.parse.urlencode(dict(query=expr, start=start, end=end, step=3600))
    url = os.environ['PROMETHEUS_URL'].rstrip('/') + '/api/v1/query_range?' + params
    with urllib.request.urlopen(url, timeout=12) as response:
        rows = json.load(response)['data']['result']
    by_host = {row['metric']['host']: dict(row['values']) for row in rows if row['metric'].get('host') in hosts}
    result = []
    for t in range(start, end+1, 3600):
        values = [float(by_host.get(h, {}).get(t, 'nan')) for h in group]
        result.append(round(sum(values)/divisor, 2) if all(map(math.isfinite, values)) else None)
    return result


def workstation():
    name = os.getenv('WORKSTATION')
    if not name:
        return None
    try:
        status = json.loads(subprocess.check_output(['tailscale', 'status', '--json'], timeout=5))
        if status.get('BackendState') != 'Running' or not status['Self']['Online']:
            return None
        peer = next(p for p in status['Peer'].values() if p['DNSName'].split('.')[0].lower() == name.lower())
        if not peer['Online'] and peer.get('LastSeen', '0001').startswith('20'):
            last = datetime.fromisoformat(peer['LastSeen'].replace('Z', '+00:00'))
            return False, max(0, int((time.time()-last.timestamp())//3600))
        return peer['Online'], None
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, StopIteration, TypeError):
        return None


def sensor(key):
    # Optional scalar or single-series PromQL. Never forward labels.
    if not os.getenv(key):
        return None
    url = os.environ['PROMETHEUS_URL'].rstrip('/') + '/api/v1/query?'
    with urllib.request.urlopen(url + urllib.parse.urlencode({'query': os.environ[key]}), timeout=5) as r:
        data = json.load(r)['data']
    if data['resultType'] == 'scalar':
        value = float(data['result'][1])
    elif data['resultType'] == 'vector' and len(data['result']) == 1:
        value = float(data['result'][0]['value'][1])
    else:
        return None
    return round(value, 2) if math.isfinite(value) else None



if not up:
    raise RuntimeError('No fresh node samples')


def node(host):
    online = bool(up[host]) if host in up else None
    return dict(online=online, cpu=cpu.get(host) if online else None,
                ram=ram.get(host) if online else None,
                disk=disk.get(host) if online else None, uptime=uptime.get(host) if online else None,
                temperature=temperature.get(host) if online else None)


state, last_seen = workstation() or (None, None)
snapshot = dict(updatedAt=datetime.now(timezone.utc).isoformat(timespec='seconds'),
                nodes=[node(h) for h in hosts],
                containers=total(containers), byHost=[containers.get(h) for h in docker],
                workstation=state, lastSeenHours=last_seen)
for field, key in [('watts', 'POWER_QUERY'), ('gpu', 'GPU_QUERY'),
                   ('energy', 'ENERGY_KWH_QUERY'), ('wakes', 'WAKE_COUNT_QUERY')]:
    try:
        snapshot[field] = sensor(key)
    except (OSError, ValueError, KeyError):
        snapshot[field] = None
try:
    snapshot['containerHistory'] = hourly(running_expr, docker)
    restarts = query('sum by(host)(increase(docker_container_status_restart_count[24h])) '
                     'and on(host) (docker_n_containers_running offset 24h)')
    snapshot['restarts24h'] = total(restarts)
except (OSError, ValueError, KeyError):
    pass
try:
    snapshot.update(rx=traffic('receive'), tx=traffic('transmit'))
except (OSError, ValueError, KeyError):
    pass  # Keep current readings even if historical queries fail.
body = json.dumps(snapshot).encode()
if 'PUBLISH_URL' in os.environ:
    url = os.environ['PUBLISH_URL']
    if not url.startswith(('https://', 'http://127.0.0.1:')):
        raise ValueError('HTTPS required')
    req = urllib.request.Request(url, body, {'Content-Type': 'application/json',
                                           'User-Agent': 'PortfolioMetrics/1.0 (+https://evanhfw.my.id/status)',
                                           'Authorization': 'Bearer ' + os.environ['PUBLISH_TOKEN']})
    with urllib.request.urlopen(req, timeout=15) as response:
        if response.status != 204:
            raise RuntimeError('Unexpected response')
else:
    print(body.decode())
