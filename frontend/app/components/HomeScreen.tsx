"use client";

import { FileText, MessageSquareText, Search, UploadCloud } from "lucide-react";

import type { SavedDocument } from "./FileUpload";

type HomeScreenProps = {
  documents: SavedDocument[];
};

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

export default function HomeScreen({ documents }: HomeScreenProps) {
  const chunkTotal = documents.reduce((sum, document) => sum + document.chunks_stored, 0);
  const fileTotal = documents.reduce((sum, document) => sum + document.files.length, 0);
  const latestDocuments = documents.slice(0, 3);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] p-6 dark:bg-neutral-950">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-950 dark:text-neutral-100">DocuChat Home</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            Local PDF chat workspace powered by Ollama, ChromaDB, source citations, and saved document history.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <FileText className="mb-3 text-blue-700 dark:text-blue-400" size={22} />
            <div className="text-2xl font-semibold">{formatNumber(documents.length)}</div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Saved documents</div>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <UploadCloud className="mb-3 text-emerald-700 dark:text-emerald-400" size={22} />
            <div className="text-2xl font-semibold">{formatNumber(fileTotal)}</div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">PDF files indexed</div>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <Search className="mb-3 text-violet-700 dark:text-violet-400" size={22} />
            <div className="text-2xl font-semibold">{formatNumber(chunkTotal)}</div>
            <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Searchable chunks</div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-2">
              <MessageSquareText size={18} className="text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-semibold">Demo prompts</h2>
            </div>
            <div className="mt-4 grid gap-2 text-sm text-neutral-700 dark:text-neutral-300">
              {[
                "What is this document mainly about?",
                "Summarize the most important details.",
                "What evidence supports that answer?",
                "What experience does this person have?",
              ].map((prompt) => (
                <div
                  key={prompt}
                  className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-950"
                >
                  {prompt}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="text-sm font-semibold">Recent documents</h2>
            <div className="mt-4 space-y-3">
              {latestDocuments.length > 0 ? (
                latestDocuments.map((document) => (
                  <div key={document.doc_id} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <FileText size={16} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {document.title ?? document.files[0]?.filename ?? "Saved document"}
                      </div>
                      <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {document.chunks_stored} chunks
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-md border border-dashed border-neutral-300 p-4 text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                  No documents saved yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
