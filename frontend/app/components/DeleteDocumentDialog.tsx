"use client";

import { AlertTriangle, X } from "lucide-react";

import { SavedDocument } from "./FileUpload";

type DeleteDocumentDialogProps = {
  document: SavedDocument | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
};

export default function DeleteDocumentDialog({
  document,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteDocumentDialogProps) {
  if (!document) {
    return null;
  }

  const filename = document.files[0]?.filename ?? "this document";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-document-title"
        className="w-full max-w-md rounded-lg border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex items-start justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 id="delete-document-title" className="text-base font-semibold">
                Delete document?
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                This will remove the PDF, chat history, and searchable index.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900"
            title="Cancel"
            aria-label="Cancel"
          >
            <X size={17} />
          </button>
        </div>

        <div className="px-5 py-4">
          <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm dark:border-neutral-800 dark:bg-neutral-900">
            <div className="text-xs uppercase text-neutral-500 dark:text-neutral-400">Document</div>
            <div className="mt-1 truncate font-medium">{filename}</div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex h-10 items-center justify-center rounded-md border border-neutral-300 px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex h-10 items-center justify-center rounded-md bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {isDeleting ? "Deleting" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
