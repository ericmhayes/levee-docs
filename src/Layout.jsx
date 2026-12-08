import React from "react";

export const GITHUB = "https://github.com/ericmhayes/levee";
export const TEAL = "#1FA0B6";

// Prefix a public asset with the Vite base so it resolves under the Pages subpath.
export const asset = (p) => `${import.meta.env.BASE_URL}${p}`;

export function Nav() {
  return (
    <nav className="sticky top-0 z-20 backdrop-blur bg-[#0b1620]/80 border-b border-white/5">
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <a href="#/" className="flex items-center gap-3">
          <img src={asset("levee-icon-animated.svg")} alt="" className="h-8 w-8" />
          <span className="text-lg font-semibold tracking-tight">Levee</span>
        </a>
        <div className="flex items-center gap-6 text-sm text-slate-300">
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#checks" className="hover:text-white">Checks</a>
          <a href="#/docs" className="hover:text-white">Docs</a>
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

export function Footer() {
  return (
    <footer className="border-t border-white/5 py-10 text-center text-sm text-slate-400">
      <div className="flex items-center justify-center gap-2">
        <img src={asset("levee-icon-animated.svg")} alt="" className="h-5 w-5" />
        <span>Levee</span>
      </div>
      <p className="mt-3">
        Open source · MIT ·{" "}
        <a href={GITHUB} className="text-teal-400 hover:underline">
          github.com/ericmhayes/levee
        </a>
      </p>
      <p className="mt-1 text-slate-500">ericmhayes.github.io/leveescan-docs</p>
    </footer>
  );
}
