import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Plus,
  Send,
  Trash2,
  MessageSquare,
  Menu,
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

function AI() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileSidebar, setMobileSidebar] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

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
    setMobileSidebar(false);
  };

  // Open existing conversation
  const openConversation = async (id) => {
    if (loading || deleting) return;

    try {
      setError("");
      setMobileSidebar(false);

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
    <div className="relative flex h-[calc(100dvh-9rem)] min-h-[500px] w-full min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm sm:min-h-[550px]">

      {/* Mobile Sidebar Overlay */}
      {mobileSidebar && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(19rem,85vw)] flex-col border-r border-gray-100 bg-white shadow-xl transition-transform duration-300 lg:static lg:z-0 lg:w-72 lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          mobileSidebar
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e6f4f2] text-[#087e78]">
              <Bot size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate font-bold text-gray-900">
                Student Assistant
              </h2>
              <p className="text-xs text-gray-400">
                Your AI study partner
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileSidebar(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          <button
            onClick={handleNewChat}
            disabled={loading || deleting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087e78] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#06635f] disabled:opacity-50"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        <div className="px-4 pb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Recent conversations
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {historyLoading ? (
            <div className="flex justify-center py-8">
              <LoaderCircle
                className="animate-spin text-[#087e78]"
                size={22}
              />
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-gray-400">
              No conversations yet.
            </p>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation._id}
                className={`group flex min-w-0 items-center gap-2 rounded-xl px-3 py-3 transition ${
                  activeId === conversation._id
                    ? "bg-[#e6f4f2] text-[#087e78]"
                    : "text-gray-600 hover:bg-gray-50"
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
                  className="shrink-0 rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-40"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-gray-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-[#f6f9f8] p-3">
            <GraduationCap
              size={22}
              className="shrink-0 text-[#087e78]"
            />

            <div className="min-w-0">
              <p className="text-xs font-bold text-gray-700">
                Keep Learning
              </p>
              <p className="text-xs text-gray-400">
                Learn something new today.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Chat Area */}
      <section className="flex min-w-0 flex-1 flex-col">

        {/* Header */}
        <header className="flex h-[65px] shrink-0 items-center justify-between gap-2 border-b border-gray-100 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              onClick={() => setMobileSidebar(true)}
              aria-label="Open conversations"
              className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-gray-900 sm:text-base">
                Student Assistant AI
              </h1>
              <p className="text-xs text-gray-400">
                Powered by Edunexa
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1.5 text-[10px] font-semibold text-green-700 sm:px-3 sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            AI Assistant
          </div>
        </header>

        {/* Messages */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-6 lg:px-8">

          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-8 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e6f4f2] text-[#087e78]">
                <Sparkles size={32} />
              </div>

              <h2 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                How can I help you today?
              </h2>

              <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
                Ask me anything about programming, mathematics,
                science, or your academic subjects.
              </p>

              <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      setInput(suggestion);
                      textareaRef.current?.focus();
                    }}
                    className="rounded-xl border border-gray-200 bg-white p-4 text-left text-sm font-medium text-gray-600 transition hover:border-[#087e78] hover:bg-[#f6fbfa] hover:text-[#087e78]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 sm:space-y-7">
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
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${
                      message.role === "assistant"
                        ? "bg-[#e6f4f2] text-[#087e78]"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <Bot size={19} />
                    ) : (
                      <User size={18} />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[88%] rounded-2xl px-3 py-3 text-sm leading-7 sm:max-w-[80%] sm:px-4 ${
                      message.role === "user"
                        ? "rounded-tr-sm bg-[#087e78] text-white"
                        : "rounded-tl-sm bg-gray-50 text-gray-700"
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
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e6f4f2] text-[#087e78] sm:h-9 sm:w-9">
                    <Bot size={19} />
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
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
          <div className="mx-3 mb-2 flex min-w-0 items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 sm:mx-6 lg:mx-8">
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

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="shrink-0 border-t border-gray-100 bg-white p-3 sm:px-6 sm:py-5 lg:px-8"
        >
          <div className="mx-auto max-w-3xl">
            <div className="flex min-w-0 items-end gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm transition focus-within:border-[#087e78] focus-within:ring-2 focus-within:ring-[#087e78]/10">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask your study question..."
                rows={1}
                maxLength={2000}
                disabled={loading}
                className="max-h-32 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-2 py-3 text-sm text-gray-700 outline-none placeholder:text-gray-400 disabled:opacity-60 sm:px-3"
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#087e78] text-white transition hover:bg-[#06635f] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
              >
                {loading ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </div>

            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-1 text-center text-[10px] text-gray-400 sm:text-xs">
              <span>
                AI can make mistakes. Verify important academic information.
              </span>
              <span>{input.length}/2000</span>
            </p>
          </div>
        </form>
      </section>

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