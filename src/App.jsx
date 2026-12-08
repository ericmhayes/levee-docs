import React from "react";
import LeveeDashboard, { MOCK_REPORT } from "./LeveeDashboard.jsx";

const GITHUB = "https://github.com/ericmhayes/levee";
const TEAL = "#1FA0B6";

function Nav() {
  return (
    <nav className="sticky top-0 z-20 backdrop-blur bg-[#0b1620]/80 border-b border-white/5">
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-3">
          <img src="/levee-icon-animated.svg" alt="" className="h-8 w-8" />
          <span className="text-lg font-semibold tracking-tight">Levee</span>
        </a>
        <div className="flex items-center gap-6 text-sm text-slate-300">
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#checks" className="hover:text-white">Checks</a>
          <a href="#dashboard" className="hover:text-white">Dashboard</a>
          <a
            href={GITHUB}
            className="rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white hover:bg-white/20"
          >
            GitHub
          </a>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header id="top" className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{ background: `radial-gradient(60% 60% at 50% 0%, ${TEAL}22, transparent)` }}
      />
      <div className="relative mx-auto max-w-4xl px-6 pt-20 pb-16 text-center">
        <img src="/levee-icon-animated.svg" alt="Levee" className="mx-auto h-28 w-28" />
        <h1 className="mt-8 text-4xl sm:text-5xl font-semibold tracking-tight text-white">
          Hold back the flood of compromised
          <br className="hidden sm:block" /> Terraform releases
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-300">
          A static supply-chain scanner for the December 2026 HashiCorp release-key
          compromise. When the signing keys are stolen, a valid signature proves nothing —
          Levee shifts trust to <em>provenance</em>: did this release exist before the breach?
        </p>

        <div className="mx-auto mt-8 max-w-xl">
          <code className="block rounded-xl border border-white/10 bg-black/40 px-5 py-3 text-left font-mono text-sm text-teal-300">
            <span className="select-none text-slate-500">$ </span>
            go install github.com/ericmhayes/levee/cmd/levee@latest
          </code>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <a
            href={GITHUB}
            className="rounded-xl bg-teal-500 px-5 py-2.5 font-semibold text-[#06242b] hover:bg-teal-400"
          >
            View on GitHub
          </a>
          <a
            href="#dashboard"
            className="rounded-xl border border-white/15 px-5 py-2.5 font-semibold text-white hover:bg-white/5"
          >
            See the dashboard
          </a>
        </div>
      </div>
    </header>
  );
}

function How() {
  const points = [
    {
      t: "Signatures aren't enough",
      d: "The attackers hold HashiCorp's release signing keys. A tampered future release can carry a perfectly valid signature.",
    },
    {
      t: "Trust the timeline instead",
      d: "Levee flags provider releases published after the compromise cutoff — the one signal stolen keys can't forge.",
    },
    {
      t: "Pin, freeze, detect",
      d: "It finds loose version pins, auto-upgrade mechanisms, weak lock files, and the published indicators of compromise.",
    },
  ];
  return (
    <section id="how" className="mx-auto max-w-6xl px-6 py-20">
      <h2 className="text-center text-sm font-semibold uppercase tracking-widest text-teal-400">
        Why Levee exists
      </h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {points.map((p) => (
          <div key={p.t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <h3 className="text-lg font-semibold text-white">{p.t}</h3>
            <p className="mt-2 text-slate-300">{p.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Checks() {
  const rows = [
    ["TFP002", "Loose version pins that could resolve to a post-cutoff release"],
    ["TFP003", "Auto-upgrade mechanisms (Dependabot, Renovate, terraform init -upgrade)"],
    ["TFP004", "Weak lock hygiene: missing or gitignored lock, zh-only hashes"],
    ["TFP005", "Provider release published after the compromise cutoff"],
    ["TFP006", "Indicators of compromise: probe branches, planted files, network IOCs"],
  ];
  return (
    <section id="checks" className="mx-auto max-w-5xl px-6 py-10">
      <h2 className="text-center text-2xl font-semibold text-white">What it checks</h2>
      <div className="mt-8 divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10">
        {rows.map(([id, d]) => (
          <div key={id} className="flex items-center gap-4 bg-white/[0.02] px-5 py-4">
            <span className="shrink-0 rounded-md bg-teal-500/15 px-2.5 py-1 font-mono text-sm text-teal-300">
              {id}
            </span>
            <span className="text-slate-200">{d}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function DashboardDemo() {
  return (
    <section id="dashboard" className="mx-auto max-w-7xl px-4 py-20">
      <h2 className="text-center text-2xl font-semibold text-white">The flood-control console</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-slate-300">
        Run <code className="font-mono text-teal-300">levee serve</code> for a live dashboard of
        any repo. Here it is on a demo report.
      </p>
      <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
        <LeveeDashboard report={MOCK_REPORT} demoControls={false} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 py-10 text-center text-sm text-slate-400">
      <div className="flex items-center justify-center gap-2">
        <img src="/levee-icon-animated.svg" alt="" className="h-5 w-5" />
        <span>Levee</span>
      </div>
      <p className="mt-3">
        Open source · MIT ·{" "}
        <a href={GITHUB} className="text-teal-400 hover:underline">
          github.com/ericmhayes/levee
        </a>
      </p>
      <p className="mt-1 text-slate-500">leveescan.com</p>
    </footer>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <Hero />
      <How />
      <Checks />
      <DashboardDemo />
      <Footer />
    </div>
  );
}
