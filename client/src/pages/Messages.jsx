
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Send,
  MessageCircle,
  ArrowLeft,
  Circle,
  LoaderCircle,
  Clock3,
  Check,
  CheckCheck,
  AlertCircle,
} from "lucide-react";

import api from "../lib/api";
import socket from "../lib/socket";
import { useAuth } from "../context/AuthContext";

const formatTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatLastSeen = (date) => {
  if (!date) return "Last seen unavailable";

  const lastSeen = new Date(date);

  if (Number.isNaN(lastSeen.getTime())) {
    return "Last seen unavailable";
  }

  return `Last seen ${lastSeen.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

const getId = (value) => {
  if (!value) return "";

  return typeof value === "object"
    ? value._id || value.id || ""
    : value;
};

function Messages() {
  const { user } = useAuth();
  const currentUserId = getId(user?._id || user?.id);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [lastSeenUsers, setLastSeenUsers] = useState({});
  const [typing, setTyping] = useState(false);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(socket.connected);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const selectedUserRef = useRef(null);
  const conversationRequestRef = useRef(0);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Load user directory
  useEffect(() => {
    let active = true;

    const timer = setTimeout(async () => {
      try {
        setLoadingUsers(true);

        const response = await api.get("/users/directory", {
          params: { search },
        });

        if (active) {
          setUsers(response.data.data || []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Could not load users."
          );
        }
      } finally {
        if (active) setLoadingUsers(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  // Load conversation history
  const loadMessages = useCallback(async (otherUserId) => {
    const requestId = ++conversationRequestRef.current;

    try {
      setLoadingMessages(true);
      setError("");

      const response = await api.get(`/messages/${otherUserId}`);

      if (requestId === conversationRequestRef.current) {
        setMessages(response.data.messages || []);

        // Opening a conversation marks incoming messages as read
        if (socket.connected) {
          socket.emit("message:read", {
            senderId: otherUserId,
          });
        }
      }
    } catch (err) {
      if (requestId === conversationRequestRef.current) {
        setMessages([]);
        setError(
          err.response?.data?.message || "Could not load conversation."
        );
      }
    } finally {
      if (requestId === conversationRequestRef.current) {
        setLoadingMessages(false);
      }
    }
  }, []);

  const openConversation = (selected) => {
    if (!selected?._id && !selected?.id) return;

    const normalizedUser = {
      ...selected,
      _id: getId(selected._id || selected.id),
    };

    setSelectedUser(normalizedUser);
    setMessages([]);
    setTyping(false);
    loadMessages(normalizedUser._id);
  };

  // Socket events and real-time presence
  useEffect(() => {
    const handleConnect = () => {
      setSocketConnected(true);
      socket.emit("presence:get");
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
      setOnlineUsers([]);
    };

    const handlePresenceList = ({
      userIds = [],
      lastSeen = {},
    } = {}) => {
      setOnlineUsers(userIds);
      setLastSeenUsers(lastSeen);
    };

    const handleOnline = ({ userId } = {}) => {
      if (!userId) return;

      setOnlineUsers((previous) =>
        previous.includes(userId)
          ? previous
          : [...previous, userId]
      );
    };

    const handleOffline = ({ userId, lastSeenAt } = {}) => {
      if (!userId) return;

      setOnlineUsers((previous) =>
        previous.filter((id) => id !== userId)
      );

      if (lastSeenAt) {
        setLastSeenUsers((previous) => ({
          ...previous,
          [userId]: lastSeenAt,
        }));
      }
    };

    const handleNewMessage = (message, acknowledge) => {
      const senderId = getId(message?.sender);
      const receiverId = getId(message?.receiver);

      // Acknowledge only messages addressed to this user
      if (
        receiverId === currentUserId &&
        typeof acknowledge === "function"
      ) {
        acknowledge({ received: true });
      }

      const activeUser = selectedUserRef.current;
      if (!activeUser || !message?._id) return;

      const otherUserId = getId(activeUser._id);

      const belongsToConversation =
        (senderId === currentUserId && receiverId === otherUserId) ||
        (senderId === otherUserId && receiverId === currentUserId);

      if (!belongsToConversation) return;

      setMessages((previous) => {
        if (previous.some((item) => item._id === message._id)) {
          return previous;
        }

        return [...previous, message];
      });

      // If the incoming message belongs to the open conversation,
      // mark it as read.
      if (
        receiverId === currentUserId &&
        senderId === otherUserId &&
        socket.connected
      ) {
        socket.emit("message:read", {
          senderId,
        });
      }
    };

    const handleDelivered = ({ messageId, deliveredAt } = {}) => {
      if (!messageId) return;

      setMessages((previous) =>
        previous.map((message) =>
          message._id === messageId
            ? { ...message, deliveredAt }
            : message
        )
      );
    };

    const handleSeen = ({ readerId, readAt } = {}) => {
      if (!readerId) return;

      setMessages((previous) =>
        previous.map((message) => {
          const isMyMessage =
            getId(message.sender) === currentUserId;

          const sentToReader =
            getId(message.receiver) === readerId;

          if (isMyMessage && sentToReader) {
            return {
              ...message,
              deliveredAt: message.deliveredAt || readAt,
              readAt,
            };
          }

          return message;
        })
      );
    };

    const handleTypingStart = ({ userId } = {}) => {
      if (userId === getId(selectedUserRef.current?._id)) {
        setTyping(true);
      }
    };

    const handleTypingStop = ({ userId } = {}) => {
      if (userId === getId(selectedUserRef.current?._id)) {
        setTyping(false);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("presence:list", handlePresenceList);
    socket.on("presence:online", handleOnline);
    socket.on("presence:offline", handleOffline);
    socket.on("message:new", handleNewMessage);
    socket.on("message:delivered", handleDelivered);
    socket.on("message:seen", handleSeen);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    if (socket.connected) {
      setSocketConnected(true);
      socket.emit("presence:get");
    } else {
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("presence:list", handlePresenceList);
      socket.off("presence:online", handleOnline);
      socket.off("presence:offline", handleOffline);
      socket.off("message:new", handleNewMessage);
      socket.off("message:delivered", handleDelivered);
      socket.off("message:seen", handleSeen);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [currentUserId]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, typing]);

  // Cleanup typing
  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current);

      if (selectedUserRef.current?._id) {
        socket.emit("typing:stop", {
          receiverId: selectedUserRef.current._id,
        });
      }
    };
  }, []);

  const handleInputChange = (value) => {
    setMessageInput(value);

    if (!selectedUser) return;

    if (value.trim()) {
      socket.emit("typing:start", {
        receiverId: selectedUser._id,
      });
    } else {
      socket.emit("typing:stop", {
        receiverId: selectedUser._id,
      });
    }

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", {
        receiverId: selectedUser._id,
      });
    }, 1200);
  };

  const handleSendMessage = (event) => {
    event.preventDefault();

    const content = messageInput.trim();

    if (!content || !selectedUser || sending || !socket.connected) {
      return;
    }

    setSending(true);
    setError("");

    clearTimeout(typingTimeoutRef.current);

    socket.emit("typing:stop", {
      receiverId: selectedUser._id,
    });

    socket.emit(
      "message:send",
      {
        receiverId: selectedUser._id,
        content,
      },
      (response) => {
        setSending(false);

        if (!response?.success) {
          setError(
            response?.message || "Message could not be sent."
          );
          return;
        }

        const newMessage = response.message;

        setMessages((previous) => {
          if (previous.some((item) => item._id === newMessage._id)) {
            return previous;
          }

          return [...previous, newMessage];
        });

        setMessageInput("");
      }
    );
  };

  const isOnline = (userId) =>
    onlineUsers.includes(getId(userId));

  const getPresenceText = (userId) => {
    const id = getId(userId);

    if (isOnline(id)) return "Online";

    return formatLastSeen(lastSeenUsers[id]);
  };

  return (
    <div className="flex h-[calc(100dvh-8rem)] min-h-[480px] overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      {/* User sidebar */}
      <aside
        className={`w-full shrink-0 flex-col border-r border-border md:flex md:w-80 lg:w-96 ${
          selectedUser ? "hidden" : "flex"
        }`}
      >
        <div className="border-b border-border p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-text-primary">
                Messages
              </h1>
              <p className="mt-1 text-xs text-text-secondary">
                Private conversations
              </p>
            </div>

            <span
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                socketConnected
                  ? "bg-green-50 text-green-600"
                  : "bg-red-50 text-red-500"
              }`}
            >
              <Circle size={8} fill="currentColor" />
              {socketConnected ? "Connected" : "Offline"}
            </span>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people..."
              className="w-full rounded-xl border border-border bg-page py-3 pl-10 pr-4 text-sm text-text-primary outline-none transition focus:border-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingUsers ? (
            <div className="flex justify-center py-12">
              <LoaderCircle
                className="animate-spin text-primary"
                size={26}
              />
            </div>
          ) : users.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <UsersIcon />
              <p className="mt-3 text-sm font-semibold text-text-primary">
                No users found
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Try another search.
              </p>
            </div>
          ) : (
            users.map((person) => {
              const personId = getId(person._id || person.id);
              const active = selectedUser?._id === personId;
              const online = isOnline(personId);

              return (
                <button
                  key={personId}
                  type="button"
                  onClick={() => openConversation(person)}
                  className={`flex w-full items-center gap-3 border-b border-border/50 px-4 py-4 text-left transition hover:bg-page ${
                    active ? "bg-primary-light" : ""
                  }`}
                >
                  <div className="relative shrink-0">
                    {person.avatar ? (
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className="h-11 w-11 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary">
                        {person.name?.charAt(0)?.toUpperCase() || "U"}
                      </div>
                    )}

                    <span
                      className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface ${
                        online ? "bg-green-500" : "bg-gray-400"
                      }`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {person.name}
                    </p>
                    <p className="mt-1 truncate text-xs capitalize text-text-secondary">
                      {person.role}
                      {online
                        ? " · Online"
                        : ` · ${getPresenceText(personId)}`}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Conversation */}
      <section
        className={`min-w-0 flex-1 flex-col ${
          selectedUser ? "flex" : "hidden md:flex"
        }`}
      >
        {!selectedUser ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-light text-primary">
              <MessageCircle size={36} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-text-primary">
              Your messages
            </h2>

            <p className="mt-2 max-w-xs text-sm leading-6 text-text-secondary">
              Select a person from the list to start a private conversation.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border px-4 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  conversationRequestRef.current++;
                  setSelectedUser(null);
                  setMessages([]);
                  setTyping(false);
                }}
                className="rounded-lg p-2 text-text-secondary hover:bg-page md:hidden"
                aria-label="Back to users"
              >
                <ArrowLeft size={20} />
              </button>

              {selectedUser.avatar ? (
                <img
                  src={selectedUser.avatar}
                  alt={selectedUser.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light font-bold text-primary">
                  {selectedUser.name?.charAt(0)?.toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-text-primary">
                  {selectedUser.name}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {typing
                    ? "Typing..."
                    : getPresenceText(selectedUser._id)}
                </p>
              </div>

              <div className="hidden items-center gap-1.5 rounded-full bg-orange-50 px-3 py-2 text-xs font-medium text-orange-600 sm:flex">
                <Clock3 size={14} />
                24-hour expiry
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-page/50 px-4 py-5 sm:px-6">
              {loadingMessages ? (
                <div className="flex h-full items-center justify-center">
                  <LoaderCircle
                    size={28}
                    className="animate-spin text-primary"
                  />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <MessageCircle
                    size={34}
                    className="text-text-secondary"
                  />
                  <p className="mt-3 text-sm font-semibold text-text-primary">
                    No messages yet
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Send a message to start chatting.
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine =
                    getId(message.sender) === currentUserId;

                  return (
                    <div
                      key={message._id}
                      className={`flex ${
                        isMine ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                          isMine
                            ? "rounded-br-md bg-primary text-white"
                            : "rounded-bl-md border border-border bg-surface text-text-primary"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                          {message.content}
                        </p>

                        <div
                          className={`mt-2 flex items-center justify-end gap-1.5 text-[10px] ${
                            isMine
                              ? "text-white/75"
                              : "text-text-secondary"
                          }`}
                        >
                          <span>{formatTime(message.createdAt)}</span>

                          {isMine && (
                            <>
                              {message.readAt ? (
                                <CheckCheck
                                  size={15}
                                  className="text-sky-300"
                                  aria-label="Seen"
                                  title="Seen"
                                />
                              ) : message.deliveredAt ? (
                                <CheckCheck
                                  size={15}
                                  aria-label="Delivered"
                                  title="Delivered"
                                />
                              ) : (
                                <Check
                                  size={13}
                                  aria-label="Sent"
                                  title="Sent"
                                />
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {typing && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
                    Typing...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {error && (
              <div className="flex items-center gap-2 border-t border-border bg-red-50 px-4 py-2 text-xs text-red-600">
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            <form
              onSubmit={handleSendMessage}
              className="border-t border-border bg-surface p-3 sm:p-4"
            >
              {!socketConnected && (
                <p className="mb-2 text-xs text-red-500">
                  Reconnecting to messaging server...
                </p>
              )}

              <div className="flex items-end gap-2">
                <textarea
                  value={messageInput}
                  onChange={(event) =>
                    handleInputChange(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSendMessage(event);
                    }
                  }}
                  placeholder="Write a message..."
                  rows={1}
                  maxLength={5000}
                  className="max-h-32 min-h-12 flex-1 resize-y rounded-xl border border-border bg-page px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary"
                />

                <button
                  type="submit"
                  disabled={
                    !messageInput.trim() ||
                    sending ||
                    !socketConnected
                  }
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Send message"
                >
                  {sending ? (
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                  ) : (
                    <Send size={19} />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between px-1">
                <p className="text-[10px] text-text-secondary">
                  Messages automatically expire after 24 hours.
                </p>
                <span className="text-[10px] text-text-secondary">
                  {messageInput.length}/5000
                </span>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

function UsersIcon() {
  return (
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-page text-text-secondary">
      <MessageCircle size={23} />
    </div>
  );
}

export default Messages;
