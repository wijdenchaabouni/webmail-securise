const fs = require('fs');
const path = require('path');
const root = process.argv[2] || 'reports';

function find(dir, name) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = find(p, name); if (r) return r; }
    else if (e.name === name) return p;
  }
  return null;
}
function load(name) {
  const p = find(root, name);
  return p ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}
function count(items, levels) {
  const c = Object.fromEntries(levels.map(l => [l, 0]));
  for (const i of items) if (i in c) c[i]++;
  return c;
}

const lines = ['# TYPE security_findings gauge'];
function emit(tool, c) {
  for (const [sev, n] of Object.entries(c))
    lines.push(`security_findings{tool="${tool}",severity="${sev}"} ${n}`);
}

const sg = load('semgrep.json');
if (sg) emit('semgrep', count((sg.results || []).map(r => r.extra.severity.toLowerCase()), ['error', 'warning', 'info']));

const tv = load('trivy.json');
if (tv) emit('trivy', count((tv.Results || []).flatMap(r => r.Vulnerabilities || []).map(v => v.Severity.toLowerCase()), ['critical', 'high', 'medium', 'low']));

const zap = load('report_json.json');
if (zap) {
  const names = { '3': 'high', '2': 'medium', '1': 'low', '0': 'info' };
  emit('zap', count((zap.site || []).flatMap(s => s.alerts || []).map(a => names[String(a.riskcode)] || 'info'), ['high', 'medium', 'low', 'info']));
}

lines.push('# TYPE security_last_scan_timestamp_seconds gauge',
           `security_last_scan_timestamp_seconds ${Math.floor(Date.now() / 1000)}`);

fetch('http://localhost:9091/metrics/job/security_pipeline', { method: 'PUT', body: lines.join('\n') + '\n' })
  .then(r => console.log('Pushgateway:', r.status, '\n' + lines.join('\n')))
  .catch(e => { console.error(e); process.exit(1); });