"use client";

import { useMemo, useState } from "react";
import { ControlSidebar } from "@/components/dashboard/ControlSidebar";
import { ImagingGrid } from "@/components/dashboard/ImagingGrid";
import { MetricsPanel } from "@/components/dashboard/MetricsPanel";
import { TopNav } from "@/components/dashboard/TopNav";

type PanelKey = "original" | "groundTruth" | "prediction";

type PanelImageMap = Record<PanelKey, string>;

type Modality = "flair" | "t1" | "t1ce" | "t2";

type UploadedModalities = Record<Modality, File | null>;

const createPlaceholderPngData = (title: string, zDepth: number, patientId: string) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#090B12"/>
          <stop offset="100%" stop-color="#1A1333"/>
        </linearGradient>
        <linearGradient id="mask" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#22D3EE" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="#D946EF" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
      <rect width="900" height="620" fill="url(#bg)"/>
      <rect x="42" y="42" width="816" height="536" rx="20" fill="none" stroke="#22D3EE" stroke-opacity="0.35"/>
      <ellipse cx="450" cy="310" rx="230" ry="170" fill="url(#mask)"/>
      <circle cx="450" cy="310" r="85" fill="#A78BFA" fill-opacity="0.2"/>
      <text x="70" y="90" font-size="24" fill="#D4D4D8" font-family="monospace">${title}</text>
      <text x="70" y="124" font-size="16" fill="#A1A1AA" font-family="monospace">Patient: ${patientId}</text>
      <text x="70" y="148" font-size="16" fill="#A1A1AA" font-family="monospace">Slice Z: ${zDepth}</text>
    </svg>
  `;

  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const buildPanelImages = (zDepth: number, patientId: string): PanelImageMap => ({
  original: createPlaceholderPngData("Patient MRI (Flair/T1ce Overlay)", zDepth, patientId),
  groundTruth: createPlaceholderPngData("AI Processing / Depth Map", zDepth, patientId),
  prediction: createPlaceholderPngData("AI Tumor Prediction", zDepth, patientId),
});

export default function Home() {
  const [patientId, setPatientId] = useState("BraTS-GLI-00014");
  const [zDepth, setZDepth] = useState(77);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedModalities>({
    flair: null,
    t1: null,
    t1ce: null,
    t2: null,
  });
  const [panelImages, setPanelImages] = useState<PanelImageMap>(() =>
    buildPanelImages(77, "BraTS-GLI-00014"),
  );

  const handleFilesAccepted = (modality: Modality, files: File[]) => {
    const validFile = files.find((f) => f.name.toLowerCase().match(/\.(nii|nii\.gz)$/));
    if (validFile) {
      setUploadedFiles((prev) => ({ ...prev, [modality]: validFile }));
    }
  };

  const handleFileRemove = (modality: Modality) => {
    setUploadedFiles((prev) => ({ ...prev, [modality]: null }));
  };

  const handleInitializeSegmentation = async () => {
    setIsProcessing(true);

      try {
        const formData = new FormData();
        formData.append("flair", uploadedFiles.flair!);
        formData.append("t1", uploadedFiles.t1!);
        formData.append("t1ce", uploadedFiles.t1ce!);
        formData.append("t2", uploadedFiles.t2!);
        formData.append("z_depth", zDepth.toString());

        const response = await fetch("http://localhost:8000/segment", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Segmentation failed: ${response.statusText}`);
        }

        const data = await response.json();
        setPanelImages({
          original: data.original,      // base64 PNG from MRI slice
          groundTruth: data.depthMap,   // base64 PNG from confidence map
          prediction: data.prediction,  // base64 PNG from segmentation
        });
      } catch (error) {
        console.error("Segmentation error:", error);
        alert(`Error during segmentation: ${error instanceof Error ? error.message : "Unknown error"}`);
      } finally {
        setIsProcessing(false);
      }
  };

  const modalityStatus = useMemo(() => {
    const count = Object.values(uploadedFiles).filter(Boolean).length;
    return `${count}/4 modalities loaded`;
  }, [uploadedFiles]);

  const summary = useMemo(
    () => `${patientId} | Slice ${zDepth} | ${modalityStatus}`,
    [patientId, zDepth, modalityStatus],
  );

  return (
    <div className="min-h-screen bg-slate-950 text-zinc-100">
      <TopNav />

      <main className="mx-auto grid w-full max-w-[1800px] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[300px_1fr_320px] lg:px-8">
        <ControlSidebar
          zDepth={zDepth}
          onZDepthChange={setZDepth}
          patientId={patientId}
          onPatientChange={setPatientId}
          isProcessing={isProcessing}
          uploadedFiles={uploadedFiles}
          onFilesAccepted={handleFilesAccepted}
          onFileRemove={handleFileRemove}
          onInitialize={handleInitializeSegmentation}
        />

        <section className="space-y-4">
          <div className="panel-surface flex items-center justify-between px-4 py-3 sm:px-5">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-300">
              MRI Triptych Viewer
            </p>
            <span className="font-mono text-xs text-zinc-500">{summary}</span>
          </div>

          <ImagingGrid imageUrls={panelImages} isProcessing={isProcessing} zDepth={zDepth} />
        </section>

        <MetricsPanel />
      </main>
    </div>
  );
}
