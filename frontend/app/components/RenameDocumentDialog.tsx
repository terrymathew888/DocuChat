"use client";

import { Pencil, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

import { SavedDocument } from "./FileUpload";

type RenameDocumentDialogProps = {
  document: SavedDocument | null;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (title: string) => void | Promise<void>;
};

export default function RenameDocumentDialog({
  document,
  isSaving,
  onCancel,
  onSave,
}: RenameDocumentDialogProps) {
  const [title, setTitle] = useState("");

  useEffect(() => {
    setTitle(document?.title ?? document?.files[0]?.filename ?? "");
  }, [document]);

  if (!document) {
    return null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }

    onSave(title.trim());
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-document-title"
        className="w-full max-w-md rounded-lg border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex items-start justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <Pencil size={19} />
            </div>
            <div>
              <h2 id="rename-document-title" className="text-base font-semibold">
                Rename document
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Give this document a clearer workspace name.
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

        <div className="space-y-2 px-5 py-4">
          <label htmlFor="document-title" className="text-sm font-medium">
            Document name
          </label>
          <input
            id="document-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            className="h-11 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900"
            autoFocus
          />
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Original file: {document.files[0]?.filename ?? "unknown"}
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center rounded-md border border-neutral-300 px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || !title.trim()}
            className="inline-flex h-10 items-center justify-center rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {isSaving ? "Saving" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
