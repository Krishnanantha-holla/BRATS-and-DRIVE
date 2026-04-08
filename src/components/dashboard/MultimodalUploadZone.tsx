import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Check, UploadCloud, X } from "lucide-react";

type Modality = "flair" | "t1" | "t1ce" | "t2";

type UploadedModalities = Record<Modality, File | null>;

type MultimodalUploadZoneProps = {
  uploadedFiles: UploadedModalities;
  onFilesAccepted: (modality: Modality, files: File[]) => void;
  onFileRemove: (modality: Modality) => void;
};

const MODALITIES: { key: Modality; label: string; hint: string }[] = [
  { key: "flair", label: "FLAIR", hint: "Fluid Attenuated Inversion Recovery" },
  { key: "t1", label: "T1", hint: "T1-weighted MRI" },
  { key: "t1ce", label: "T1ce", hint: "T1-weighted Contrast Enhanced" },
  { key: "t2", label: "T2", hint: "T2-weighted MRI" },
];

function ModularityDropZone({
  label,
  hint,
  file,
  onAccept,
  onRemove,
}: {
  label: string;
  hint: string;
  file: File | null;
  onAccept: (files: File[]) => void;
  onRemove: () => void;
}) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const niftiFiles = acceptedFiles.filter((f) =>
        f.name.toLowerCase().match(/\.(nii|nii\.gz)$/),
      );
      if (niftiFiles.length > 0) {
        onAccept(niftiFiles);
      }
    },
    [onAccept],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/octet-stream": [".nii", ".nii.gz"],
      "application/gzip": [".gz"],
    },
  });

  return (
    <div
      {...getRootProps()}
      className={`relative cursor-pointer rounded-xl border-2 border-dashed transition ${
        isDragActive
          ? "border-fuchsia-400 bg-fuchsia-500/20"
          : "border-cyan-500/40 bg-slate-950/80 hover:border-cyan-300/70"
      } px-3 py-2.5`}
    >
      <input {...getInputProps()} />

      {file ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="h-4 w-4 flex-shrink-0 text-green-400" />
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-green-300 truncate">
                {label}: {file.name}
              </p>
              <p className="font-mono text-[10px] text-green-200/60">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
          <button
            type="button"
            className="flex-shrink-0 p-1 rounded-md border border-green-300/40 text-green-200 transition hover:bg-green-300/15"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-xs font-semibold text-zinc-300">{label}</p>
            <p className="font-mono text-[10px] text-zinc-500">{hint}</p>
          </div>
          <UploadCloud className="h-4 w-4 flex-shrink-0 text-cyan-300" />
        </div>
      )}
    </div>
  );
}

export function MultimodalUploadZone({
  uploadedFiles,
  onFilesAccepted,
  onFileRemove,
}: MultimodalUploadZoneProps) {
  return (
    <section className="space-y-2">
      <h2 className="panel-title">MRI Modalities (4 Required)</h2>
      <div className="space-y-2">
        {MODALITIES.map(({ key, label, hint }) => (
          <ModularityDropZone
            key={key}
            label={label}
            hint={hint}
            file={uploadedFiles[key]}
            onAccept={(files) => onFilesAccepted(key, files)}
            onRemove={() => onFileRemove(key)}
          />
        ))}
      </div>
    </section>
  );
}
