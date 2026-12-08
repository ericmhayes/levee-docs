import React from "react";
import { Nav, Footer } from "./Layout.jsx";

function Code({ children }) {
  return (
    <pre className="my-4 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-teal-200">
      <code>{children}</code>
    </pre>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-white/5 pt-10 mt-10 first:border-0 first:mt-0 first:pt-0">
      <h2 className="text-2xl font-semibold text-white">{title}</h2>
      <div className="mt-4 space-y-3 text-slate-300 leading-relaxed">{children}</div>
    </section>
  );
}

const TOC = [
  ["overview", "Overview"],
  ["install", "Install"],
  ["quickstart", "Quick start"],
  ["commands", "Commands & flags"],
  ["checks", "Checks"],
  ["output", "Output & exit codes"],
  ["config", "Configuration"],
  ["ci", "CI integration"],
  ["dashboard", "Dashboard"],
  ["how", "How it works"],
  ["coverage", "Guidance coverage"],
];

const CHECKS = [
  ["TFP002", "Loose version pins", "High / Medium", "Constraints (~>, >=, or none) that can resolve to a newer release. Suggests the exact pin — or the safe pre-cutoff version when the locked one is post-cutoff."],
  ["TFP003", "Auto-upgrade mechanisms", "High / Low", "Dependabot, Renovate, `terraform init -upgrade`, unpinned setup, and CI `init` without `-lockfile=readonly`."],
  ["TFP004", "Weak lock hygiene", "High / Medium", "Missing lock file, gitignored lock, zh:-only hashes, or a provider absent from the lock. Emits an exact per-root `terraform providers lock` command."],
  ["TFP005", "Post-cutoff releases", "Critical / High", "A locked provider published after the compromise cutoff. Names the newest safe pre-cutoff version to roll back to."],
  ["TFP006", "Indicators of compromise", "Critical / High", "Attacker probe branches, planted files (zz_probe_*), and network IOCs in file contents."],
];

const CONFIG = `cutoff: "2026-12-05"       # provenance boundary (RFC3339 or YYYY-MM-DD)
fail_on: high              # critical|high|medium|low|never
offline: false             # snapshot + cache only, no network

disable: [TFP004]          # rule IDs to skip entirely

severity_overrides:
  TFP003: medium

ignore:                    # every set field must match
  - rule: TFP006
    path: "docs/**"        # glob against the finding's file/root; ** is recursive
    match: "sandbox.test"  # substring of the message (optional)
    reason: "example URL in docs"`;

const ACTION = `name: levee
on: [pull_request]
permissions:
  contents: read
  security-events: write
jobs:
  levee:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ericmhayes/levee@v0.1.0
        with:
          path: .
          fail-on: high
      - uses: github/codeql-action/upload-sarif@v3
        if: always()
        with:
          sarif_file: levee.sarif`;

const COVERAGE = [
  ["Pin exact provider versions", true, "TFP002"],
  ["Commit .terraform.lock.hcl", true, "TFP004"],
  ["Freeze auto-upgrades", true, "TFP003"],
  ["Avoid post-cutoff releases", true, "TFP005"],
  ["Prefer h1: over zh: hashes", true, "TFP004"],
  ["Watch IOCs", true, "TFP006"],
  ["Regenerate cross-platform hashes", true, "TFP004 (exact command)"],
  ["CI terraform init -lockfile=readonly", true, "TFP003"],
  ["Mirror / out-of-band signature verification", true, "hardening notes"],
];

export default function Docs() {
  return (
    <div className="min-h-screen">
      <Nav />
      <div className="mx-auto max-w-6xl px-6 py-12 grid gap-10 md:grid-cols-[200px_1fr]">
        {/* TOC */}
        <aside className="hidden md:block">
          <nav className="sticky top-24 space-y-1 text-sm">
            <div className="mb-3 text-xs font-semibold uppercase tracking-widest text-teal-400">Documentation</div>
            {TOC.map(([id, label]) => (
              <button
                key={id}
                onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })}
                className="block w-full rounded px-2 py-1 text-left text-slate-400 hover:bg-white/5 hover:text-white"
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="min-w-0">
          <h1 className="text-4xl font-semibold tracking-tight text-white">Levee documentation</h1>
          <p className="mt-3 text-lg text-slate-300">
            A static Terraform supply-chain scanner for the December 2026 HashiCorp
            release-key compromise (HCSEC-2026-64).
          </p>

          <Section id="overview" title="Overview">
            <p>
              Stolen release signing keys mean a tampered future provider release can
              carry a valid signature — so signatures alone no longer prove authenticity.
              Levee shifts trust to <em>provenance</em>: it flags releases published after
              the compromise cutoff, loose pins, auto-upgrade mechanisms, weak lock files,
              and the published indicators of compromise. It <strong>never runs Terraform</strong>
              and works fully offline for the affected providers.
            </p>
          </Section>

          <Section id="install" title="Install">
            <Code>{`go install github.com/ericmhayes/levee/cmd/levee@latest

# or from source
git clone https://github.com/ericmhayes/levee && cd levee
go build -o levee ./cmd/levee`}</Code>
            <p>Pre-built binaries and checksums are on the GitHub releases page.</p>
          </Section>

          <Section id="quickstart" title="Quick start">
            <Code>{`levee                 # scan the current directory
levee ./infra         # scan a path
levee serve ./infra   # dashboard at http://127.0.0.1:7474`}</Code>
          </Section>

          <Section id="commands" title="Commands & flags">
            <p><code className="text-teal-300">levee scan [path]</code> — the default command (bare <code className="text-teal-300">levee</code> is an alias).</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-400">
                  <tr><th className="py-2 pr-4">Flag</th><th className="py-2 pr-4">Default</th><th className="py-2">Description</th></tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {[
                    ["--format", "table", "table | json | sarif"],
                    ["--fail-on", "high", "lowest severity that exits non-zero (or never)"],
                    ["--cutoff", "incident date", "provenance cutoff (YYYY-MM-DD or RFC3339)"],
                    ["--offline", "false", "snapshot + cache only, no network"],
                    ["--config", "<path>/.levee.yml", "path to a config file"],
                    ["-o, --output", "stdout", "write the report to a file"],
                    ["--addr (serve)", "127.0.0.1:7474", "dashboard listen address"],
                  ].map(([f, d, desc]) => (
                    <tr key={f}><td className="py-2 pr-4 font-mono text-teal-300">{f}</td><td className="py-2 pr-4 text-slate-400">{d}</td><td className="py-2">{desc}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="checks" title="Checks">
            <div className="space-y-4">
              {CHECKS.map(([id, name, sev, desc]) => (
                <div key={id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-teal-500/15 px-2 py-0.5 font-mono text-sm text-teal-300">{id}</span>
                    <span className="font-semibold text-white">{name}</span>
                    <span className="ml-auto text-xs text-slate-400">{sev}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{desc}</p>
                </div>
              ))}
            </div>
            <p className="text-sm text-slate-400">Severity is higher for incident-affected providers (the <code>hashicorp/</code> namespace). Every finding carries the exact file:line, provider, version, and a concrete fix.</p>
          </Section>

          <Section id="output" title="Output & exit codes">
            <p><strong>table</strong> (themed flood gauge), <strong>json</strong> (dashboard schema), <strong>sarif</strong> (GitHub code scanning).</p>
            <ul className="list-disc pl-6">
              <li><code className="text-teal-300">0</code> — no findings at/above <code>--fail-on</code></li>
              <li><code className="text-teal-300">1</code> — findings at/above the threshold (gate failed)</li>
              <li><code className="text-teal-300">2</code> — tool error</li>
            </ul>
            <p>A network failure never causes exit 2 — online checks degrade to offline and emit an informational finding instead of a false pass.</p>
          </Section>

          <Section id="config" title="Configuration — .levee.yml">
            <Code>{CONFIG}</Code>
            <p>An ignore rule with no <code>rule</code>/<code>path</code>/<code>match</code> is rejected — it would silently disable the scanner.</p>
          </Section>

          <Section id="ci" title="CI integration">
            <p>GitHub Action (uploads SARIF even when the gate fails):</p>
            <Code>{ACTION}</Code>
            <p>pre-commit:</p>
            <Code>{`repos:
  - repo: https://github.com/ericmhayes/levee
    rev: v0.1.0
    hooks:
      - id: levee`}</Code>
          </Section>

          <Section id="dashboard" title="Dashboard">
            <Code>{`levee serve ./infra   # http://127.0.0.1:7474`}</Code>
            <p>A flood-control console — a flood gauge with the cutoff as a high-water line, a breach log, per-root embankment cards, and the provider inventory. The UI is compiled into the binary; no Node runtime.</p>
          </Section>

          <Section id="how" title="How it works">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Static parsing only</strong> — parses the lock file, <code>*.tf</code>, and <code>*.tf.json</code> with HashiCorp's HCL libraries. Never runs Terraform.</li>
              <li><strong>The snapshot is the trust anchor</strong> — release dates come from a committed, pre-incident snapshot that is authoritative and never overwritten by the cache or live API. Tampering shows up as a git diff when regenerated.</li>
              <li><strong>Provenance over signatures</strong> — TFP005 trusts <em>when</em> a release was published, the one signal stolen keys can't forge.</li>
              <li><strong>The gate never goes blind</strong> — unknown dates become informational findings.</li>
            </ul>
          </Section>

          <Section id="coverage" title="Guidance coverage">
            <p>Levee operationalizes the Terraform-provider guidance from HCSEC-2026-64 and vendor advisories:</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-white/5">
                  {COVERAGE.map(([action, ok, where]) => (
                    <tr key={action}>
                      <td className="py-2 pr-4">{action}</td>
                      <td className="py-2 pr-4 text-teal-400">{ok ? "✓" : "—"}</td>
                      <td className="py-2 font-mono text-xs text-slate-400">{where}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </main>
      </div>
      <Footer />
    </div>
  );
}
