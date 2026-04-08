import { Activity, BrainCircuit } from "lucide-react";

export function TopNav() {
  return (
    <header className="sticky top-0 z-20 border-b border-cyan-500/20 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-slate-900 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
            <BrainCircuit className="h-5 w-5 text-cyan-300" />
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-cyan-300/90">
              NeuroSeg AI
            </p>
            <h1 className="font-mono text-sm text-zinc-100 sm:text-base">
              Clinical Grade 3D Oncology
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-200">
          <span className="relative inline-flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300" />
          </span>
          <Activity className="h-3.5 w-3.5" />
          System Status: Online
        </div>
      </div>
    </header>
  );
}
