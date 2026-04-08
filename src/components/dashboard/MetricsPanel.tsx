import { BarChart3, Layers3 } from "lucide-react";

const TUMOR_COMPONENTS = [
  { name: "Edema", colorClass: "bg-cyan-400", hint: "Peritumoral edema region" },
  {
    name: "Enhancing Core",
    colorClass: "bg-fuchsia-400",
    hint: "Actively enhancing tumor tissue",
  },
  {
    name: "Necrotic Core",
    colorClass: "bg-amber-400",
    hint: "Central necrotic / non-enhancing core",
  },
];

export function MetricsPanel() {
  return (
    <aside className="panel-surface space-y-5 p-4 sm:p-5">
      <section className="rounded-xl border border-zinc-700 bg-zinc-900/80 p-4">
        <div className="mb-3 flex items-center gap-2 text-zinc-200">
          <BarChart3 className="h-4 w-4 text-cyan-300" />
          <h2 className="panel-title">Model Metrics</h2>
        </div>

        <div className="rounded-lg border border-cyan-400/25 bg-cyan-500/5 p-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            Average Dice Score
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-cyan-200">0.4439</p>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-700 bg-zinc-900/80 p-4">
        <div className="mb-3 flex items-center gap-2 text-zinc-200">
          <Layers3 className="h-4 w-4 text-fuchsia-300" />
          <h2 className="panel-title">Tumor Components</h2>
        </div>

        <ul className="space-y-3">
          {TUMOR_COMPONENTS.map((component) => (
            <li
              key={component.name}
              className="flex items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-950/80 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${component.colorClass}`} />
                <span className="font-mono text-sm text-zinc-200">{component.name}</span>
              </div>
              <span className="text-[11px] text-zinc-500">{component.hint}</span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
