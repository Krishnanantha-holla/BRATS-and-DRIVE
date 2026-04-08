import { Zap } from "lucide-react";
import { MultimodalUploadZone } from "./MultimodalUploadZone";

type Modality = "flair" | "t1" | "t1ce" | "t2";
type UploadedModalities = Record<Modality, File | null>;

type ControlSidebarProps = {
  zDepth: number;
  onZDepthChange: (value: number) => void;
  patientId: string;
  onPatientChange: (value: string) => void;
  isProcessing: boolean;
  uploadedFiles: UploadedModalities;
  onFilesAccepted: (modality: Modality, files: File[]) => void;
  onFileRemove: (modality: Modality) => void;
  onInitialize: () => void;
};

const PATIENTS = [
  "BraTS-GLI-00014",
  "BraTS-GLI-00191",
  "BraTS-GLI-00477",
  "BraTS-GLI-01032",
];

export function ControlSidebar({
  zDepth,
  onZDepthChange,
  patientId,
  onPatientChange,
  isProcessing,
  uploadedFiles,
  onFilesAccepted,
  onFileRemove,
  onInitialize,
}: ControlSidebarProps) {
  const allModesUploaded =
    uploadedFiles.flair && uploadedFiles.t1 && uploadedFiles.t1ce && uploadedFiles.t2;

  return (
    <aside className="panel-surface space-y-6 p-4 sm:p-5">
      <section className="space-y-3">
        <h2 className="panel-title">Select Patient Data</h2>

        <label
          htmlFor="patient-select"
          className="block font-mono text-xs uppercase tracking-[0.2em] text-zinc-400"
        >
          Demo Patient ID
        </label>
        <select
          id="patient-select"
          value={patientId}
          onChange={(event) => onPatientChange(event.target.value)}
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 font-mono text-sm text-zinc-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
        >
          {PATIENTS.map((patient) => (
            <option key={patient} value={patient}>
              {patient}
            </option>
          ))}
        </select>
      </section>

      <MultimodalUploadZone
        uploadedFiles={uploadedFiles}
        onFilesAccepted={onFilesAccepted}
        onFileRemove={onFileRemove}
      />

      <p className="font-mono text-[11px] text-zinc-500">
        Upload all 4 modalities, then run segmentation.
      </p>

      <button
        type="button"
        onClick={onInitialize}
        disabled={isProcessing || !allModesUploaded}
        className="group flex w-full items-center justify-center gap-2 rounded-xl border border-fuchsia-400/40 bg-gradient-to-r from-fuchsia-600/70 to-cyan-500/70 px-4 py-3 font-mono text-sm font-semibold text-zinc-100 transition hover:from-fuchsia-500 hover:to-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isProcessing ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-200 border-t-transparent" />
            Initializing...
          </>
        ) : (
          <>
            <Zap className="h-4 w-4" />
            Run Segmentation
          </>
        )}
      </button>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
        <div className="flex items-center justify-between">
          <h3 className="panel-title">Z-Axis Depth</h3>
          <span className="rounded-md bg-cyan-500/20 px-2 py-1 font-mono text-xs text-cyan-200">
            {zDepth}
          </span>
        </div>
        <input
          aria-label="Z-Axis Depth"
          type="range"
          min={0}
          max={155}
          value={zDepth}
          onChange={(event) => onZDepthChange(Number(event.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-700 accent-cyan-400"
        />
        <p className="font-mono text-xs text-zinc-500">
          Streaming axial slice index to backend inference API.
        </p>
      </section>
    </aside>
  );
}
