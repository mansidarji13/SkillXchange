
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Send,
  MessageCircle,
  Search,
  MoreVertical,
  CheckCheck,
  LoaderCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/messages";

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}
function getProfileImageUrl(image) {
  if (!image) return "";

  return image.startsWith("http")
    ? image
    : `http://127.0.0.1:5000${image}`;
}

function formatTime(dateString) {
  if (!dateString) return "";

  return new Date(dateString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Messages() {
  const { exchangeId } = useParams();
  const navigate = useNavigate();

  const token = localStorage.getItem("access_token");

  let currentUser = {};
  try {
    currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    currentUser = {};
  }

  const currentUserId = Number(currentUser.id);

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [searchText, setSearchText] = useState("");
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const chatContainerRef = useRef(null);

  const selectedConversation = conversations.find(
    (conversation) =>
      String(conversation.exchange_id) === String(exchangeId)
  );

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  // Load accepted exchange conversations
  const fetchInbox = useCallback(async () => {
    if (!token) {
      setError("Please log in to access your messages.");
      setLoadingInbox(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/inbox`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load conversations.");
      }

      setConversations(data.conversations || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingInbox(false);
    }
  }, [token]);

  // Load messages for selected exchange
  const fetchMessages = useCallback(async () => {
    if (!exchangeId || !token) return;

    try {
      const response = await fetch(
        `${API_URL}/${exchangeId}`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load messages.");
      }

      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMessages(false);
    }
  }, [exchangeId, token]);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  useEffect(() => {
    if (!exchangeId) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    fetchMessages();
  }, [exchangeId, fetchMessages]);

  // Refresh chat periodically for new messages
  useEffect(() => {
    if (!exchangeId) return;

    const interval = setInterval(() => {
      fetchMessages();
      fetchInbox();
    }, 5000);

    return () => clearInterval(interval);
  }, [exchangeId, fetchMessages, fetchInbox]);

  // Automatically scroll inside the chat when messages load
  useEffect(() => {
    const container = chatContainerRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, exchangeId]);

  const handleSend = async (event) => {
    event.preventDefault();

    const text = messageText.trim();

    if (!text || !exchangeId || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/send`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          exchange_id: Number(exchangeId),
          message: text,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Message could not be sent.");
      }

      setMessageText("");
      await fetchMessages();
      await fetchInbox();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations.filter((conversation) =>
    conversation.other_user.full_name
      .toLowerCase()
      .includes(searchText.toLowerCase())
  );

  const openConversation = (id) => {
    navigate(`/messages/${id}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Messages
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Connect and learn together.
            </p>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10"
          >
            Dashboard
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="grid h-[calc(100vh-160px)] min-h-[550px] overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl md:grid-cols-[340px_minmax(0,1fr)]">

          {/* Conversation sidebar */}
          <aside
            className={`min-h-0 flex-col border-r border-white/10 ${
              exchangeId ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="border-b border-white/10 p-5">
              <h2 className="mb-4 text-lg font-semibold">
                Conversations
              </h2>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3">
                <Search size={17} className="text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loadingInbox ? (
                <div className="flex justify-center py-12 text-slate-400">
                  <LoaderCircle className="animate-spin" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <MessageCircle
                    size={35}
                    className="mx-auto mb-3 text-slate-600"
                  />
                  <p className="font-medium text-slate-300">
                    No conversations yet
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Once a skill exchange is accepted, you can start chatting here.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const person = conversation.other_user;
                  const active =
                    String(conversation.exchange_id) === String(exchangeId);

                  return (
                    <button
                      key={conversation.exchange_id}
                      onClick={() =>
                        openConversation(conversation.exchange_id)
                      }
                      className={`flex w-full items-center gap-3 border-b border-white/5 p-4 text-left transition ${
                        active
                          ? "bg-violet-600/15"
                          : "hover:bg-white/5"
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 font-semibold">
                        {person.profile_image ? (
                          <img
                            src={getProfileImageUrl(person.profile_image)}
                            alt={person.full_name}
                            className="h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          getInitials(person.full_name)
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold">
                            {person.full_name}
                          </p>

                          {conversation.unread_count > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1.5 text-xs font-semibold">
                              {conversation.unread_count}
                            </span>
                          )}
                        </div>

                        <p className="mt-1 truncate text-xs text-slate-400">
                          {conversation.last_message?.message ||
                            `${conversation.skill_offered} ↔ ${conversation.skill_requested}`}
                        </p>

                        {conversation.last_message && (
                          <p className="mt-1 text-[10px] text-slate-500">
                            {formatTime(
                              conversation.last_message.created_at
                            )}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Chat panel */}
          <section
            className={`${
              exchangeId ? "flex" : "hidden md:flex"
            } min-h-0 min-w-0 flex-col`}
          >
            {!exchangeId ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-violet-600/15 text-violet-400">
                  <MessageCircle size={38} />
                </div>

                <h2 className="text-xl font-semibold">
                  Your messages
                </h2>

                <p className="mt-2 max-w-sm text-sm text-slate-400">
                  Select a conversation to continue learning and sharing skills.
                </p>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
                  <button
                    onClick={() => navigate("/messages")}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={20} />
                  </button>

                  {selectedConversation ? (
                    <>
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-semibold">
                        {selectedConversation.other_user.profile_image ? (
                          <img
                            src={getProfileImageUrl(
                              selectedConversation.other_user.profile_image
                            )}
                            alt={selectedConversation.other_user.full_name}
                            className="h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          getInitials(
                            selectedConversation.other_user.full_name
                          )
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold">
                          {selectedConversation.other_user.full_name}
                        </h3>
                        <p className="text-xs text-emerald-400">
                          Accepted skill exchange
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 text-sm text-slate-400">
                      Loading conversation...
                    </div>
                  )}

                  <button
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10"
                    aria-label="More options"
                    title="More options"
                  >
                    <MoreVertical size={20} />
                  </button>
                </div>

                {/* Skill exchange information */}
                {selectedConversation && (
                  <div className="border-b border-white/5 bg-white/[0.02] px-5 py-2 text-center text-xs text-slate-400">
                    Skill exchange:{" "}
                    <span className="text-violet-300">
                      {selectedConversation.skill_offered}
                    </span>
                    {" ↔ "}
                    <span className="text-fuchsia-300">
                      {selectedConversation.skill_requested}
                    </span>
                  </div>
                )}

                {/* Messages */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" ref={chatContainerRef} >
                  {loadingMessages ? (
                    <div className="flex justify-center py-10 text-slate-400">
                      <LoaderCircle className="animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <MessageCircle
                        size={35}
                        className="mb-3 text-slate-600"
                      />
                      <p className="font-medium text-slate-300">
                        Start your conversation!
                      </p>
                      <p className="mt-2 text-sm text-slate-500">
                        Send the first message and begin your skill exchange.
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isMine =
                        Number(message.sender_id) === currentUserId;

                      return (
                        <div
                          key={message.id}
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                              isMine
                                ? "rounded-br-md bg-gradient-to-br from-violet-600 to-fuchsia-600"
                                : "rounded-bl-md border border-white/10 bg-slate-800"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                              {message.message}
                            </p>

                            <div
                              className={`mt-2 flex items-center justify-end gap-1 text-[10px] ${
                                isMine
                                  ? "text-violet-100/70"
                                  : "text-slate-500"
                              }`}
                            >
                              {formatTime(message.created_at)}
                              {isMine && <CheckCheck size={13} />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  
                </div>

                {/* Message input */}
                <form
                  onSubmit={handleSend}
                  className="border-t border-white/10 p-3 sm:p-5"
                >
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 focus-within:border-violet-500/50">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Write a message..."
                      maxLength={60000}
                      className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
                    />

                    <button
                      type="submit"
                      disabled={!messageText.trim() || sending}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Send message"
                    >
                      {sending ? (
                        <LoaderCircle size={18} className="animate-spin" />
                      ) : (
                        <Send size={18} />
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default Messages;
