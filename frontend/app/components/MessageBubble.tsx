"use client";

import SourceCitation, { Source } from "./SourceCitation";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  responseTimeMs?: number;
};

type MessageBubbleProps = {
  message: ChatMessage;
  isStreaming?: boolean;
  onSourceClick?: (source: Source) => void;
};

function TypingIndicator() {
  return (
    <span className="inline-flex items-center gap-1 px-1 py-2" aria-label="Assistant is typing">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="h-1.5 w-1.5 rounded-full bg-neutral-500 animate-blink"
          style={{ animationDelay: `${index * 160}ms` }}
        />
      ))}
    </span>
  );
}

export default function MessageBubble({ message, isStreaming = false, onSourceClick }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[86%] ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={[
            "rounded-lg px-4 py-3 text-sm leading-6 shadow-sm",
            isUser
              ? "bg-blue-700 text-white"
              : "border border-neutral-200 bg-neutral-100 text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100",
          ].join(" ")}
        >
          {message.content ? <p className="whitespace-pre-wrap">{message.content}</p> : null}
          {isStreaming && !message.content ? <TypingIndicator /> : null}
        </div>
        {!isUser && message.responseTimeMs ? (
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {message.responseTimeMs} ms
          </div>
        ) : null}
        {!isUser && message.sources ? (
          <SourceCitation sources={message.sources} onSourceClick={onSourceClick} />
        ) : null}
      </div>
    </div>
  );
}
