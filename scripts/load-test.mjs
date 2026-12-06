#!/usr/bin/env node
// Load test for the BrewForge API. No dependencies; Node 18 or newer.
//
//   node scripts/load-test.mjs --url https://brewforge.site/api/v1 --path /system/health \
//        --stages 10x20s,30x20s,60x20s [--user admin --password ...] [--out report.json]
//
// Each stage is <concurrent clients>x<seconds>. Every client sends GET requests one after another.
// The report gives requests per second, latency percentiles and status codes per stage, so you can
// see where the API starts answering 429 (a client too fast) or 503 (the whole API full).
// Running it against the live server slows real users down while it runs.

import { writeFileSync } from 'node:fs'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith('--') ? [...pairs, [arg.slice(2), all[i + 1]?.startsWith('--') ? 'true' : all[i + 1]]] : pairs), []),
)
const base = (args.url ?? 'http://localhost:5113/api/v1').replace(/\/$/, '')
const path = args.path ?? '/system/health'
const stages = (args.stages ?? '5x10s,20x10s,50x10s').split(',').map((s) => {
  const m = /^(\d+)x(\d+)s$/.exec(s.trim())
  if (!m) throw new Error(`Stage "${s}" should look like 20x30s`)
  return { clients: Number(m[1]), seconds: Number(m[2]) }
})

async function login() {
  if (!args.user) return null
  const password = args.password ?? process.env.BREWFORGE_PASSWORD
  if (!password) throw new Error('Give --password or set BREWFORGE_PASSWORD')
  const res = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: args.user, password }) })
  if (!res.ok) throw new Error(`Login failed: ${res.status}`)
  return (await res.json()).accessToken
}

const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))] : 0)

async function runStage(stage, token) {
  const deadline = performance.now() + stage.seconds * 1000
  const times = []
  const statuses = {}
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const client = async () => {
    while (performance.now() < deadline) {
      const t0 = performance.now()
      let status = 'error'
      try {
        const res = await fetch(base + path, { headers })
        await res.arrayBuffer()
        status = String(res.status)
      } catch {
        // counted as "error"
      }
      times.push(performance.now() - t0)
      statuses[status] = (statuses[status] ?? 0) + 1
    }
  }
  const started = performance.now()
  await Promise.all(Array.from({ length: stage.clients }, client))
  const seconds = (performance.now() - started) / 1000
  times.sort((a, b) => a - b)
  return {
    clients: stage.clients,
    seconds: Math.round(seconds * 10) / 10,
    requests: times.length,
    rps: Math.round((times.length / seconds) * 10) / 10,
    p50: Math.round(pct(times, 0.5)),
    p95: Math.round(pct(times, 0.95)),
    p99: Math.round(pct(times, 0.99)),
    statuses,
  }
}

const token = await login()
console.log(`Target ${base}${path}${token ? ` as ${args.user}` : ''}`)
const results = []
for (const stage of stages) {
  process.stdout.write(`  ${String(stage.clients).padStart(4)} clients × ${stage.seconds}s … `)
  const r = await runStage(stage, token)
  results.push(r)
  const codes = Object.entries(r.statuses).map(([k, v]) => `${k}:${v}`).join(' ')
  console.log(`${r.rps} req/s · p50 ${r.p50} ms · p95 ${r.p95} ms · p99 ${r.p99} ms · ${codes}`)
}
if (args.out) {
  writeFileSync(args.out, JSON.stringify({ target: base + path, at: new Date().toISOString(), results }, null, 2))
  console.log(`Report written to ${args.out}`)
}
