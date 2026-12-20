
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageCircle,
  Search,
  Plus,
  Send,
  ArrowLeft,
  RefreshCw,
  Check,
  CheckCheck,
  X,
  User,
  Users,
  LoaderCircle,
  MessagesSquare,
  ArrowUpRight,
} from "lucide-react";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

function Avatar({ person, size = "md" }) {
  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-12 w-12 text-base",
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light font-bold text-primary dark:bg-primary/20 ${sizes[size]}`}
    >
      {person?.avatar ? (
        <img
          src={person.avatar}
          alt={person.name || "User"}
          className="h-full w-full object-cover"
        />
      ) : (
        person?.name?.charAt(0)?.toUpperCase() || <User size={18} />
      )}
    </div>
  );
}

function Messages() {
  const { user } = useAuth();

  const currentUserId = user?._id || user?.id;

  const [conversations, setConversations] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [loading, setLoading] = useState(true);
  const [messageLoading, setMessageLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const messageInputRef = useRef(null);

  const getOtherParticipant = (conversation) => {
    return conversation.participants?.find(
      (participant) =>
        String(participant._id || participant.id) !==
        String(currentUserId)
    );
  };

  const getUnreadCount = (conversation) => {
    const counts = conversation.unreadCounts || {};
    return Number(counts[currentUserId] || 0);
  };

  const loadConversations = async () => {
    try {
      const response = await api.get("/messages/conversations");
      setConversations(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load conversations."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await api.get("/users/teachers");
      setTeachers(response.data.data || []);
    } catch (err) {
      console.error("Teacher loading failed:", err);
    }
  };

  const loadMessages = async (conversationId) => {
    setMessageLoading(true);

    try {
      const response = await api.get(
        `/messages/conversations/${conversationId}`
      );

      setMessages(response.data.data || []);

      await api.patch(
        `/messages/conversations/${conversationId}/read`
      );

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation._id === conversationId
            ? {
                ...conversation,
                unreadCounts: {
                  ...(conversation.unreadCounts || {}),
                  [currentUserId]: 0,
                },
              }
            : conversation
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load messages."
      );
    } finally {
      setMessageLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
    loadTeachers();
  }, []);

  useEffect(() => {
    if (selectedConversation?._id) {
      setMessages([]);
      loadMessages(selectedConversation._id);
    }
  }, [selectedConversation?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const openConversation = (conversation) => {
    setSelectedConversation(conversation);
    setError("");
  };

  const startConversation = async (teacherId) => {
    try {
      setError("");

      const response = await api.post("/messages/conversations", {
        userId: teacherId,
      });

      const conversation = response.data.data;

      await loadConversations();

      const updatedConversation = {
        ...conversation,
        participants: [
          user,
          teachers.find(
            (teacher) => String(teacher._id) === String(teacherId)
          ),
        ],
      };

      setShowNewChat(false);
      setSelectedConversation(updatedConversation);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not start conversation."
      );
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    const content = messageText.trim();

    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await api.post(
        `/messages/conversations/${selectedConversation._id}`,
        { content }
      );

      setMessages((previous) => [
        ...previous,
        response.data.data,
      ]);

      setMessageText("");

      await loadConversations();
      messageInputRef.current?.focus();
    } catch (err) {
      setError(
        err.response?.data?.message || "Message could not be sent."
      );
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = useMemo(() => {
    return conversations.filter((conversation) => {
      const person = getOtherParticipant(conversation);
      const searchText = search.toLowerCase();

      return (
        person?.name?.toLowerCase().includes(searchText) ||
        conversation.lastMessage?.toLowerCase().includes(searchText)
      );
    });
  }, [conversations, search, currentUserId]);

  const filteredTeachers = teachers.filter((teacher) =>
    teacher.name?.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const selectedPerson = selectedConversation
    ? getOtherParticipant(selectedConversation) ||
      teachers.find((teacher) =>
        selectedConversation.participants?.some(
          (participant) =>
            String(participant._id || participant.id) ===
            String(teacher._id)
        )
      )
    : null;

  return (
    <div className="w-full min-w-0 space-y-5 pb-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary dark:bg-primary/15">
              <MessagesSquare size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
                Messages
              </h1>
              <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
                Stay connected with your teachers.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setTeacherSearch("");
            setShowNewChat(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover sm:w-auto sm:py-2.5"
        >
          <Plus size={17} />
          New Message
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-danger/20 bg-danger-light p-3 text-sm text-danger dark:bg-danger/10">
          <div className="flex min-w-0 items-start gap-2">
            <MessageCircle size={17} className="mt-0.5 shrink-0" />
            <span className="break-words">{error}</span>
          </div>

          <button
            onClick={() => setError("")}
            className="shrink-0 rounded-lg p-1 hover:bg-danger/10"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* MESSAGES LAYOUT */}

      <div className="grid h-[calc(100dvh-235px)] min-h-[480px] max-h-[850px] min-w-0 grid-cols-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[350px_minmax(0,1fr)]">

        {/* CONVERSATION SIDEBAR */}

        <div
          className={`min-h-0 min-w-0 flex-col border-border bg-surface lg:flex lg:border-r ${
            selectedConversation ? "hidden" : "flex"
          }`}
        >
          {/* SIDEBAR HEADER */}

          <div className="border-b border-border p-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-text-primary">
                  All Conversations
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  {conversations.length} conversations
                </p>
              </div>

              <button
                onClick={loadConversations}
                title="Refresh conversations"
                className="rounded-lg border border-border p-2 text-text-secondary transition hover:bg-page hover:text-primary"
              >
                <RefreshCw size={16} />
              </button>
            </div>

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-xl border border-border bg-page py-2.5 pl-9 pr-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
              />
            </div>
          </div>

          {/* CONVERSATION LIST */}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex h-48 items-center justify-center">
                <LoaderCircle
                  className="animate-spin text-primary"
                  size={25}
                />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary dark:bg-primary/15">
                  <MessageCircle size={25} />
                </div>

                <p className="mt-4 text-sm font-semibold text-text-primary">
                  No conversations yet
                </p>

                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  Start a new conversation with your teacher.
                </p>

                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-4 text-xs font-semibold text-primary hover:underline"
                >
                  Start a conversation
                </button>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const person = getOtherParticipant(conversation);
                const unread = getUnreadCount(conversation);
                const isSelected =
                  selectedConversation?._id === conversation._id;

                return (
                  <button
                    key={conversation._id}
                    onClick={() => openConversation(conversation)}
                    className={`flex w-full min-w-0 items-center gap-3 border-b border-border/70 p-4 text-left transition ${
                      isSelected
                        ? "bg-primary-light/70 dark:bg-primary/10"
                        : "hover:bg-page"
                    }`}
                  >
                    <Avatar person={person} size="lg" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {person?.name || "Unknown User"}
                        </p>

                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                            {unread > 99 ? "99+" : unread}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 truncate text-xs text-text-secondary">
                        {conversation.lastMessage || "Start chatting"}
                      </p>

                      <p className="mt-1 text-[10px] capitalize text-primary">
                        {person?.role || "User"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* SIDEBAR FOOTER */}

          <div className="border-t border-border bg-page/70 px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <Users size={15} />
              <span>Connect with your teachers</span>
            </div>
          </div>
        </div>

        {/* CHAT AREA */}

        <div
          className={`min-h-0 min-w-0 flex-col bg-page/50 ${
            selectedConversation ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedConversation ? (
            <>
              {/* CHAT HEADER */}

              <div className="flex min-w-0 items-center gap-3 border-b border-border bg-surface px-3 py-3 sm:px-5">
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="rounded-lg p-2 text-text-secondary transition hover:bg-page lg:hidden"
                  title="Back to conversations"
                >
                  <ArrowLeft size={19} />
                </button>

                <Avatar person={selectedPerson} />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-text-primary">
                    {selectedPerson?.name || "Conversation"}
                  </p>
                  <p className="mt-0.5 text-xs capitalize text-text-secondary">
                    {selectedPerson?.role || "User"}
                  </p>
                </div>

                <div className="hidden items-center gap-2 rounded-full bg-success-light px-3 py-1.5 text-[11px] font-medium text-success dark:bg-success/10 sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Conversation
                </div>
              </div>

              {/* CHAT MESSAGES */}

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3 sm:p-5 lg:p-6">
                <div className="mx-auto max-w-2xl">
                  {messageLoading ? (
                    <div className="flex h-48 items-center justify-center">
                      <LoaderCircle
                        className="animate-spin text-primary"
                        size={25}
                      />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary dark:bg-primary/15">
                        <MessageCircle size={29} />
                      </div>

                      <h3 className="mt-4 text-sm font-bold text-text-primary">
                        No messages yet
                      </h3>

                      <p className="mt-1 text-xs text-text-secondary">
                        Send the first message to start chatting.
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isMine =
                        String(
                          message.sender?._id || message.sender
                        ) === String(currentUserId);

                      return (
                        <div
                          key={message._id}
                          className={`mb-4 flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-3.5 py-3 shadow-sm sm:max-w-[75%] sm:px-4 ${
                              isMine
                                ? "rounded-br-sm bg-primary text-white"
                                : "rounded-bl-sm border border-border bg-surface text-text-primary"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words text-sm leading-6">
                              {message.content}
                            </p>

                            <div
                              className={`mt-2 flex items-center justify-end gap-1 text-[10px] ${
                                isMine
                                  ? "text-white/70"
                                  : "text-text-secondary"
                              }`}
                            >
                              {new Date(
                                message.createdAt
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}

                              {isMine &&
                                (message.isRead ? (
                                  <CheckCheck size={13} />
                                ) : (
                                  <Check size={13} />
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div ref={bottomRef} />
              </div>

              {/* MESSAGE INPUT */}

              <form
                onSubmit={sendMessage}
                className="flex items-center gap-2 border-t border-border bg-surface p-3 sm:gap-3 sm:p-4"
              >
                <input
                  ref={messageInputRef}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write a message..."
                  maxLength={5000}
                  className="min-w-0 flex-1 rounded-xl border border-border bg-page px-3 py-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10 sm:px-4"
                />

                <button
                  type="submit"
                  disabled={!messageText.trim() || sending}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                  title="Send message"
                >
                  {sending ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-light text-primary dark:bg-primary/15">
                <MessagesSquare size={36} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-text-primary">
                Your Messages
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
                Select a conversation from the sidebar or start a new chat
                with your teacher.
              </p>

              <button
                onClick={() => setShowNewChat(true)}
                className="mt-6 flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                <Plus size={17} />
                Start a Conversation
                <ArrowUpRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* NEW CONVERSATION MODAL */}

      {showNewChat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowNewChat(false);
            }
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-border p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary dark:bg-primary/15">
                  <MessageCircle size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-text-primary">
                    New Conversation
                  </h3>
                  <p className="mt-1 text-xs text-text-secondary">
                    Choose a teacher to start chatting.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowNewChat(false)}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-page"
              >
                <X size={19} />
              </button>
            </div>

            {/* TEACHER SEARCH */}

            <div className="p-4">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search teachers..."
                  autoFocus
                  className="w-full rounded-xl border border-border bg-page py-3 pl-9 pr-3 text-sm text-text-primary outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>
            </div>

            {/* TEACHER LIST */}

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
              {filteredTeachers.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Users size={30} className="text-text-secondary" />
                  <p className="mt-3 text-sm font-semibold text-text-primary">
                    No teachers found
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Try searching with another name.
                  </p>
                </div>
              ) : (
                filteredTeachers.map((teacher) => (
                  <button
                    key={teacher._id}
                    onClick={() => startConversation(teacher._id)}
                    className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-page"
                  >
                    <Avatar person={teacher} size="md" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {teacher.name}
                      </p>
                      <p className="mt-1 truncate text-xs text-text-secondary">
                        {teacher.email}
                      </p>
                    </div>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary dark:bg-primary/15">
                      <MessageCircle size={17} />
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* MODAL FOOTER */}

            <div className="border-t border-border bg-page/60 p-3">
              <p className="text-center text-[11px] text-text-secondary">
                Select a teacher to open a conversation.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Messages;
