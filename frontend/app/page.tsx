"use client";

import { Moon, Settings2, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import ChatWindow from "./components/ChatWindow";
import DeleteDocumentDialog from "./components/DeleteDocumentDialog";
import DocumentPreview from "./components/DocumentPreview";
import FileUpload, { SavedDocument } from "./components/FileUpload";
import HomeScreen from "./components/HomeScreen";
import RenameDocumentDialog from "./components/RenameDocumentDialog";
import ResizableWorkspace from "./components/ResizableWorkspace";
import { Source } from "./components/SourceCitation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const LAST_DOCUMENT_STORAGE_KEY = "docuchat.lastDocumentId";
const MODEL_STORAGE_KEY = "docuchat.chatModel";
const RESPONSE_STYLE_STORAGE_KEY = "docuchat.responseStyle";
const SOURCE_COUNT_STORAGE_KEY = "docuchat.sourceCount";
const STRICT_MODE_STORAGE_KEY = "docuchat.strictMode";
const HOME_DOCUMENT_VALUE = "__home__";

export default function Page() {
  const [docId, setDocId] = useState<string | null>(null);
  const [chunkCount, setChunkCount] = useState<number | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [model, setModel] = useState("llama3");
  const [models, setModels] = useState<string[]>(["llama3"]);
  const [modelStatus, setModelStatus] = useState<string | null>(null);
  const [responseStyle, setResponseStyle] = useState("balanced");
  const [sourceCount, setSourceCount] = useState(3);
  const [strictMode, setStrictMode] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [remoteFiles, setRemoteFiles] = useState<SavedDocument["files"]>([]);
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [documentPendingDelete, setDocumentPendingDelete] = useState<SavedDocument | null>(null);
  const [isDeletingDocument, setIsDeletingDocument] = useState(false);
  const [documentPendingRename, setDocumentPendingRename] = useState<SavedDocument | null>(null);
  const [isRenamingDocument, setIsRenamingDocument] = useState(false);
  const [targetPage, setTargetPage] = useState<number | null>(null);
  const [highlightedSource, setHighlightedSource] = useState<Source | null>(null);
  const isHome = !docId && files.length === 0;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    async function loadModels() {
      const savedModel = window.localStorage.getItem(MODEL_STORAGE_KEY);
      const savedResponseStyle = window.localStorage.getItem(RESPONSE_STYLE_STORAGE_KEY);
      const savedSourceCount = Number(window.localStorage.getItem(SOURCE_COUNT_STORAGE_KEY));
      const savedStrictMode = window.localStorage.getItem(STRICT_MODE_STORAGE_KEY);

      if (
        savedResponseStyle === "balanced" ||
        savedResponseStyle === "concise" ||
        savedResponseStyle === "detailed"
      ) {
        setResponseStyle(savedResponseStyle);
      }
      if (Number.isFinite(savedSourceCount) && savedSourceCount >= 1 && savedSourceCount <= 8) {
        setSourceCount(savedSourceCount);
      }
      if (savedStrictMode) {
        setStrictMode(savedStrictMode === "true");
      }

      const response = await fetch(`${API_URL}/models`);
      if (!response.ok) {
        setModelStatus("Could not load Ollama models from the backend.");
        if (savedModel) {
          setModel(savedModel);
        }
        return;
      }

      const payload = await response.json();
      const installedModels = payload.models?.length ? payload.models : [payload.default_model ?? "llama3"];
      const preferredModel = savedModel && installedModels.includes(savedModel)
        ? savedModel
        : installedModels[0];

      setModels(installedModels);
      setModel(preferredModel);
      setModelStatus(payload.error ?? null);
    }

    loadModels().catch(() => {
      setModelStatus("Could not reach the backend server. Make sure FastAPI is running on port 8000.");
    });
  }, []);

  useEffect(() => {
    window.localStorage.setItem(MODEL_STORAGE_KEY, model);
  }, [model]);

  useEffect(() => {
    window.localStorage.setItem(RESPONSE_STYLE_STORAGE_KEY, responseStyle);
  }, [responseStyle]);

  useEffect(() => {
    window.localStorage.setItem(SOURCE_COUNT_STORAGE_KEY, String(sourceCount));
  }, [sourceCount]);

  useEffect(() => {
    window.localStorage.setItem(STRICT_MODE_STORAGE_KEY, String(strictMode));
  }, [strictMode]);

  async function loadDocuments() {
    const response = await fetch(`${API_URL}/documents`);
    if (!response.ok) {
      return [];
    }

    const payload = await response.json();
    const nextDocuments = payload.documents ?? [];
    setDocuments(nextDocuments);
    return nextDocuments as SavedDocument[];
  }

  useEffect(() => {
    async function loadInitialDocument() {
      const nextDocuments = await loadDocuments();
      const lastDocumentId = window.localStorage.getItem(LAST_DOCUMENT_STORAGE_KEY);
      if (lastDocumentId === HOME_DOCUMENT_VALUE) {
        return;
      }
      const documentToSelect =
        nextDocuments.find((document) => document.doc_id === lastDocumentId) ?? nextDocuments[0];

      if (documentToSelect) {
        selectDocument(documentToSelect);
      }
    }

    loadInitialDocument();
  }, []);

  function selectDocument(document: SavedDocument) {
    const openedAt = new Date().toISOString();
    setDocId(document.doc_id);
    setChunkCount(document.chunks_stored);
    setFiles([]);
    setRemoteFiles(
      document.files.map((file) => ({
        ...file,
        preview_url: `${API_URL}${file.preview_url}`,
      })),
    );
    setActiveIndex(0);
    setTargetPage(null);
    setHighlightedSource(null);
    setDocuments((current) =>
      current
        .map((item) =>
          item.doc_id === document.doc_id ? { ...item, last_opened_at: openedAt } : item,
        )
        .sort((left, right) =>
          (right.last_opened_at ?? right.uploaded_at).localeCompare(left.last_opened_at ?? left.uploaded_at),
        ),
    );
    fetch(`${API_URL}/documents/${document.doc_id}/open`, { method: "POST" }).catch(() => {});
    window.localStorage.setItem(LAST_DOCUMENT_STORAGE_KEY, document.doc_id);
  }

  function goHome() {
    setDocId(null);
    setChunkCount(null);
    setFiles([]);
    setRemoteFiles([]);
    setActiveIndex(0);
    setTargetPage(null);
    setHighlightedSource(null);
    window.localStorage.setItem(LAST_DOCUMENT_STORAGE_KEY, HOME_DOCUMENT_VALUE);
  }

  function jumpToSource(source: Source) {
    const page = Number(source.page);
    const sourceIndex = remoteFiles.findIndex((file) => file.filename === source.filename);

    if (sourceIndex >= 0) {
      setActiveIndex(sourceIndex);
    }

    setTargetPage(Number.isFinite(page) && page > 0 ? page : null);
    setHighlightedSource(source);
  }

  function changeActiveIndex(index: number) {
    setActiveIndex(index);
    setTargetPage(null);
    setHighlightedSource(null);
  }

  async function deleteDocument(document: SavedDocument) {
    setIsDeletingDocument(true);
    let didDelete = false;

    try {
      const response = await fetch(`${API_URL}/documents/${document.doc_id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        return;
      }

      didDelete = true;
      const nextDocuments = documents.filter((item) => item.doc_id !== document.doc_id);
      setDocuments(nextDocuments);

      if (docId === document.doc_id) {
        const nextDocument = nextDocuments[0];
        if (nextDocument) {
          selectDocument(nextDocument);
        } else {
          window.localStorage.removeItem(LAST_DOCUMENT_STORAGE_KEY);
          setDocId(null);
          setChunkCount(null);
          setFiles([]);
          setRemoteFiles([]);
          setActiveIndex(0);
        }
      }
    } finally {
      if (didDelete) {
        setDocumentPendingDelete(null);
      }
      setIsDeletingDocument(false);
    }
  }

  async function renameDocument(document: SavedDocument, title: string) {
    setIsRenamingDocument(true);

    try {
      const response = await fetch(`${API_URL}/documents/${document.doc_id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        return;
      }

      const payload = await response.json();
      const updatedDocument = payload.document as SavedDocument;
      setDocuments((current) =>
        current.map((item) => (item.doc_id === updatedDocument.doc_id ? updatedDocument : item)),
      );
      setDocumentPendingRename(null);
    } finally {
      setIsRenamingDocument(false);
    }
  }

  return (
    <main className="h-screen w-screen overflow-hidden bg-white text-neutral-950 transition-colors dark:bg-[#0b0d12] dark:text-neutral-100">
      <div className="flex h-full w-full overflow-hidden bg-white dark:bg-neutral-950">
        <aside className="hidden w-[278px] shrink-0 overflow-hidden md:block">
          <FileUpload
            docId={docId}
            chunkCount={chunkCount}
            documents={documents}
            selectedDocumentId={docId}
            activeIndex={activeIndex}
            onActiveIndexChange={changeActiveIndex}
            onFilesChange={(nextFiles) => {
              setFiles(nextFiles);
              setRemoteFiles([]);
              if (nextFiles.length > 0) {
                setDocId(null);
                setChunkCount(null);
              }
            }}
            onHome={goHome}
            onSelectDocument={selectDocument}
            onRenameDocument={setDocumentPendingRename}
            onDeleteDocument={setDocumentPendingDelete}
            onUploaded={async (nextDocId, nextChunkCount) => {
              setDocId(nextDocId);
              setChunkCount(nextChunkCount);
              window.localStorage.setItem(LAST_DOCUMENT_STORAGE_KEY, nextDocId);
              const nextDocuments = await loadDocuments();
              const uploadedDocument = nextDocuments.find((document) => document.doc_id === nextDocId);
              if (uploadedDocument) {
                selectDocument(uploadedDocument);
              }
            }}
          />
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-5 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold">
                {isHome
                  ? "Home"
                  : files[activeIndex]?.name ?? remoteFiles[activeIndex]?.filename ?? "DocuChat workspace"}
              </h1>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Local PDF chat powered by Ollama and ChromaDB
              </p>
            </div>
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSettingsOpen((value) => !value)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                aria-label="Settings"
                title="Settings"
              >
                <Settings2 size={17} />
              </button>
              {isSettingsOpen ? (
                <div className="absolute right-0 top-11 z-20 w-72 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-neutral-950">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">Settings</div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">Chat behavior</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDarkMode((value) => !value)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
                      aria-label="Toggle dark mode"
                      title="Toggle dark mode"
                    >
                      {darkMode ? <Sun size={17} /> : <Moon size={17} />}
                    </button>
                  </div>
                  {modelStatus ? (
                    <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-100">
                      {modelStatus}
                    </div>
                  ) : null}
                  <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Model
                    <select
                      value={model}
                      onChange={(event) => setModel(event.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-neutral-300 bg-white px-2 text-sm text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    >
                      {models.map((chatModel) => (
                        <option key={chatModel} value={chatModel}>
                          {chatModel}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="mt-3 block text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Response style
                    <select
                      value={responseStyle}
                      onChange={(event) => setResponseStyle(event.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-neutral-300 bg-white px-2 text-sm text-neutral-900 outline-none focus:border-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    >
                      <option value="balanced">Balanced</option>
                      <option value="concise">Concise</option>
                      <option value="detailed">Detailed</option>
                    </select>
                  </label>
                  <label className="mt-3 block text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Source count
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={sourceCount}
                      onChange={(event) => setSourceCount(Number(event.target.value))}
                      className="mt-2 w-full accent-blue-600"
                    />
                    <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">
                      {sourceCount} source{sourceCount === 1 ? "" : "s"} per answer
                    </span>
                  </label>
                  <label className="mt-3 flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2 text-sm text-neutral-700 dark:border-neutral-800 dark:text-neutral-200">
                    <span>Strict citation mode</span>
                    <input
                      type="checkbox"
                      checked={strictMode}
                      onChange={(event) => setStrictMode(event.target.checked)}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </label>
                </div>
              ) : null}
            </div>
          </header>

          <div className="h-[320px] shrink-0 border-b border-neutral-200 md:hidden dark:border-neutral-800">
            <FileUpload
              docId={docId}
              chunkCount={chunkCount}
              documents={documents}
              selectedDocumentId={docId}
              activeIndex={activeIndex}
              onActiveIndexChange={changeActiveIndex}
              onFilesChange={(nextFiles) => {
                setFiles(nextFiles);
                setRemoteFiles([]);
                if (nextFiles.length > 0) {
                  setDocId(null);
                  setChunkCount(null);
                }
              }}
              onHome={goHome}
              onSelectDocument={selectDocument}
              onRenameDocument={setDocumentPendingRename}
              onDeleteDocument={setDocumentPendingDelete}
              onUploaded={async (nextDocId, nextChunkCount) => {
                setDocId(nextDocId);
                setChunkCount(nextChunkCount);
                window.localStorage.setItem(LAST_DOCUMENT_STORAGE_KEY, nextDocId);
                const nextDocuments = await loadDocuments();
                const uploadedDocument = nextDocuments.find((document) => document.doc_id === nextDocId);
                if (uploadedDocument) {
                  selectDocument(uploadedDocument);
                }
              }}
            />
          </div>

          {isHome ? (
            <HomeScreen documents={documents} />
          ) : (
            <ResizableWorkspace
              preview={
                <DocumentPreview
                  files={files}
                  remoteFiles={remoteFiles}
                  activeIndex={activeIndex}
                  onActiveIndexChange={changeActiveIndex}
                  targetPage={targetPage}
                  highlightedSource={highlightedSource}
                />
              }
              chat={
                <ChatWindow
                  docId={docId}
                  model={model}
                  responseStyle={responseStyle}
                  sourceCount={sourceCount}
                  strictMode={strictMode}
                  onSourceClick={jumpToSource}
                />
              }
            />
          )}
        </section>
      </div>
      <DeleteDocumentDialog
        document={documentPendingDelete}
        isDeleting={isDeletingDocument}
        onCancel={() => {
          if (!isDeletingDocument) {
            setDocumentPendingDelete(null);
          }
        }}
        onConfirm={async () => {
          if (documentPendingDelete) {
            await deleteDocument(documentPendingDelete);
          }
        }}
      />
      <RenameDocumentDialog
        document={documentPendingRename}
        isSaving={isRenamingDocument}
        onCancel={() => {
          if (!isRenamingDocument) {
            setDocumentPendingRename(null);
          }
        }}
        onSave={async (title) => {
          if (documentPendingRename) {
            await renameDocument(documentPendingRename, title);
          }
        }}
      />
    </main>
  );
}
