"use client";

import { FilePlus2, FileText, Home, Loader2, Pencil, Search, Trash2, UploadCloud } from "lucide-react";
import { DragEvent, useEffect, useMemo, useState } from "react";

import DocuChatLogo from "./DocuChatLogo";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const UPLOAD_STATUS_STEPS = [
  "Uploading PDF",
  "Extracting text",
  "Creating embeddings",
  "Saving document",
];

type FileUploadProps = {
  docId: string | null;
  chunkCount: number | null;
  documents: SavedDocument[];
  selectedDocumentId: string | null;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onFilesChange: (files: File[]) => void;
  onHome: () => void;
  onSelectDocument: (document: SavedDocument) => void;
  onRenameDocument: (document: SavedDocument) => void;
  onDeleteDocument: (document: SavedDocument) => void | Promise<void>;
  onUploaded: (docId: string, chunkCount: number) => void | Promise<void>;
};

export type SavedDocument = {
  doc_id: string;
  title?: string;
  chunks_stored: number;
  uploaded_at: string;
  last_opened_at?: string;
  files: {
    filename: string;
    size: number;
    preview_url: string;
  }[];
};

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatDocumentTime(value?: string) {
  if (!value) {
    return "Saved document";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Saved document";
  }

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const isSameDay = (left: Date, right: Date) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();

  if (isSameDay(date, today)) {
    return "Uploaded today";
  }

  if (isSameDay(date, yesterday)) {
    return "Uploaded yesterday";
  }

  return `Uploaded ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

function formatUploadError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("no readable pdf text")) {
    return "This PDF does not have readable text. Try a text-based PDF instead of a scanned image.";
  }

  if (normalized.includes("embedding request failed")) {
    return "Could not create document embeddings. Make sure Ollama is running and nomic-embed-text is installed.";
  }

  if (normalized.includes("failed to fetch")) {
    return "Could not reach the backend server. Make sure FastAPI is running on port 8000.";
  }

  return message;
}

export default function FileUpload({
  docId,
  chunkCount,
  documents,
  selectedDocumentId,
  activeIndex,
  onActiveIndexChange,
  onFilesChange,
  onHome,
  onSelectDocument,
  onRenameDocument,
  onDeleteDocument,
  onUploaded,
}: FileUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadStartedAt, setUploadStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const totalSize = useMemo(
    () => files.reduce((sum, file) => sum + file.size, 0),
    [files],
  );
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredFiles = useMemo(
    () =>
      normalizedSearch
        ? files.filter((file) => file.name.toLowerCase().includes(normalizedSearch))
        : files,
    [files, normalizedSearch],
  );
  const filteredDocuments = useMemo(
    () =>
      normalizedSearch
        ? documents.filter((document) => {
            const title = document.title ?? "";
            const filename = document.files[0]?.filename ?? "";
            return `${title} ${filename}`.toLowerCase().includes(normalizedSearch);
          })
        : documents,
    [documents, normalizedSearch],
  );

  useEffect(() => {
    if (!isUploading || !uploadStartedAt) {
      return;
    }

    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - uploadStartedAt) / 1000);
      setElapsedSeconds(elapsed);
      setUploadStatus(UPLOAD_STATUS_STEPS[Math.min(UPLOAD_STATUS_STEPS.length - 1, Math.floor(elapsed / 3))]);
    }, 500);

    return () => window.clearInterval(interval);
  }, [isUploading, uploadStartedAt]);

  function acceptFiles(fileList: FileList | null) {
    if (!fileList) {
      return;
    }

    const pdfs = Array.from(fileList).filter((file) => file.type === "application/pdf");
    setFiles(pdfs);
    onFilesChange(pdfs);
    onActiveIndexChange(0);
    setError(pdfs.length === 0 ? "Choose at least one PDF file." : null);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    acceptFiles(event.dataTransfer.files);
  }

  async function uploadFiles() {
    if (files.length === 0) {
      setError("Choose at least one PDF file.");
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccessMessage(null);
    setUploadStartedAt(Date.now());
    setElapsedSeconds(0);
    setUploadStatus(UPLOAD_STATUS_STEPS[0]);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.detail ?? "Upload failed.");
      }

      const payload = await response.json();
      await onUploaded(payload.doc_id, payload.chunks_stored);
      setSuccessMessage(`Ready - ${payload.chunks_stored} chunks stored`);
      setFiles([]);
      onFilesChange([]);
      onActiveIndexChange(0);
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Upload failed.";
      setError(formatUploadError(message));
    } finally {
      setIsUploading(false);
      setUploadStartedAt(null);
      setUploadStatus(null);
    }
  }

  return (
    <div className="flex h-full flex-col bg-[#071227] text-white">
      <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-5">
        <DocuChatLogo size={36} />
        <div className="ml-3">
          <div className="text-base font-semibold leading-5">DocuChat</div>
          <div className="text-[11px] text-blue-100/50">PDF intelligence</div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <button
          type="button"
          onClick={onHome}
          className={[
            "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition",
            selectedDocumentId
              ? "border-white/10 bg-white/5 text-blue-100/80 hover:bg-white/10 hover:text-white"
              : "border-blue-400/40 bg-blue-500/15 text-white",
          ].join(" ")}
        >
          <Home size={16} />
          Home
        </button>

        <label
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={[
            "flex min-h-[130px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-5 text-center transition",
            isDragging
              ? "border-blue-400 bg-blue-500/15"
              : "border-white/15 bg-white/5 hover:border-white/35 hover:bg-white/10",
          ].join(" ")}
        >
          <FilePlus2 className="mb-3 text-blue-300" size={30} />
          <span className="text-sm font-medium">New document</span>
          <span className="mt-2 text-xs text-blue-100/65">
            Drop or choose PDFs
          </span>
          <input
            className="sr-only"
            type="file"
            accept="application/pdf"
            multiple
            onChange={(event) => acceptFiles(event.target.files)}
          />
        </label>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-blue-100/45" size={15} />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="h-10 w-full rounded-md border border-white/10 bg-black/15 pl-9 pr-3 text-sm text-white outline-none placeholder:text-blue-100/40 focus:border-blue-400"
            placeholder="Search"
          />
        </div>

        <button
          type="button"
          onClick={uploadFiles}
          disabled={isUploading}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? <Loader2 className="animate-spin" size={17} /> : <UploadCloud size={17} />}
          {isUploading ? "Indexing" : "Upload selected"}
        </button>

        {error ? (
          <div className="rounded-md border border-red-300/30 bg-red-500/15 px-3 py-2 text-sm text-red-100">
            {error}
          </div>
        ) : null}

        {isUploading && uploadStatus ? (
          <div className="rounded-md border border-blue-300/20 bg-blue-500/10 px-3 py-2 text-sm text-blue-50">
            <div className="flex items-center justify-between">
              <span>{uploadStatus}</span>
              <span className="text-xs text-blue-100/55">{elapsedSeconds}s</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-blue-400 transition-all"
                style={{
                  width: `${Math.min(92, 18 + elapsedSeconds * 8)}%`,
                }}
              />
            </div>
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-md border border-emerald-300/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
            {successMessage}
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wide text-blue-100/50">
          <span>Documents</span>
          <span>{files.length ? formatFileSize(totalSize) : ""}</span>
        </div>

        {files.length > 0 ? (
          filteredFiles.length > 0 ? (
            <div className="space-y-2">
              {filteredFiles.map((file) => {
                const originalIndex = files.indexOf(file);

                return (
                  <button
                    type="button"
                    key={`${file.name}-${file.size}`}
                    onClick={() => onActiveIndexChange(originalIndex)}
                    className={[
                      "flex w-full min-w-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition",
                      originalIndex === activeIndex
                        ? "bg-white/12 text-white"
                        : "text-blue-100/75 hover:bg-white/8 hover:text-white",
                    ].join(" ")}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-black/20">
                      <FileText size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{file.name}</span>
                      <span className="mt-0.5 block text-xs text-blue-100/45">
                        {formatFileSize(file.size)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-blue-100/60">
              No matching selected PDFs.
            </div>
          )
        ) : (
          <>
            {filteredDocuments.length > 0 ? (
              <div className="space-y-2">
                {filteredDocuments.map((document) => (
                  <div
                    key={document.doc_id}
                    className={[
                      "group flex w-full min-w-0 items-center rounded-lg transition",
                      document.doc_id === selectedDocumentId
                        ? "bg-white/12"
                        : "hover:bg-white/8",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDocument(document)}
                      className={[
                        "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition",
                        document.doc_id === selectedDocumentId
                          ? "text-white"
                          : "text-blue-100/75 hover:text-white",
                      ].join(" ")}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-black/20">
                        <FileText size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {document.title ?? document.files[0]?.filename ?? "Saved document"}
                        </span>
                        <span className="mt-0.5 block text-xs text-blue-100/45">
                          {formatDocumentTime(document.uploaded_at)} - {document.chunks_stored} chunks
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRenameDocument(document);
                      }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-blue-100/45 opacity-0 transition hover:bg-blue-500/15 hover:text-blue-100 group-hover:opacity-100"
                      title="Rename document"
                      aria-label="Rename document"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={async (event) => {
                        event.stopPropagation();
                        await onDeleteDocument(document);
                      }}
                      className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-blue-100/45 opacity-0 transition hover:bg-red-500/15 hover:text-red-200 group-hover:opacity-100"
                      title="Delete document"
                      aria-label="Delete document"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-blue-100/60">
                {documents.length > 0 ? "No matching documents." : "No saved documents yet."}
              </div>
            )}
          </>
        )}
      </div>

      {docId ? (
        <div className="m-4 rounded-lg border border-white/10 bg-black/15 p-3 text-sm">
          <div className="text-xs font-medium uppercase text-blue-100/50">Document ID</div>
          <div className="mt-1 break-all font-mono text-[11px] text-blue-100/80">{docId}</div>
          <div className="mt-2 text-xs text-blue-100/55">
            {chunkCount ?? 0} chunks stored
          </div>
        </div>
      ) : null}
    </div>
  );
}
