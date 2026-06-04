"use client";

import { FileText, GripVertical, MessageSquare } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

const CHAT_WIDTH_STORAGE_KEY = "docuchat.chatWidth";
const DEFAULT_CHAT_WIDTH = 420;
const MIN_CHAT_WIDTH = 340;
const MIN_PREVIEW_WIDTH = 420;

type ResizableWorkspaceProps = {
  preview: ReactNode;
  chat: ReactNode;
};

export default function ResizableWorkspace({ preview, chat }: ResizableWorkspaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [chatWidth, setChatWidth] = useState(DEFAULT_CHAT_WIDTH);
  const [isDragging, setIsDragging] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"preview" | "chat">("preview");

  useEffect(() => {
    const savedWidth = window.localStorage.getItem(CHAT_WIDTH_STORAGE_KEY);
    const parsedWidth = savedWidth ? Number(savedWidth) : null;

    if (parsedWidth && Number.isFinite(parsedWidth)) {
      setChatWidth(Math.max(MIN_CHAT_WIDTH, parsedWidth));
    }
  }, []);

  useEffect(() => {
    if (!isDragging) {
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const rect = container.getBoundingClientRect();
      const maxChatWidth = Math.max(MIN_CHAT_WIDTH, rect.width - MIN_PREVIEW_WIDTH);
      const nextWidth = Math.min(
        maxChatWidth,
        Math.max(MIN_CHAT_WIDTH, rect.right - event.clientX),
      );

      setChatWidth(nextWidth);
    }

    function handlePointerUp() {
      setIsDragging(false);
    }

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging]);

  useEffect(() => {
    window.localStorage.setItem(CHAT_WIDTH_STORAGE_KEY, String(Math.round(chatWidth)));
  }, [chatWidth]);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col md:hidden">
        <div className="grid h-12 shrink-0 grid-cols-2 border-b border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-neutral-950">
          <button
            type="button"
            onClick={() => setMobilePanel("preview")}
            className={[
              "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition",
              mobilePanel === "preview"
                ? "bg-blue-600 text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900",
            ].join(" ")}
          >
            <FileText size={16} />
            Preview
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel("chat")}
            className={[
              "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition",
              mobilePanel === "chat"
                ? "bg-blue-600 text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900",
            ].join(" ")}
          >
            <MessageSquare size={16} />
            Chat
          </button>
        </div>
        <div className="flex min-h-0 flex-1">
          {mobilePanel === "preview" ? preview : chat}
        </div>
      </div>
      <div ref={containerRef} className="hidden min-h-0 flex-1 md:flex">
        <div className="flex min-h-0 min-w-[420px] flex-1">{preview}</div>
        <button
          type="button"
          onPointerDown={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          className={[
            "group relative z-10 flex w-3 shrink-0 cursor-col-resize items-center justify-center border-l border-r border-neutral-200 bg-neutral-100 transition hover:bg-blue-100 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-blue-950",
            isDragging ? "bg-blue-100 dark:bg-blue-950" : "",
          ].join(" ")}
          aria-label="Resize chat panel"
          title="Resize chat panel"
        >
          <GripVertical
            size={16}
            className="text-neutral-400 transition group-hover:text-blue-600 dark:text-neutral-600 dark:group-hover:text-blue-300"
          />
        </button>
        <div className="flex min-h-0 min-w-[340px] shrink-0" style={{ width: chatWidth }}>
          {chat}
        </div>
      </div>
    </>
  );
}
