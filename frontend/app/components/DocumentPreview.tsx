"use client";

import { ChevronLeft, ChevronRight, FileText, Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Source } from "./SourceCitation";

type DocumentPreviewProps = {
  files: File[];
  remoteFiles: { filename: string; preview_url: string }[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  targetPage?: number | null;
  highlightedSource?: Source | null;
};

export default function DocumentPreview({
  files,
  remoteFiles,
  activeIndex,
  onActiveIndexChange,
  targetPage,
  highlightedSource,
}: DocumentPreviewProps) {
  const activeFile = files[activeIndex] ?? null;
  const activeRemoteFile = files.length === 0 ? remoteFiles[activeIndex] ?? null : null;
  const [zoom, setZoom] = useState(100);

  const objectUrl = useMemo(() => {
    if (!activeFile) {
      return null;
    }

    return URL.createObjectURL(activeFile);
  }, [activeFile]);

  const previewUrl = objectUrl ?? activeRemoteFile?.preview_url;
  const pdfFragment = targetPage
    ? `#page=${targetPage}&zoom=${zoom}&toolbar=0&navpanes=0`
    : `#zoom=${zoom}&toolbar=0&navpanes=0`;

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#f8fafc] dark:bg-neutral-950">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex min-w-0 items-center gap-2">
          <FileText size={17} className="shrink-0 text-blue-700 dark:text-blue-400" />
          <span className="truncate text-sm font-medium">
            {activeFile?.name ?? activeRemoteFile?.filename ?? "No document selected"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(75, value - 10))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus size={15} />
          </button>
          <div className="w-14 text-center text-xs text-neutral-600 dark:text-neutral-400">{zoom}%</div>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(130, value + 10))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus size={15} />
          </button>
          <div className="mx-2 h-5 w-px bg-neutral-200 dark:bg-neutral-800" />
          <button
            type="button"
            onClick={() => onActiveIndexChange(Math.max(0, activeIndex - 1))}
            disabled={activeIndex <= 0}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Previous document"
            aria-label="Previous document"
          >
            <ChevronLeft size={15} />
          </button>
          <div className="w-12 text-center text-xs text-neutral-600 dark:text-neutral-400">
            {files.length || remoteFiles.length
              ? `${activeIndex + 1}/${files.length || remoteFiles.length}`
              : "0/0"}
          </div>
          <button
            type="button"
            onClick={() => onActiveIndexChange(Math.min((files.length || remoteFiles.length) - 1, activeIndex + 1))}
            disabled={activeIndex >= (files.length || remoteFiles.length) - 1}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            title="Next document"
            aria-label="Next document"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3">
        {highlightedSource ? (
          <div className="mb-3 shrink-0 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950 shadow-sm dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
            <div className="font-medium">
              Page {highlightedSource.page} - {highlightedSource.filename}
            </div>
            {highlightedSource.snippet ? (
              <div className="mt-1 text-xs leading-5 text-blue-900/75 dark:text-blue-100/75">
                {highlightedSource.snippet}
              </div>
            ) : null}
          </div>
        ) : null}
        {objectUrl || activeRemoteFile ? (
          <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <iframe
              key={`${previewUrl}-${pdfFragment}`}
              title={activeFile?.name ?? activeRemoteFile?.filename ?? "PDF preview"}
              src={`${previewUrl}${pdfFragment}`}
              className="h-full w-full"
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-dashed border-neutral-300 bg-white text-center dark:border-neutral-800 dark:bg-neutral-900">
            <div>
              <FileText className="mx-auto mb-3 text-neutral-400" size={34} />
              <h2 className="text-sm font-semibold">Document preview</h2>
              <p className="mt-2 max-w-xs text-sm text-neutral-500 dark:text-neutral-400">
                Choose a PDF from the document rail to preview it here.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
