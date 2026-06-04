"use client";

export type Source = {
  page: number | string;
  filename: string;
  snippet?: string;
};

type SourceCitationProps = {
  sources: Source[];
  onSourceClick?: (source: Source) => void;
};

export default function SourceCitation({ sources, onSourceClick }: SourceCitationProps) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap gap-2">
        {sources.map((source) => (
          <button
            key={`${source.filename}-${source.page}`}
            type="button"
            onClick={() => onSourceClick?.(source)}
            className="rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:border-blue-500 dark:hover:text-blue-300"
            title={`${source.filename}, page ${source.page}`}
          >
            Page {source.page} - {source.filename}
          </button>
        ))}
      </div>
      {sources.some((source) => source.snippet) ? (
        <div className="space-y-1">
          {sources.map((source) =>
            source.snippet ? (
              <div
                key={`${source.filename}-${source.page}-snippet`}
                className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs leading-5 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400"
              >
                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                  Page {source.page}
                </span>
                <span> - {source.snippet}</span>
              </div>
            ) : null,
          )}
        </div>
      ) : null}
    </div>
  );
}
