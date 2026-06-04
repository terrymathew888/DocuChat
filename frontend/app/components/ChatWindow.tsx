"use client";

import { Eraser, RotateCcw, Send } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";

import MessageBubble, { ChatMessage } from "./MessageBubble";
import { Source } from "./SourceCitation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type ChatWindowProps = {
  docId: string | null;
  model: string;
  responseStyle: string;
  sourceCount: number;
  strictMode: boolean;
  onSourceClick?: (source: Source) => void;
};

function parseStreamEvent(value: string): { token?: string; sources?: Source[]; responseTimeMs?: number; error?: string } {
  try {
    const parsed = JSON.parse(value);
    if (parsed.sources) {
      return { sources: parsed.sources, responseTimeMs: parsed.responseTimeMs };
    }
    if (parsed.error) {
      return { error: parsed.error };
    }
  } catch {
    return { token: value };
  }

  return { token: value };
}

function formatChatError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("model") && normalized.includes("not found")) {
    return "That Ollama model is not installed. Pull it in PowerShell or choose another model in Settings.";
  }

  if (normalized.includes("could not retrieve document context")) {
    return "Could not search this document. Try re-uploading it or selecting a saved document again.";
  }

  if (normalized.includes("failed to fetch")) {
    return "Could not reach the backend server. Make sure FastAPI is running on port 8000.";
  }

  if (normalized.includes("connection refused") || normalized.includes("ollama")) {
    return "Could not reach Ollama. Make sure Ollama is running before asking a question.";
  }

  return message;
}

export default function ChatWindow({
  docId,
  model,
  responseStyle,
  sourceCount,
  strictMode,
  onSourceClick,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatStatus, setChatStatus] = useState<string | null>(null);
  const [chatStartedAt, setChatStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!chatStartedAt) {
      setElapsedSeconds(0);
      return;
    }

    setElapsedSeconds(Math.floor((performance.now() - chatStartedAt) / 1000));
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((performance.now() - chatStartedAt) / 1000));
    }, 500);

    return () => window.clearInterval(timer);
  }, [chatStartedAt]);

  useEffect(() => {
    async function loadMessages() {
      if (!docId) {
        setMessages([]);
        return;
      }

      setError(null);
      const response = await fetch(`${API_URL}/documents/${docId}/messages`);
      if (!response.ok) {
        setMessages([]);
        return;
      }

      const payload = await response.json();
      setMessages(payload.messages ?? []);
    }

    loadMessages();
  }, [docId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  async function requestAnswer(userMessage: ChatMessage, baseMessages: ChatMessage[]) {
    const assistantMessage: ChatMessage = { role: "assistant", content: "" };
    const requestHistory = [...baseMessages, userMessage].map(({ role, content }) => ({ role, content }));
    const assistantIndex = baseMessages.length + 1;
    const startedAt = performance.now();

    setMessages([...baseMessages, userMessage, assistantMessage]);
    setQuery("");
    setIsStreaming(true);
    setChatStartedAt(startedAt);
    setChatStatus("Retrieving context");
    setError(null);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: userMessage.content,
          doc_id: docId,
          model,
          response_style: responseStyle,
          source_count: sourceCount,
          strict_mode: strictMode,
          chat_history: requestHistory.slice(-6),
        }),
      });

      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.detail ?? "Chat request failed.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let hasFirstToken = false;

      setChatStatus("Thinking");

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const eventText of events) {
          const line = eventText
            .split("\n")
            .find((entry) => entry.startsWith("data: "));

          if (!line) {
            continue;
          }

          const event = parseStreamEvent(line.slice(6));

          if (event.error) {
            throw new Error(event.error);
          }

          if (event.sources) {
            const responseTimeMs = event.responseTimeMs ?? Math.round(performance.now() - startedAt);
            setMessages((current) =>
              current.map((message, index) =>
                index === assistantIndex
                  ? { ...message, sources: event.sources, responseTimeMs }
                  : message,
              ),
            );
            continue;
          }

          if (event.token) {
            if (!hasFirstToken) {
              hasFirstToken = true;
              setChatStatus("Streaming answer");
            }
            setMessages((current) =>
              current.map((message, index) =>
                index === assistantIndex
                  ? { ...message, content: `${message.content}${event.token}` }
                  : message,
              ),
            );
          }
        }
      }
    } catch (chatError) {
      const message = chatError instanceof Error ? chatError.message : "Chat request failed.";
      setError(formatChatError(message));
      setMessages((current) =>
        current.map((message, index) =>
          index === assistantIndex && !message.content
            ? { ...message, content: "I could not complete that request." }
            : message,
        ),
      );
    } finally {
      setIsStreaming(false);
      setChatStatus(null);
      setChatStartedAt(null);
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!docId || !query.trim() || isStreaming) {
      return;
    }

    await requestAnswer({ role: "user", content: query.trim() }, messages);
  }

  async function regenerateLastAnswer() {
    if (!docId || isStreaming) {
      return;
    }

    const lastUserIndex = [...messages].map((message) => message.role).lastIndexOf("user");
    if (lastUserIndex < 0) {
      return;
    }

    const lastUserMessage = messages[lastUserIndex];
    if (!lastUserMessage) {
      return;
    }

    await requestAnswer(lastUserMessage, messages.slice(0, lastUserIndex));
  }

  if (!docId) {
    return (
      <div className="flex min-h-[560px] items-center justify-center rounded-lg border border-neutral-200 bg-white p-8 text-center dark:border-neutral-800 dark:bg-neutral-900">
        <div>
          <h2 className="text-base font-semibold">Upload a PDF to start chatting</h2>
          <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-400">
            The chat workspace appears as soon as a document is indexed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col border-l border-neutral-200 bg-[#eef4ff] dark:border-neutral-800 dark:bg-[#111827]">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <div>
          <h2 className="text-sm font-semibold">Chat</h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {model} - {responseStyle}{strictMode ? " - strict" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={regenerateLastAnswer}
            disabled={isStreaming || !messages.some((message) => message.role === "user")}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
            title="Regenerate answer"
            aria-label="Regenerate answer"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={async () => {
              if (docId) {
                await fetch(`${API_URL}/documents/${docId}/messages`, {
                  method: "DELETE",
                });
              }
              setMessages([]);
              setError(null);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
            title="Clear chat"
            aria-label="Clear chat"
          >
            <Eraser size={17} />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {messages.length === 0 ? (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
            Ask a question about the uploaded document.
          </div>
        ) : null}
        {messages.map((message, index) => (
          <MessageBubble
            key={`${message.role}-${index}`}
            message={message}
            isStreaming={isStreaming && index === messages.length - 1}
            onSourceClick={onSourceClick}
          />
        ))}
        <div ref={scrollRef} />
      </div>

      {error ? (
        <div className="mx-4 mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      ) : null}

      {chatStatus ? (
        <div className="mx-4 mb-3 flex items-center justify-between rounded-md border border-blue-200 bg-white px-3 py-2 text-xs text-neutral-700 shadow-sm dark:border-blue-900/60 dark:bg-neutral-950 dark:text-neutral-300">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
            <span>{chatStatus}</span>
          </div>
          <span className="font-mono text-neutral-500 dark:text-neutral-400">{elapsedSeconds}s</span>
        </div>
      ) : null}

      <form onSubmit={sendMessage} className="border-t border-neutral-200 p-4 dark:border-neutral-800">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-emerald-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
            placeholder="Ask about the document"
          />
          <button
            type="submit"
            disabled={!query.trim() || isStreaming}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            title="Send"
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
