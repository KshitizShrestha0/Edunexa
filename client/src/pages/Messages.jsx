
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageCircle,
  Search,
  Plus,
  Send,
  ArrowLeft,
  MoreVertical,
  User,
  RefreshCw,
  Check,
  CheckCheck,
  Users,
  X,
} from "lucide-react";

import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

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

      return (
        person?.name?.toLowerCase().includes(search.toLowerCase()) ||
        conversation.lastMessage?.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [conversations, search, currentUserId]);

  const filteredTeachers = teachers.filter((teacher) =>
    teacher.name?.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const selectedPerson = selectedConversation
    ? getOtherParticipant(selectedConversation) ||
      teachers.find(
        (teacher) =>
          selectedConversation.participants?.some(
            (participant) =>
              String(participant._id || participant.id) ===
              String(teacher._id)
          )
      )
    : null;

  return (
    <div className="min-h-[calc(100vh-100px)]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Messages
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Communicate with your classmates and teachers.
          </p>
        </div>

        <button
          onClick={() => setShowNewChat(true)}
          className="flex items-center gap-2 rounded-xl bg-[#087E78] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#06635f]"
        >
          <Plus size={18} />
          New Message
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid h-[calc(100vh-220px)] min-h-[520px] grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:grid-cols-[340px_1fr]">
        {/* Conversation Sidebar */}
        <div
          className={`flex min-h-0 flex-col border-r border-gray-100 ${
            selectedConversation ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-gray-100 p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">
                All Conversations
              </h2>
              <button
                onClick={loadConversations}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-[#087E78]"
                title="Refresh"
              >
                <RefreshCw size={17} />
              </button>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#087E78] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <RefreshCw className="animate-spin text-[#087E78]" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <MessageCircle
                  size={35}
                  className="mx-auto mb-3 text-gray-300"
                />
                <p className="font-semibold text-gray-700">
                  No conversations yet
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Start a new conversation.
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const person = getOtherParticipant(conversation);
                const unread = getUnreadCount(conversation);

                return (
                  <button
                    key={conversation._id}
                    onClick={() => openConversation(conversation)}
                    className={`flex w-full items-center gap-3 border-b border-gray-50 p-4 text-left transition hover:bg-gray-50 ${
                      selectedConversation?._id === conversation._id
                        ? "bg-[#eaf5f3]"
                        : ""
                    }`}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e6f4f2] font-bold text-[#087E78]">
                      {person?.avatar ? (
                        <img
                          src={person.avatar}
                          alt={person.name}
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        person?.name?.charAt(0)?.toUpperCase() || <User />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {person?.name || "Unknown User"}
                        </p>

                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#087E78] px-1.5 text-xs font-bold text-white">
                            {unread}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 truncate text-xs text-gray-500">
                        {conversation.lastMessage || "Start chatting"}
                      </p>

                      <p className="mt-1 text-[11px] capitalize text-[#087E78]">
                        {person?.role || "User"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div
          className={`min-h-0 flex-col ${
            selectedConversation ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 sm:px-6">
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e6f4f2] font-bold text-[#087E78]">
                  {selectedPerson?.avatar ? (
                    <img
                      src={selectedPerson.avatar}
                      alt={selectedPerson.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    selectedPerson?.name?.charAt(0)?.toUpperCase() || <User />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-gray-900">
                    {selectedPerson?.name || "Conversation"}
                  </p>
                  <p className="text-xs capitalize text-gray-500">
                    {selectedPerson?.role || "User"}
                  </p>
                </div>

                <MoreVertical className="text-gray-400" size={20} />
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto bg-[#f8faf9] p-4 sm:p-6">
                {messageLoading ? (
                  <div className="flex justify-center py-10">
                    <RefreshCw className="animate-spin text-[#087E78]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center">
                    <MessageCircle
                      size={38}
                      className="mx-auto mb-3 text-gray-300"
                    />
                    <p className="font-semibold text-gray-600">
                      No messages yet
                    </p>
                    <p className="mt-1 text-sm text-gray-400">
                      Send the first message.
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
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                            isMine
                              ? "rounded-br-sm bg-[#087E78] text-white"
                              : "rounded-bl-sm border border-gray-100 bg-white text-gray-800"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.content}
                          </p>

                          <div
                            className={`mt-2 flex items-center justify-end gap-1 text-[10px] ${
                              isMine ? "text-white/70" : "text-gray-400"
                            }`}
                          >
                            {new Date(message.createdAt).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}

                            {isMine &&
                              (message.isRead ? (
                                <CheckCheck size={14} />
                              ) : (
                                <Check size={14} />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={sendMessage}
                className="flex items-center gap-3 border-t border-gray-100 bg-white p-3 sm:p-4"
              >
                <input
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write a message..."
                  maxLength={5000}
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#087E78] focus:bg-white"
                />

                <button
                  type="submit"
                  disabled={!messageText.trim() || sending}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#087E78] text-white transition hover:bg-[#06635f] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <div className="hidden flex-1 flex-col items-center justify-center p-8 text-center lg:flex">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#e6f4f2] text-[#087E78]">
                <MessageCircle size={38} />
              </div>
              <h3 className="text-xl font-bold text-gray-800">
                Your Messages
              </h3>
              <p className="mt-2 max-w-sm text-sm text-gray-500">
                Select a conversation or start a new chat to communicate.
              </p>
              <button
                onClick={() => setShowNewChat(true)}
                className="mt-6 flex items-center gap-2 rounded-xl bg-[#087E78] px-5 py-3 text-sm font-semibold text-white hover:bg-[#06635f]"
              >
                <Plus size={17} />
                Start a Conversation
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Conversation Modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h3 className="font-bold text-gray-900">
                  New Conversation
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Choose a teacher to start chatting.
                </p>
              </div>

              <button
                onClick={() => setShowNewChat(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <div className="relative mb-4">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search teachers..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#087E78]"
                />
              </div>

              <div className="max-h-72 space-y-1 overflow-y-auto">
                {filteredTeachers.length === 0 ? (
                  <div className="py-10 text-center text-sm text-gray-400">
                    No teachers found.
                  </div>
                ) : (
                  filteredTeachers.map((teacher) => (
                    <button
                      key={teacher._id}
                      onClick={() => startConversation(teacher._id)}
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#eaf5f3]"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e6f4f2] font-bold text-[#087E78]">
                        {teacher.name?.charAt(0)?.toUpperCase() || <User />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {teacher.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {teacher.email}
                        </p>
                      </div>

                      <MessageCircle
                        size={18}
                        className="text-[#087E78]"
                      />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Messages;
