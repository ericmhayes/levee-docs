"use client";
/**
 * LeveeDashboard — the flagship screen for Levee.
 *
 * One self-contained component. Tailwind for layout and styling, inline SVG for
 * the gauge and embankment art, no data fetching. Pass Levee's JSON output as
 * the `report` prop; with no prop it renders MOCK_REPORT.
 *
 * Next.js (app router):
 *   // app/levee/page.jsx
 *   import LeveeDashboard from "@/components/LeveeDashboard";
 *   export default function Page() { return <LeveeDashboard />; }
 *
 * Requires Tailwind v3 or v4 with this file in your content globs. Colors come
 * from CSS variables set on the root element, so no tailwind.config changes.
 */
import React, { useEffect, useId, useMemo, useState } from "react";

/* ───────────────────────────── data ───────────────────────────── */

export const MOCK_REPORT = {
  schema_version: 1,
  tool: { name: "levee", version: "0.1.0" },
  policy: { cutoff: "2026-12-05T00:00:00Z", offline: true },
  summary: { critical: 1, high: 3, medium: 2, low: 1, verdict: "BREACHED" },
  inventory: [
    {
      root: "envs/prod",
      providers: [
        { source: "registry.terraform.io/hashicorp/aws", locked_version: "5.72.0", constraint: "~> 5.0", past_cutoff: true, has_h1: true, in_lock: true },
        { source: "registry.terraform.io/hashicorp/random", locked_version: "3.6.3", constraint: "~> 3.6", past_cutoff: false, has_h1: true, in_lock: true },
        { source: "registry.terraform.io/datadog/datadog", locked_version: "3.49.0", constraint: ">= 3.40", past_cutoff: false, has_h1: false, in_lock: true },
      ],
    },
    {
      root: "envs/staging",
      providers: [
        { source: "registry.terraform.io/hashicorp/aws", locked_version: "5.70.0", constraint: "~> 5.0", past_cutoff: false, has_h1: true, in_lock: true },
        { source: "registry.terraform.io/hashicorp/google", locked_version: "6.12.0", constraint: "~> 6.0", past_cutoff: false, has_h1: true, in_lock: true },
        { source: "registry.terraform.io/hashicorp/random", locked_version: "3.6.3", constraint: ">= 3.0", past_cutoff: false, has_h1: true, in_lock: true },
      ],
    },
    {
      root: "envs/dev",
      providers: [
        { source: "registry.terraform.io/hashicorp/aws", locked_version: "5.70.0", constraint: "= 5.70.0", past_cutoff: false, has_h1: true, in_lock: true },
        { source: "registry.terraform.io/hashicorp/null", locked_version: "3.2.3", constraint: "~> 3.2", past_cutoff: false, has_h1: false, in_lock: false },
      ],
    },
  ],
  findings: [
    {
      rule_id: "TFP005",
      severity: "critical",
      root: "envs/prod",
      provider: "registry.terraform.io/hashicorp/aws",
      version: "5.72.0",
      message: "hashicorp/aws 5.72.0 was published after the 2026-12-05 cutoff.",
      remediation: "Roll back to a version published before the cutoff and re-lock.",
      location: { file: "envs/prod/versions.tf", line: 7 },
      metadata: { published_at: "2026-12-06T09:12:00Z" },
    },
    {
      rule_id: "TFP002",
      severity: "high",
      root: "envs/prod",
      provider: "registry.terraform.io/hashicorp/aws",
      message: 'hashicorp/aws is constrained "~> 5.0", which could pull a post-cutoff release.',
      remediation: 'Pin exactly: version = "5.72.0" and commit .terraform.lock.hcl.',
      location: { file: "envs/prod/versions.tf", line: 7 },
    },
    {
      rule_id: "TFP002",
      severity: "high",
      root: "envs/staging",
      provider: "registry.terraform.io/hashicorp/aws",
      message: 'hashicorp/aws is constrained "~> 5.0", which could pull a post-cutoff release.',
      remediation: 'Pin exactly: version = "5.70.0" and commit .terraform.lock.hcl.',
      location: { file: "envs/staging/versions.tf", line: 7 },
    },
    {
      rule_id: "TFP003",
      severity: "high",
      root: "envs/staging",
      message: "CI runs `terraform init -upgrade`, which ignores the lock file and can fetch a post-cutoff release.",
      remediation: "Remove -upgrade from the plan job and upgrade providers in a reviewed change.",
      location: { file: ".github/workflows/plan.yml", line: 41 },
    },
    {
      rule_id: "TFP004",
      severity: "medium",
      root: "envs/prod",
      provider: "registry.terraform.io/datadog/datadog",
      version: "3.49.0",
      message: "datadog/datadog 3.49.0 is locked without an h1 hash, so the package checksum is not verified.",
      remediation: "Run terraform providers lock for all target platforms and commit the result.",
      location: { file: "envs/prod/.terraform.lock.hcl", line: 18 },
    },
    {
      rule_id: "TFP002",
      severity: "medium",
      root: "envs/staging",
      provider: "registry.terraform.io/hashicorp/random",
      message: 'hashicorp/random is constrained ">= 3.0", an open-ended range with no upper bound.',
      remediation: 'Pin exactly: version = "3.6.3" and commit .terraform.lock.hcl.',
      location: { file: "envs/staging/versions.tf", line: 12 },
    },
    {
      rule_id: "TFP001",
      severity: "low",
      root: "envs/dev",
      provider: "registry.terraform.io/hashicorp/null",
      message: "hashicorp/null has no entry in .terraform.lock.hcl.",
      remediation: "Run terraform init and commit the updated .terraform.lock.hcl.",
      location: { file: "envs/dev/versions.tf", line: 9 },
    },
  ],
};

/** A clean repo, for the all-clear state. */
export const CLEAN_REPORT = {
  schema_version: 1,
  tool: { name: "levee", version: "0.1.0" },
  policy: { cutoff: "2026-12-05T00:00:00Z", offline: true },
  summary: { critical: 0, high: 0, medium: 0, low: 0, verdict: "HOLDING" },
  inventory: MOCK_REPORT.inventory.map((r) => ({
    root: r.root,
    providers: r.providers.map((p) => {
      const locked = p.source.endsWith("/aws") ? "5.70.0" : p.locked_version;
      return { ...p, locked_version: locked, constraint: `= ${locked}`, past_cutoff: false, has_h1: true, in_lock: true };
    }),
  })),
  findings: [],
};

/* ───────────────────────────── theme ───────────────────────────── */

const THEMES = {
  dark: {
    "--bg": "#06141a", "--panel": "#0b222b", "--panel2": "#0e2a35", "--line": "#1d4150",
    "--ink": "#ece6d6", "--muted": "#93acb5", "--teal": "#37c3d6", "--sand": "#d9c79b", "--paint": "#f2c46d",
    "--crit": "#ff6e68", "--high": "#ff9c4f", "--med": "#f2c24f", "--low": "#74bfd0",
    "--band-lo": "#2aa9be", "--band-mid": "#f2b04a", "--band-hi": "#ff6e68",
  },
  light: {
    "--bg": "#f2efe6", "--panel": "#ffffff", "--panel2": "#f8f6ef", "--line": "#d6d0bd",
    "--ink": "#12394a", "--muted": "#53686f", "--teal": "#0d7f94", "--sand": "#cdb98b", "--paint": "#a87208",
    "--crit": "#c2302b", "--high": "#b4540c", "--med": "#8f6500", "--low": "#0c6c80",
    "--band-lo": "#2aa9c0", "--band-mid": "#f0a73a", "--band-hi": "#e5483f",
  },
};

const SEV_ORDER = ["critical", "high", "medium", "low"];
const SEV = {
  critical: { label: "Critical", color: "var(--crit)", level: 0.86 },
  high: { label: "High", color: "var(--high)", level: 0.52 },
  medium: { label: "Medium", color: "var(--med)", level: 0.38 },
  low: { label: "Low", color: "var(--low)", level: 0.24 },
};
const LINE_AT = 0.58; // where the high-water line sits on the gauge (0–1)
const tint = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;
const cx = (...a) => a.filter(Boolean).join(" ");
const shortName = (s) => s.split("/").slice(-2).join("/");
const regHost = (s) => s.split("/")[0];
const fmtUtc = (iso) => iso.replace("T", " ").slice(0, 16) + " UTC";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Outfit:wght@400;500;600&display=swap');
.lv-root{font-family:'Outfit',ui-sans-serif,system-ui,sans-serif}
.lv-mono{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
@keyframes lv-wave{from{transform:translateX(0)}to{transform:translateX(-80px)}}
.lv-wave-a{animation:lv-wave 7s linear infinite}
.lv-wave-b{animation:lv-wave 11s linear infinite reverse}
.lv-lvl{transition:transform 1.8s cubic-bezier(.3,.7,.2,1)}
.lv-rise{transition:transform 1.4s cubic-bezier(.3,.7,.2,1)}
@keyframes lv-glow{
0%,100%{background-color:color-mix(in srgb,var(--crit) 9%,transparent)}
50%{background-color:color-mix(in srgb,var(--crit) 17%,transparent)}
}
.lv-glow td{animation:lv-glow 4.5s ease-in-out infinite}
@keyframes lv-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.lv-in{animation:lv-in .5s ease both}
.lv-scroll{scrollbar-width:thin;scrollbar-color:var(--line) transparent}
@media (prefers-reduced-motion:reduce){
.lv-wave-a,.lv-wave-b,.lv-glow td,.lv-in{animation:none}
.lv-lvl,.lv-rise{transition:none}
}
`;

/* ───────────────────────────── helpers ───────────────────────────── */

function useRise(target) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(target));
    return () => cancelAnimationFrame(id);
  }, [target]);
  return v;
}

function worstOf(findings) {
  for (const s of SEV_ORDER) if (findings.some((f) => f.severity === s)) return s;
  return null;
}

function buildInventory(inventory) {
  const map = new Map();
  inventory.forEach(({ root, providers }) =>
    providers.forEach((p) => {
      const key = [p.source, p.locked_version, p.constraint].join("|");
      if (!map.has(key)) map.set(key, { ...p, roots: [] });
      map.get(key).roots.push(root);
    })
  );
  return [...map.values()].sort((a, b) => Number(b.past_cutoff) - Number(a.past_cutoff) || a.source.localeCompare(b.source));
}

/* ───────────────────────────── small parts ───────────────────────────── */

function SevChip({ severity, className }) {
  const m = SEV[severity];
  return (
    <span
      className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider", className)}
      style={{ color: m.color, background: tint(m.color, 15), boxShadow: `inset 0 0 0 1px ${tint(m.color, 38)}` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

function Logo() {
  const id = "lv" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const outer = "M48 8 L82.64 28 V68 L48 88 L13.36 68 V28 Z";
  const inner = "M48 16.1 L75.64 32.05 V63.95 L48 79.9 L20.36 63.95 V32.05 Z";
  // Wide wave so the horizontal scroll (translateX -32) loops seamlessly.
  const wave =
    "M-32 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q8 6 16 0 V60 H-32 Z";
  const css = `
.${id}-lvl,.${id}-flow{transform-box:fill-box}
.${id}-lvl{animation:${id}Lvl 6s cubic-bezier(.45,0,.2,1) infinite}
.${id}-flow{animation:${id}Flow 3s linear infinite}
@keyframes ${id}Lvl{0%{transform:translateY(68px)}40%{transform:translateY(46px)}62%{transform:translateY(46px)}100%{transform:translateY(68px)}}
@keyframes ${id}Flow{0%{transform:translateX(0)}100%{transform:translateX(-32px)}}
@media (prefers-reduced-motion:reduce){.${id}-lvl,.${id}-flow{animation:none!important}}`;
  return (
    <svg viewBox="0 0 96 96" className="h-8 w-8 shrink-0" aria-hidden="true">
      <style>{css}</style>
      <defs>
        <clipPath id={`i${id}`}><path d={inner} /></clipPath>
        <clipPath id={`c${id}`}><rect width="96" height="38" /></clipPath>
      </defs>
      <g clipPath={`url(#i${id})`}>
        <g className={`${id}-lvl`} transform="translate(0 46)">
          <g className={`${id}-flow`}>
            <path d={wave} fill="var(--teal)" />
          </g>
        </g>
      </g>
      <path d={outer} fill="none" stroke="var(--ink)" strokeWidth="6.5" strokeLinejoin="round" />
      <path d={outer} fill="var(--ink)" clipPath={`url(#c${id})`} />
    </svg>
  );
}

function Panel({ className, children, ...rest }) {
  return (
    <section className={cx("rounded-2xl border border-[color:var(--line)] bg-[var(--panel)]", className)} {...rest}>
      {children}
    </section>
  );
}

function Eyebrow({ children, id }) {
  return (
    <h2 id={id} className="lv-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[color:var(--muted)]">
      {children}
    </h2>
  );
}

function ThemeToggle({ theme, setTheme }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--line)] text-[color:var(--ink)] transition-colors hover:bg-[var(--panel2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
    >
      {dark ? (
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" />
        </svg>
      )}
    </button>
  );
}

/* ───────────────────────────── status bar ───────────────────────────── */

function StatusBar({ data, theme, setTheme, sevFilter, toggleSev, demo, setDemo, showDemo }) {
  const cutoff = data.policy.cutoff.slice(0, 10);
  return (
    <header className="sticky top-0 z-20 border-b border-[color:var(--line)] bg-[color:var(--bg)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo />
          <div className="leading-tight">
            <div className="text-[19px] font-semibold tracking-tight">Levee</div>
            <div className="lv-mono text-[11px] text-[color:var(--muted)]">v{data.tool.version}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="lv-mono inline-flex items-center gap-2 rounded-full border border-[color:var(--line)] bg-[var(--panel)] px-3 py-1.5 text-[12px]">
            <span className="text-[color:var(--muted)]">cutoff</span>
            <span style={{ color: "var(--paint)" }}>{cutoff}</span>
          </span>
          <span className="lv-mono inline-flex items-center gap-2 rounded-full border border-[color:var(--line)] bg-[var(--panel)] px-3 py-1.5 text-[12px]">
            <span className="text-[color:var(--muted)]">mode</span>
            <span>{data.policy.offline ? "offline" : "online"}</span>
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2" role="group" aria-label="Filter findings by severity">
          {SEV_ORDER.map((s) => {
            const n = data.summary[s] ?? 0;
            const on = sevFilter.has(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSev(s)}
                aria-pressed={on}
                className="group flex min-w-[78px] items-baseline gap-2 rounded-xl border px-3 py-1.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
                style={{
                  borderColor: on ? SEV[s].color : "var(--line)",
                  background: on ? tint(SEV[s].color, 13) : "var(--panel)",
                }}
              >
                <span className="text-[22px] font-semibold leading-none tabular-nums" style={{ color: n ? SEV[s].color : "var(--muted)" }}>{n}</span>
                <span className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">{SEV[s].label}</span>
              </button>
            );
          })}
          {showDemo && (
            <button
              type="button"
              onClick={() => setDemo(demo === "clean" ? "report" : "clean")}
              aria-pressed={demo === "clean"}
              className="lv-mono h-9 rounded-full border border-dashed border-[color:var(--line)] px-3 text-[11px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
            >
              {demo === "clean" ? "demo: clean repo" : "demo: breached"}
            </button>
          )}
          <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
      </div>
    </header>
  );
}

/* ───────────────────────────── flood gauge ───────────────────────────── */

function FloodGauge({ level, cutoff }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const shown = useRise(level);
  const H = 360, TOP = 24, BOT = TOP + H;
  const lineY = BOT - LINE_AT * H;
  const ty = (1 - shown) * H;
  const zone = shown > LINE_AT ? "var(--band-hi)" : shown > 0.34 ? "var(--band-mid)" : "var(--band-lo)";
  const crest = "M-80 0 q20 -8 40 0" + " t40 0".repeat(7);
  const body = crest + " V420 H-80 Z";
  const ticks = Array.from({ length: 21 }, (_, i) => i);

  return (
    <svg viewBox="0 0 260 410" className="mx-auto block h-auto w-full max-w-[300px]" role="img"
      aria-label={`Flood gauge. Water is ${shown > LINE_AT ? "above" : "below"} the high-water line for ${cutoff}.`}>
      <defs>
        <clipPath id={`t${uid}`}><rect x="71" y="25" width="78" height="358" rx="13" /></clipPath>
        <mask id={`m${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width="260" height="410">
          <g transform={`translate(0 ${TOP})`}>
            <g className="lv-lvl" style={{ transform: `translateY(${ty}px)` }}>
              <g className="lv-wave-a"><path d={body} fill="#fff" /></g>
              <g className="lv-wave-b"><path d={body} fill="#fff" opacity=".5" transform="translate(0 -5)" /></g>
            </g>
          </g>
        </mask>
      </defs>

      {/* ticks */}
      {ticks.map((i) => {
        const y = BOT - (i / 20) * H;
        const major = i % 5 === 0;
        return <line key={i} x1={major ? 50 : 57} x2="64" y1={y} y2={y} stroke="var(--muted)" strokeOpacity={major ? 0.75 : 0.4} strokeWidth="1.2" />;
      })}

      {/* tube */}
      <rect x="68" y="22" width="84" height="364" rx="16" fill="var(--panel2)" stroke="var(--line)" strokeWidth="3" />
      <g clipPath={`url(#t${uid})`}>
        {/* zone bands, revealed by the water mask */}
        <g mask={`url(#m${uid})`}>
          <rect x="60" y={BOT - 0.34 * H} width="100" height={0.34 * H + 4} fill="var(--band-lo)" />
          <rect x="60" y={lineY} width="100" height={BOT - 0.34 * H - lineY} fill="var(--band-mid)" />
          <rect x="60" y={TOP - 4} width="100" height={lineY - TOP + 4} fill="var(--band-hi)" />
        </g>
        {/* crest highlight */}
        <g transform={`translate(0 ${TOP})`}>
          <g className="lv-lvl" style={{ transform: `translateY(${ty}px)` }}>
            <g className="lv-wave-a"><path d={crest} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" /></g>
          </g>
        </g>
        <rect x="80" y="30" width="3" height="346" rx="1.5" fill="#fff" opacity=".07" />
      </g>

      {/* painted high-water line */}
      <rect x="46" y={lineY - 2} width="112" height="4" rx="1" fill="var(--paint)" />
      <text x="172" y={lineY - 9} className="lv-mono" fontSize="9.5" letterSpacing=".08em" fill="var(--crit)">BREACH ZONE</text>
      <text x="172" y={lineY + 5} className="lv-mono" fontSize="10.5" fontWeight="500" fill="var(--paint)">CUTOFF</text>
      <text x="172" y={lineY + 19} className="lv-mono" fontSize="10.5" fill="var(--paint)">{cutoff}</text>

      {/* level pointer */}
      <g transform={`translate(0 ${TOP})`}>
        <g className="lv-lvl" style={{ transform: `translateY(${ty}px)` }}>
          <polygon points="156,0 168,-6.5 168,6.5" fill={zone} />
        </g>
      </g>
    </svg>
  );
}

function GaugePanel({ data, worst, level }) {
  const breached = data.summary.verdict === "BREACHED";
  const past = useMemo(() => data.inventory.flatMap((r) => r.providers).filter((p) => p.past_cutoff).length, [data]);
  const total = data.findings.length;
  const color = breached ? "var(--crit)" : "var(--teal)";
  return (
    <Panel className="flex flex-col gap-5 p-5 lv-in" aria-labelledby="gauge-h">
      <Eyebrow id="gauge-h">Flood gauge</Eyebrow>
      <FloodGauge level={level} cutoff={data.policy.cutoff.slice(0, 10)} />
      <div aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 0 4px ${tint(color, 22)}` }} />
          <div className="text-[34px] font-semibold leading-none tracking-[0.04em]" style={{ color }}>{data.summary.verdict}</div>
        </div>
        <p className="mt-2 text-[13px] text-[color:var(--muted)]">
          {breached
            ? `${past} release${past === 1 ? "" : "s"} past the cutoff · ${total} finding${total === 1 ? "" : "s"} across ${data.inventory.length} roots`
            : `Nothing above the line · ${data.inventory.length} roots checked`}
        </p>
      </div>
      {worst ? (
        <div className="rounded-xl border p-3.5" style={{ borderColor: tint(SEV[worst.severity].color, 40), background: tint(SEV[worst.severity].color, 7) }}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="lv-mono text-[11px] uppercase tracking-[0.14em] text-[color:var(--muted)]">Worst finding</span>
            <SevChip severity={worst.severity} />
          </div>
          <p className="text-[14px] leading-snug">{worst.message}</p>
          <p className="lv-mono mt-2 text-[12px] text-[color:var(--muted)]">
            {worst.rule_id} · {worst.location.file}:{worst.location.line}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[color:var(--line)] bg-[var(--panel2)] p-3.5 text-[14px] text-[color:var(--muted)]">
          No findings. Every provider is locked before the cutoff.
        </div>
      )}
    </Panel>
  );
}

/* ───────────────────────────── breach log ───────────────────────────── */

function CopyLoc({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="lv-mono rounded-md border border-[color:var(--line)] px-2 py-0.5 text-[11px] text-[color:var(--muted)] transition-colors hover:text-[color:var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
    >
      {done ? "copied" : "copy"}
    </button>
  );
}

function FindingRow({ f, n, open, onToggle, hot }) {
  const m = SEV[f.severity];
  const loc = `${f.location.file}:${f.location.line}`;
  return (
    <li className="relative pl-7">
      <span className="absolute left-[7px] top-0 h-full w-px bg-[color:var(--line)]" aria-hidden="true" />
      <span className="absolute left-0 top-[19px] h-[15px] w-[15px] rounded-full border-[3px] bg-[var(--panel)]" style={{ borderColor: m.color }} aria-hidden="true" />
      <div
        className="mb-2 rounded-xl border transition-colors"
        style={{
          borderColor: hot ? "var(--teal)" : open ? tint(m.color, 45) : "var(--line)",
          background: hot ? tint("var(--teal)", 9) : open ? tint(m.color, 5) : "var(--panel2)",
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
        >
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <SevChip severity={f.severity} />
              <span className="lv-mono text-[12px] font-medium">{f.rule_id}</span>
              <span className="lv-mono text-[12px] text-[color:var(--muted)]">{f.root}</span>
              <span className="lv-mono ml-auto text-[11px] text-[color:var(--muted)]">LOG {String(n).padStart(2, "0")}</span>
            </div>
            <p className="text-[14.5px] leading-snug">{f.message}</p>
            {f.provider && (
              <p className="lv-mono mt-1.5 text-[12px] text-[color:var(--muted)]">
                {shortName(f.provider)}{f.version ? ` @ ${f.version}` : ""}
              </p>
            )}
          </div>
          <svg viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0 text-[color:var(--muted)] transition-transform duration-300" style={{ transform: open ? "rotate(180deg)" : "none" }} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8l5 5 5-5" />
          </svg>
        </button>
        <div className="grid" style={{ gridTemplateRows: open ? "1fr" : "0fr", transition: "grid-template-rows .3s ease" }}>
          <div className="min-h-0 overflow-hidden">
            <div className="mx-3.5 mb-3.5 grid gap-3 border-t border-[color:var(--line)] pt-3 text-[13.5px] sm:grid-cols-[1fr_auto]">
              <div>
                <div className="lv-mono mb-1 text-[11px] uppercase tracking-[0.14em] text-[color:var(--muted)]">Remediation</div>
                <p className="leading-snug">{f.remediation}</p>
              </div>
              <div className="sm:text-right">
                <div className="lv-mono mb-1 text-[11px] uppercase tracking-[0.14em] text-[color:var(--muted)]">Location</div>
                <div className="flex items-center gap-2 sm:justify-end">
                  <code className="lv-mono rounded-md bg-[var(--bg)] px-2 py-0.5 text-[12px]">{loc}</code>
                  <CopyLoc text={loc} />
                </div>
                {f.metadata?.published_at && (
                  <p className="lv-mono mt-2 text-[11.5px] text-[color:var(--muted)]">published {fmtUtc(f.metadata.published_at)}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

function FilterChip({ on, onClick, children, color }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="lv-mono rounded-full border px-2.5 py-1 text-[11.5px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
      style={{
        borderColor: on ? color || "var(--teal)" : "var(--line)",
        background: on ? tint(color || "var(--teal)", 14) : "transparent",
        color: on ? color || "var(--teal)" : "var(--muted)",
      }}
    >
      {children}
    </button>
  );
}

function AllClear({ data }) {
  const providers = data.inventory.reduce((n, r) => n + r.providers.length, 0);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-14 text-center">
      <svg viewBox="0 0 160 56" className="h-14 w-40" aria-hidden="true">
        <g style={{ color: "var(--teal)" }}>
          {[14, 28, 42].map((y, i) => (
            <g key={y} className={i % 2 ? "lv-wave-b" : "lv-wave-a"} opacity={1 - i * 0.28}>
              <path d={`M-80 ${y} q20 -7 40 0` + " t40 0".repeat(7)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </svg>
      <div>
        <p className="text-[22px] font-semibold">All clear. Levee holding.</p>
        <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-[color:var(--muted)]">
          No findings across {data.inventory.length} roots and {providers} providers. Everything is pinned, locked and hashed, and nothing was published after {data.policy.cutoff.slice(0, 10)}.
        </p>
      </div>
    </div>
  );
}

function BreachLog({ data, sevFilter, toggleSev, clearSev, hover }) {
  const sorted = useMemo(
    () => [...data.findings].sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity)),
    [data]
  );
  const rules = useMemo(() => [...new Set(data.findings.map((f) => f.rule_id))].sort(), [data]);
  const [ruleFilter, setRuleFilter] = useState(() => new Set());
  const [openIdx, setOpenIdx] = useState(1);

  const toggleRule = (r) =>
    setRuleFilter((p) => {
      const n = new Set(p);
      n.has(r) ? n.delete(r) : n.add(r);
      return n;
    });

  const rows = sorted
    .map((f, i) => ({ f, n: i + 1 }))
    .filter(({ f }) => (!sevFilter.size || sevFilter.has(f.severity)) && (!ruleFilter.size || ruleFilter.has(f.rule_id)));
  const filtered = sevFilter.size || ruleFilter.size;

  const isHot = (f) => {
    if (!hover) return false;
    if (hover.source) return f.provider === hover.source && hover.roots.includes(f.root);
    return hover.roots.includes(f.root);
  };

  return (
    <Panel className="flex min-h-[420px] flex-col lv-in" aria-labelledby="log-h">
      <div className="flex flex-col gap-3 border-b border-[color:var(--line)] p-5">
        <div className="flex items-baseline justify-between gap-3">
          <Eyebrow id="log-h">Breach log</Eyebrow>
          <span className="lv-mono text-[11.5px] text-[color:var(--muted)]">{rows.length} of {sorted.length} entries</span>
        </div>
        {sorted.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {SEV_ORDER.map((s) => (
              <FilterChip key={s} on={sevFilter.has(s)} onClick={() => toggleSev(s)} color={SEV[s].color}>
                {SEV[s].label.toLowerCase()} {data.summary[s] ?? 0}
              </FilterChip>
            ))}
            <span className="mx-1 hidden h-4 w-px bg-[color:var(--line)] sm:block" aria-hidden="true" />
            {rules.map((r) => (
              <FilterChip key={r} on={ruleFilter.has(r)} onClick={() => toggleRule(r)}>{r}</FilterChip>
            ))}
            {filtered ? (
              <button
                type="button"
                onClick={() => { clearSev(); setRuleFilter(new Set()); }}
                className="lv-mono ml-auto text-[11.5px] text-[color:var(--muted)] underline underline-offset-4 hover:text-[color:var(--ink)]"
              >
                clear
              </button>
            ) : null}
          </div>
        )}
      </div>

      {sorted.length === 0 ? (
        <AllClear data={data} />
      ) : rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-10 text-[14px] text-[color:var(--muted)]">No entries match these filters.</div>
      ) : (
        <ol className="lv-scroll max-h-[640px] flex-1 overflow-y-auto p-5 pt-4" aria-label="Findings">
          {rows.map(({ f, n }) => (
            <FindingRow
              key={n}
              f={f}
              n={n}
              open={openIdx === n}
              onToggle={() => setOpenIdx(openIdx === n ? null : n)}
              hot={isHot(f)}
            />
          ))}
        </ol>
      )}
    </Panel>
  );
}

/* ───────────────────────────── roots strip ───────────────────────────── */

function Embankment({ level }) {
  const shown = useRise(level);
  const color = level >= SEV.critical.level ? "var(--crit)" : level >= SEV.high.level ? "var(--high)" : level >= SEV.medium.level ? "var(--med)" : level >= SEV.low.level ? "var(--low)" : "var(--teal)";
  const surf = 62 - level * 50;
  const over = surf < 24;
  return (
    <svg viewBox="-80 0 320 72" className="h-[76px] w-full" aria-hidden="true">
      {/* water, scaled up from the bed */}
      <rect x="-80" y="12" width="172" height="50" fill={color} opacity=".9" className="lv-rise"
        style={{ transform: `scaleY(${shown})`, transformOrigin: "0 62px" }} />
      {/* embankment */}
      <polygon points="74,24 92,24 118,62 60,62" fill="var(--sand)" />
      <polygon points="74,24 92,24 94,30 72,30" fill="#fff" opacity=".22" />
      {over && <path d="M92 24 L97 24 L106 44 L101 44 Z" fill={color} opacity=".9" />}
      {/* calm ground on the far side */}
      <rect x="-80" y="62" width="320" height="10" fill="var(--sand)" opacity=".78" />
      <rect x="126" y="56" width="22" height="2.4" rx="1.2" fill="var(--teal)" opacity=".5" />
      <rect x="134" y="50" width="12" height="2.4" rx="1.2" fill="var(--teal)" opacity=".35" />
      {/* high-water line */}
      <line x1="-77" x2="237" y1={62 - LINE_AT * 50} y2={62 - LINE_AT * 50} stroke="var(--paint)" strokeWidth="1.4" strokeDasharray="4 3" opacity=".85" />
    </svg>
  );
}

function RootsStrip({ data, hover, setHover }) {
  const roots = useMemo(() => {
    const names = data.inventory.map((r) => r.root);
    return names.map((root) => {
      const fs = data.findings.filter((f) => f.root === root);
      const worst = worstOf(fs);
      const providers = data.inventory.find((r) => r.root === root).providers.length;
      return { root, count: fs.length, worst, providers, level: worst ? SEV[worst].level : 0.12 };
    });
  }, [data]);

  return (
    <section aria-labelledby="roots-h" className="lv-in">
      <div className="mb-3 flex items-baseline justify-between">
        <Eyebrow id="roots-h">Terraform roots</Eyebrow>
        <span className="lv-mono text-[11.5px] text-[color:var(--muted)]">dashed line = cutoff</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {roots.map((r) => {
          const hot = hover?.roots.includes(r.root);
          return (
            <div
              key={r.root}
              tabIndex={0}
              onMouseEnter={() => setHover({ roots: [r.root] })}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover({ roots: [r.root] })}
              onBlur={() => setHover(null)}
              className="rounded-2xl border bg-[var(--panel)] p-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--teal)]"
              style={{ borderColor: hot ? "var(--teal)" : "var(--line)" }}
            >
              <Embankment level={r.level} />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="lv-mono truncate text-[13px] font-medium">{r.root}</span>
                {r.worst ? <SevChip severity={r.worst} /> : (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--teal)", background: tint("var(--teal)", 14), boxShadow: `inset 0 0 0 1px ${tint("var(--teal)", 36)}` }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--teal)" }} />Clear
                  </span>
                )}
              </div>
              <p className="mt-1 text-[12.5px] text-[color:var(--muted)]">
                {r.count} finding{r.count === 1 ? "" : "s"} · {r.providers} providers
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ───────────────────────────── provider inventory ───────────────────────────── */

function Mark({ ok, label }) {
  return ok ? (
    <span className="inline-flex items-center gap-1.5 text-[color:var(--teal)]">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
      <span className="sr-only">{label} present</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-[color:var(--high)]">
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      <span className="text-[12px]">missing</span>
    </span>
  );
}

function Inventory({ data, hover, setHover }) {
  const rows = useMemo(() => buildInventory(data.inventory), [data]);
  const exact = (c) => /^=?\s*\d/.test(c.trim());
  const isHot = (r) => {
    if (!hover) return false;
    if (hover.source) return hover.source === r.source && r.roots.some((x) => hover.roots.includes(x));
    return r.roots.some((x) => hover.roots.includes(x));
  };
  const th = "lv-mono whitespace-nowrap px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.14em] text-[color:var(--muted)]";

  return (
    <Panel className="lv-in overflow-hidden" aria-labelledby="inv-h">
      <div className="flex items-baseline justify-between gap-3 border-b border-[color:var(--line)] p-5">
        <Eyebrow id="inv-h">Provider inventory</Eyebrow>
        <span className="lv-mono text-[11.5px] text-[color:var(--muted)]">{rows.length} locked versions</span>
      </div>
      <div className="lv-scroll overflow-x-auto">
        <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[13.5px]">
          <thead>
            <tr>
              <th className={th}>Provider</th>
              <th className={th}>Locked</th>
              <th className={th}>Constraint</th>
              <th className={th}>Cutoff</th>
              <th className={th}>h1</th>
              <th className={th}>Lock</th>
              <th className={th}>Declared in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const hot = isHot(r);
              const key = [r.source, r.locked_version, r.constraint].join("|");
              const cell = "border-t border-[color:var(--line)] px-4 py-3 align-middle transition-colors";
              return (
                <tr
                  key={key}
                  tabIndex={0}
                  className={r.past_cutoff ? "lv-glow" : ""}
                  onMouseEnter={() => setHover({ source: r.source, roots: r.roots })}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover({ source: r.source, roots: r.roots })}
                  onBlur={() => setHover(null)}
                >
                  <td className={cell} style={{ boxShadow: r.past_cutoff ? "inset 3px 0 0 var(--crit)" : hot ? "inset 3px 0 0 var(--teal)" : "none", background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}>
                    <div className="font-medium">{shortName(r.source)}</div>
                    <div className="lv-mono text-[11.5px] text-[color:var(--muted)]">{regHost(r.source)}</div>
                  </td>
                  <td className={cx(cell, "lv-mono")} style={{ background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}>{r.locked_version}</td>
                  <td className={cx(cell, "lv-mono")} style={{ color: exact(r.constraint) ? undefined : "var(--med)", background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}>{r.constraint}</td>
                  <td className={cell} style={{ background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}>
                    {r.past_cutoff ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider" style={{ color: "var(--crit)", background: tint("var(--crit)", 15), boxShadow: `inset 0 0 0 1px ${tint("var(--crit)", 40)}` }}>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--crit)" }} />after cutoff
                      </span>
                    ) : (
                      <span className="text-[12.5px] text-[color:var(--muted)]">before cutoff</span>
                    )}
                  </td>
                  <td className={cell} style={{ background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}><Mark ok={r.has_h1} label="h1 hash" /></td>
                  <td className={cell} style={{ background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}><Mark ok={r.in_lock} label="lock entry" /></td>
                  <td className={cell} style={{ background: hot && !r.past_cutoff ? tint("var(--teal)", 9) : undefined }}>
                    <div className="flex flex-wrap gap-1.5">
                      {r.roots.map((root) => (
                        <span key={root} className="lv-mono rounded-md border border-[color:var(--line)] px-1.5 py-0.5 text-[11.5px] text-[color:var(--muted)]">{root}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ───────────────────────────── page ───────────────────────────── */

export default function LeveeDashboard({ report, defaultTheme = "dark", demoControls = true }) {
  const [theme, setTheme] = useState(defaultTheme);
  const [demo, setDemo] = useState("report");
  const [sevFilter, setSevFilter] = useState(() => new Set());
  const [hover, setHover] = useState(null);

  const data = report ?? (demo === "clean" ? CLEAN_REPORT : MOCK_REPORT);

  useEffect(() => { setSevFilter(new Set()); }, [data]);

  const toggleSev = (s) =>
    setSevFilter((p) => {
      const n = new Set(p);
      n.has(s) ? n.delete(s) : n.add(s);
      return n;
    });

  const score = SEV_ORDER.reduce((t, s, i) => t + (data.summary[s] ?? 0) * [34, 11, 4, 1][i], 0);
  let level = Math.min(0.97, Math.max(0.1, 0.1 + score / 110));
  if (data.summary.verdict !== "BREACHED") level = Math.min(level, LINE_AT - 0.1);
  const worst = useMemo(() => {
    const s = worstOf(data.findings);
    return s ? data.findings.find((f) => f.severity === s) : null;
  }, [data]);

  return (
    <div className="lv-root min-h-screen bg-[var(--bg)] text-[color:var(--ink)] transition-colors duration-500" style={THEMES[theme]} data-theme={theme}>
      <style>{CSS}</style>
      <StatusBar
        data={data} theme={theme} setTheme={setTheme}
        sevFilter={sevFilter} toggleSev={toggleSev}
        demo={demo} setDemo={setDemo} showDemo={!report && demoControls}
      />
      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
          <GaugePanel data={data} worst={worst} level={level} />
          <BreachLog data={data} sevFilter={sevFilter} toggleSev={toggleSev} clearSev={() => setSevFilter(new Set())} hover={hover} />
        </div>
        <RootsStrip data={data} hover={hover} setHover={setHover} />
        <Inventory data={data} hover={hover} setHover={setHover} />
        <footer className="lv-mono pb-4 text-center text-[11.5px] text-[color:var(--muted)]">
          levee {data.tool.version} · schema v{data.schema_version} · static scan · {data.policy.offline ? "offline" : "online"} mode
        </footer>
      </main>
    </div>
  );
}
