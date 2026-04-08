import Image from "next/image";
import { ScanLine } from "lucide-react";

type ImagingGridProps = {
  imageUrls: {
    original: string;
    groundTruth: string;
    prediction: string;
  };
  isProcessing: boolean;
  zDepth: number;
};

type PanelProps = {
  title: string;
  src: string;
  isProcessing: boolean;
  zDepth: number;
};

function ImagingPanel({ title, src, isProcessing, zDepth }: PanelProps) {
  return (
    <article className="relative min-h-[250px] overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-3 py-2">
        <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-300">{title}</h3>
        <span className="font-mono text-[11px] text-zinc-500">Slice Z: {zDepth}</span>
      </div>

      <div className="relative h-[270px] w-full sm:h-[320px]">
        <Image
          src={src}
          alt={title}
          fill
          unoptimized
          sizes="(max-width: 1024px) 100vw, 33vw"
          className="object-cover"
          draggable={false}
        />

        {isProcessing && (
          <div className="absolute inset-0 overflow-hidden bg-slate-950/75">
            <div className="scan-grid absolute inset-0" />
            <div className="scan-line absolute inset-x-0" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-cyan-200">
              <ScanLine className="h-4 w-4 animate-pulse" />
              Processing MRI Volume...
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function ImagingGrid({ imageUrls, isProcessing, zDepth }: ImagingGridProps) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <ImagingPanel
        title="Patient MRI (Flair/T1ce Overlay)"
        src={imageUrls.original}
        isProcessing={isProcessing}
        zDepth={zDepth}
      />
      <ImagingPanel
        title="AI Processing / Depth Map"
        src={imageUrls.groundTruth}
        isProcessing={isProcessing}
        zDepth={zDepth}
      />
      <ImagingPanel
        title="AI Tumor Prediction"
        src={imageUrls.prediction}
        isProcessing={isProcessing}
        zDepth={zDepth}
      />
    </section>
  );
}
