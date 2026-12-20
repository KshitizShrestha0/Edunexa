import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Plus,
  ArrowRight,
  Trash2,
  MessageSquare,
  History as HistoryIcon,
  X,
  Sparkles,
  User,
  LoaderCircle,
  GraduationCap,
  AlertCircle,
  ShieldAlert,
  Copy,
  Check,
} from "lucide-react";

import api from "../lib/api";

// Code block with copy button
function CodeBlock({ children }) {
  const preRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      const text = preRef.current?.innerText.replace(/\n$/, "") || "";
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch (err) {
      console.error("Copy error:", err);
    }
  };

  return (
    <div className="my-4 w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100 shadow-sm">
      <div className="flex justify-end border-b border-gray-200 px-2 py-1">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 transition hover:bg-gray-200 hover:text-[#087e78]"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>

      <pre
        ref={preRef}
        className="block w-full max-w-full overflow-x-auto whitespace-pre p-3 text-xs sm:p-4 sm:text-sm"
      >
        {children}
      </pre>
    </div>
  );
}

// Markdown styling for AI responses
const markdownComponents = {
  h1: ({ children }) => (
    <h1 className="mb-3 mt-5 break-words text-lg font-bold text-gray-900 sm:text-xl">
      {children}
    </h1>
  ),

  h2: ({ children }) => (
    <h2 className="mb-3 mt-5 break-words text-base font-bold text-gray-900 sm:text-lg">
      {children}
    </h2>
  ),

  h3: ({ children }) => (
    <h3 className="mb-2 mt-4 break-words text-base font-bold text-gray-900">
      {children}
    </h3>
  ),

  p: ({ children }) => (
    <p className="mb-3 break-words leading-7 text-gray-700 last:mb-0">
      {children}
    </p>
  ),

  strong: ({ children }) => (
    <strong className="font-bold text-gray-900">
      {children}
    </strong>
  ),

  ul: ({ children }) => (
    <ul className="mb-3 ml-5 list-disc space-y-1 text-gray-700">
      {children}
    </ul>
  ),

  ol: ({ children }) => (
    <ol className="mb-3 ml-5 list-decimal space-y-1 text-gray-700">
      {children}
    </ol>
  ),

  li: ({ children }) => (
    <li className="break-words pl-1 leading-7">
      {children}
    </li>
  ),

  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-4 border-[#087e78] bg-gray-100 px-4 py-3 text-gray-600">
      {children}
    </blockquote>
  ),

  hr: () => <hr className="my-5 border-gray-200" />,

  code: ({ className, children, ...props }) => {
    const isBlock =
      Boolean(className) || String(children).includes("\n");

    return isBlock ? (
      <code
        className="font-mono text-xs leading-6 text-gray-800 sm:text-[13px]"
        {...props}
      >
        {children}
      </code>
    ) : (
      <code
        className="break-all rounded-md border border-gray-200 bg-gray-200 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-800"
        {...props}
      >
        {children}
      </code>
    );
  },

  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,

  table: ({ children }) => (
    <div className="my-4 w-full max-w-full overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        {children}
      </table>
    </div>
  ),

  th: ({ children }) => (
    <th className="border-b border-gray-200 bg-gray-100 px-3 py-3 font-bold text-gray-800 sm:px-4">
      {children}
    </th>
  ),

  td: ({ children }) => (
    <td className="border-b border-gray-100 px-3 py-3 text-gray-700 sm:px-4">
      {children}
    </td>
  ),

  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-medium text-[#087e78] underline hover:text-[#06635f]"
    >
      {children}
    </a>
  ),
};

// Edunexa teal theme backgrounds
const heroBackground =
  "radial-gradient(ellipse 95% 40% at 50% 35%, rgba(8,126,120,0.13) 0%, rgba(8,126,120,0) 72%), linear-gradient(to bottom, #F8FCFB 0%, #EFF8F6 48%, #DCEFEB 100%)";

const chatBackground =
  "radial-gradient(ellipse 90% 35% at 50% 0%, rgba(20,184,166,0.16) 0%, rgba(20,184,166,0) 75%), linear-gradient(to bottom, #0B3D3A 0%, #092F2D 55%, #082725 100%)";

function AI() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const hasChat = messages.length > 0 || loading;

  // Load conversation history
  const loadConversations = async () => {
    try {
      const response = await api.get("/ai/conversations");
      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error("History error:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Start new chat
  const handleNewChat = () => {
    if (loading || deleting) return;

    setActiveId(null);
    setMessages([]);
    setInput("");
    setError("");
    setHistoryOpen(false);
  };

  // Open existing conversation
  const openConversation = async (id) => {
    if (loading || deleting) return;

    try {
      setError("");
      setHistoryOpen(false);

      const response = await api.get(`/ai/conversations/${id}`);

      setActiveId(id);
      setMessages(response.data.data.messages || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load this conversation."
      );
    }
  };

  // Open delete modal
  const confirmDelete = (conversation) => {
    setDeleteTarget(conversation);
  };

  // Delete conversation
  const deleteConversation = async () => {
    if (!deleteTarget || deleting) return;

    const id = deleteTarget._id;

    try {
      setDeleting(true);
      setError("");

      await api.delete(`/ai/conversations/${id}`);

      setConversations((prev) =>
        prev.filter((item) => item._id !== id)
      );

      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }

      setDeleteTarget(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete conversation."
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // Send message to AI
  const handleSend = async (e) => {
    e?.preventDefault();

    const cleanMessage = input.trim();

    if (!cleanMessage || loading) return;

    if (cleanMessage.length > 2000) {
      setError("Message cannot exceed 2000 characters.");
      return;
    }

    const userMessage = {
      role: "user",
      content: cleanMessage,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const payload = {
        message: cleanMessage,
        ...(activeId ? { conversationId: activeId } : {}),
      };

      const response = await api.post("/ai/chat", payload, {
        headers: {
          "Idempotency-Key": crypto.randomUUID(),
        },
      });

      const result = response.data.data;

      setActiveId(result.conversationId);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          createdAt: new Date().toISOString(),
        },
      ]);

      await loadConversations();
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Something went wrong. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  // Enter to send, Shift + Enter for new line
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    "Explain a programming concept",
    "Help me solve a mathematics problem",
    "Explain a science topic",
    "Help me understand JavaScript",
  ];

  return (
    <div className="relative flex h-[calc(100dvh-9rem)] min-h-[560px] w-full min-w-0 flex-col overflow-hidden rounded-3xl border border-white/20 bg-[#082725] shadow-[0_20px_60px_rgba(5,27,21,0.35)]">

      {/* Background layers */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          hasChat ? "opacity-0" : "opacity-100"
        }`}
        style={{ background: heroBackground }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          hasChat ? "opacity-100" : "opacity-0"
        }`}
        style={{ background: chatBackground }}
      />

      {/* History drawer overlay */}
      {historyOpen && (
        <button
          type="button"
          aria-label="Close history"
          className="absolute inset-0 z-20 bg-black/40"
          onClick={() => setHistoryOpen(false)}
        />
      )}

      {/* History drawer */}
      <aside
        aria-hidden={!historyOpen}
        className={`absolute inset-y-0 left-0 z-30 flex w-[min(20rem,88%)] flex-col border-r border-white/10 bg-[#073b37]/95 text-emerald-50 shadow-2xl backdrop-blur-xl transition-transform duration-300 ${
          historyOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087e78] text-white">
              <Bot size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate font-bold text-white">
                Student Assistant
              </h2>
              <p className="text-xs text-emerald-100/60">
                Your AI study partner
              </p>
            </div>
          </div>

          <button
            onClick={() => setHistoryOpen(false)}
            aria-label="Close history"
            className="rounded-full p-2 text-emerald-100/70 transition hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          <button
            onClick={handleNewChat}
            disabled={loading || deleting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#087e78] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0f938a] disabled:opacity-50"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        <div className="px-4 pb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-100/50">
            Recent conversations
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {historyLoading ? (
            <div className="flex justify-center py-8">
              <LoaderCircle
                className="animate-spin text-[#5eead4]"
                size={22}
              />
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-emerald-100/50">
              No conversations yet.
            </p>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation._id}
                className={`group flex min-w-0 items-center gap-2 rounded-2xl px-3 py-3 transition ${
                  activeId === conversation._id
                    ? "bg-white/10 text-[#5eead4]"
                    : "text-emerald-50/80 hover:bg-white/5"
                }`}
              >
                <button
                  onClick={() =>
                    openConversation(conversation._id)
                  }
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <MessageSquare
                    size={17}
                    className="shrink-0"
                  />

                  <span className="truncate text-sm font-medium">
                    {conversation.title || "New Chat"}
                  </span>
                </button>

                <button
                  onClick={() => confirmDelete(conversation)}
                  title="Delete conversation"
                  aria-label="Delete conversation"
                  disabled={deleting}
                  className="shrink-0 rounded-full p-1.5 text-emerald-100/50 transition hover:bg-red-500/20 hover:text-red-300 sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-40"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <GraduationCap
              size={22}
              className="shrink-0 text-[#5eead4]"
            />

            <div className="min-w-0">
              <p className="text-xs font-bold text-white">
                Keep Learning
              </p>
              <p className="text-xs text-emerald-100/60">
                Learn something new today.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
        <div
          className={`text-xl font-black tracking-tight transition-colors duration-700 sm:text-2xl ${
            hasChat ? "text-[#5eead4]" : "text-[#075e59]"
          }`}
        >
          Edunexa Portal
        </div>

        <nav className="flex items-center gap-1 rounded-full bg-white/95 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur">
          <button
            type="button"
            onClick={handleNewChat}
            disabled={loading || deleting}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-gray-800 transition hover:bg-[#e6f4f1] disabled:opacity-50 sm:px-4"
          >
            <Plus size={14} />
            New Chat
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-gray-800 transition hover:bg-[#e6f4f1] sm:px-4"
          >
            <HistoryIcon size={14} />
            History
          </button>
        </nav>

        <div className="flex items-center gap-2 rounded-full bg-black py-1 pl-1 pr-1 text-white sm:pr-4">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#087e78]">
            <Sparkles size={14} />
          </span>
          <span className="hidden text-[11px] font-semibold sm:inline">
           student Assistant AI
          </span>
          <span className="mr-1 h-2 w-2 rounded-full bg-[#14b8a6] sm:mr-0" />
        </div>
      </header>

      {/* Main area */}
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-3 sm:px-8">
        {!hasChat ? (
          <div className="flex min-h-full flex-col items-center justify-center text-center">
            <h1 className="select-none bg-gradient-to-b from-[#064e49] via-[#087e78] to-[#14b8a6]/30 bg-clip-text pb-2 text-[clamp(3.5rem,14vw,9.5rem)] font-black leading-[0.9] tracking-tighter text-transparent">
              Edunexa
            </h1>

            <p className="mt-1 flex items-center gap-1.5 rounded-full bg-white/60 px-3.5 py-1.5 text-xs font-semibold text-[#075e59] backdrop-blur">
              <Sparkles size={13} />
              Student Assistant AI
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 py-4 sm:space-y-7">
            {messages.map((message, index) => (
              <div
                key={message._id || `${index}-${message.createdAt}`}
                className={`flex min-w-0 gap-2.5 sm:gap-3 ${
                  message.role === "user"
                    ? "flex-row-reverse"
                    : "flex-row"
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${
                    message.role === "assistant"
                      ? "bg-[#087e78] text-white"
                      : "bg-white/90 text-[#075e59]"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <Bot size={19} />
                  ) : (
                    <User size={18} />
                  )}
                </div>

                <div
                  className={`min-w-0 max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-7 shadow-lg sm:max-w-[80%] ${
                    message.role === "user"
                      ? "rounded-tr-md bg-[#087e78] font-medium text-white"
                      : "rounded-tl-md bg-[#F2F8F7] text-gray-700"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <div className="min-w-0 break-words">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={markdownComponents}
                      >
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#087e78] text-white sm:h-9 sm:w-9">
                  <Bot size={19} />
                </div>

                <div className="flex items-center gap-2 rounded-3xl rounded-tl-md bg-[#F2F8F7] px-4 py-3 text-sm text-gray-500 shadow-lg">
                  <LoaderCircle
                    size={17}
                    className="animate-spin text-[#087e78]"
                  />
                  Thinking...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="relative z-10 mx-3 mb-2 flex min-w-0 items-start gap-2 rounded-2xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 sm:mx-8">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <span className="min-w-0 flex-1 break-words">
            {error}
          </span>

          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 hover:bg-red-100"
            aria-label="Close error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Prompt box */}
      <form
        onSubmit={handleSend}
        className="relative z-10 shrink-0 px-3 pb-4 pt-2 sm:px-8 sm:pb-6"
      >
        <div
          className={`mx-auto w-full transition-all duration-500 ${
            hasChat ? "max-w-3xl" : "max-w-2xl"
          }`}
        >
          <div className="rounded-[28px] border-[5px] border-[#087e78]/80 bg-gradient-to-br from-[#063d39] via-[#075e59] to-[#087e78] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.35)] transition focus-within:border-[#5eead4]/80">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                hasChat
                  ? "Ask a follow-up question..."
                  : "What do you want to know?"
              }
              rows={hasChat ? 2 : 3}
              maxLength={2000}
              disabled={loading}
              className="max-h-40 min-h-[56px] w-full resize-none bg-transparent px-2 py-1 text-sm text-white outline-none placeholder:text-teal-100/70 disabled:opacity-60"
            />

            <div className="mt-2 flex items-center justify-between">
              <span className="px-2 text-[10px] text-emerald-100/50">
                {input.length}/2000
              </span>

              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d9f2ee] text-[#075e59] transition hover:bg-[#5eead4] disabled:cursor-not-allowed disabled:bg-emerald-100/20 disabled:text-emerald-100/40"
              >
                {loading ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <ArrowRight size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Suggestions (home screen only) */}
          {!hasChat && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    textareaRef.current?.focus();
                  }}
                  className="rounded-full border border-white/15 bg-white/90 px-3.5 py-2 text-xs font-medium text-black backdrop-blur transition hover:border-[#087e78]/60 hover:bg-white hover:text-[#087e78]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <p className="mt-3 text-center text-[10px] text-emerald-100/60 sm:text-xs">
            AI can make mistakes. Verify important academic information.
          </p>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                <ShieldAlert size={28} />
              </div>
            </div>

            <div className="mt-4 text-center">
              <h2
                id="delete-title"
                className="text-lg font-bold text-gray-900 sm:text-xl"
              >
                Delete Conversation?
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Are you sure you want to delete this conversation?
                This action cannot be undone.
              </p>

              <p className="mt-3 truncate rounded-lg bg-gray-50 px-3 py-2 text-sm font-medium text-gray-700">
                {deleteTarget.title || "New Chat"}
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={deleteConversation}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AI;