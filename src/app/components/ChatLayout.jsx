"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import api from "../lib/api";
import { connectSocket, getSocket, disconnectSocket } from "../lib/socket";
import { Logout } from "../redux/slice";
import "./chat.css";

const USERNAME_REGEX = /^[a-zA-Z0-9]{3,8}$/;
const GROUP_NAME_REGEX = /^[a-zA-Z0-9]{3,15}$/;

const dummyContact = {
  emails: ["support@chatapp.com", "help@chatapp.com"],
  phone: "+92 300 1234567",
};

const initials = (name = "") => {
  const parts = name.trim().split(/\s+/);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return letters.toUpperCase();
};

const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

const formatListTime = (iso) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? formatTime(iso)
    : d.toLocaleDateString([], { day: "numeric", month: "short" });
};

const previewText = (chat, meId) => {
  const last = chat.lastMessage;
  if (!last) return chat.isGroup ? "Group created" : "";
  if (last.sender === meId) return `You: ${last.text}`;
  if (chat.isGroup) {
    const sender = chat.participants.find((p) => p._id === last.sender);
    return `${sender ? sender.userName : "Someone"}: ${last.text}`;
  }
  return last.text;
};

const searchMessage = (status, results) => {
  if (status === "invalid")
    return "Type a full username (3 to 8 letters or digits)";
  if (status === "loading") return "Searching...";
  if (status === "done" && results.length === 0) return "No user found";
  return null;
};

function useOutsideClick(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
}

function useUserSearch(query) {
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setStatus("idle");
      return;
    }
    if (!USERNAME_REGEX.test(q)) {
      setResults([]);
      setStatus("invalid");
      return;
    }

    setStatus("loading");
    let cancelled = false;
    const timer = setTimeout(() => {
      api
        .get("/chat/users", { params: { username: q } })
        .then((res) => {
          if (!cancelled) {
            setResults(res.data);
            setStatus("done");
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
            setStatus("done");
          }
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return { results, status };
}

export default function ChatLayout() {
  const router = useRouter();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.AuthManager.currentUser);
  const meId = currentUser?._id;

  // ----- chat data -----
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState({});
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // ----- new group screen -----
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [creating, setCreating] = useState(false);

  // ----- UI state -----
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const listMenuRef = useRef(null);
  const chatMenuRef = useRef(null);
  const bottomRef = useRef(null);
  const activeChatRef = useRef(null);
  const meRef = useRef(null);

  useOutsideClick(listMenuRef, () => setListMenuOpen(false));
  useOutsideClick(chatMenuRef, () => setChatMenuOpen(false));

  const listSearch = useUserSearch(search);
  const pickSearch = useUserSearch(groupSearch);

  useEffect(() => {
    meRef.current = meId;
  }, [meId]);

  const handleLogout = useCallback(() => {
    disconnectSocket();
    dispatch(Logout());
    router.replace("/loginPage");
  }, [dispatch, router]);

  const loadChats = useCallback(async () => {
    try {
      const res = await api.get("/chat/conversations");
      setChats(res.data);

      const current = activeChatRef.current;
      if (current?.isGroup) {
        const fresh = res.data.find((c) => c._id === current._id);
        if (fresh) {
          activeChatRef.current = fresh;
          setActiveChat(fresh);
        }
      }
      return res.data;
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      else setError("Could not load chats");
      return [];
    }
  }, [handleLogout]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // connect the socket
  useEffect(() => {
    const socket = connectSocket();

    const onReceive = (msg) => {
      if (msg.conversationId === activeChatRef.current?._id) {
        setMessages((prev) =>
          prev.some((m) => m._id === msg._id) ? prev : [...prev, msg],
        );
      } else if (msg.sender !== meRef.current) {
        setUnread((u) => ({
          ...u,
          [msg.conversationId]: (u[msg.conversationId] || 0) + 1,
        }));
      }
      loadChats();
    };

    const onChatsChanged = () => loadChats(); // group created / someone left

    const onConnectError = (err) => {
      if (err.message.toLowerCase().includes("token")) handleLogout();
    };

    socket.on("receive_message", onReceive);
    socket.on("chats_changed", onChatsChanged);
    socket.on("connect_error", onConnectError);
    return () => {
      socket.off("receive_message", onReceive);
      socket.off("chats_changed", onChatsChanged);
      socket.off("connect_error", onConnectError);
    };
  }, [handleLogout, loadChats]);

  // keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ---------- opening and closing chats ----------
  const openChat = async (chat) => {
    activeChatRef.current = chat;
    setActiveChat(chat);
    setMessages([]);
    setInfoOpen(false);
    setError("");
    setUnread((u) => ({ ...u, [chat._id]: 0 }));

    try {
      const res = await api.get(`/chat/messages/${chat._id}`);
      if (activeChatRef.current?._id !== chat._id) return; // user switched chats meanwhile
      setMessages(res.data);
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not load messages");
    }
  };

  const closeChat = () => {
    activeChatRef.current = null;
    setActiveChat(null);
    setMessages([]);
    setInfoOpen(false);
  };

  const selectChat = (chat) => {
    setNewGroupOpen(false);
    openChat(chat);
  };

  const startChatWithUser = async (user) => {
    try {
      const res = await api.post("/chat/conversations", { userId: user._id });
      setSearch("");
      setNewGroupOpen(false);
      openChat({
        _id: res.data._id,
        isGroup: false,
        name: user.userName,
        user,
      });
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not start chat");
    }
  };

  // ---------- sending ----------
  const handleSend = () => {
    const trimmed = text.trim();
    const socket = getSocket();
    if (!trimmed || !activeChat || !socket) return;

    setError("");
    socket.emit(
      "send_message",
      { conversationId: activeChat._id, text: trimmed },
      (ack) => {
        if (!ack?.ok) setError(ack?.error || "Message failed to send");
      },
    );
    setText("");
  };

  // ---------- new group ----------
  const openNewGroup = () => {
    closeChat();
    setGroupName("");
    setGroupSearch("");
    setSelected([]);
    setError("");
    setNewGroupOpen(true);
  };

  const closeNewGroup = () => {
    setNewGroupOpen(false);
    setError("");
  };

  const isSelected = (id) => selected.some((u) => u._id === id);

  const toggleSelect = (user) => {
    setSelected((prev) =>
      prev.some((u) => u._id === user._id)
        ? prev.filter((u) => u._id !== user._id)
        : [...prev, user],
    );
  };

  const groupNameValid = GROUP_NAME_REGEX.test(groupName);
  const canCreate = groupNameValid && selected.length >= 2 && !creating;

  const handleCreateGroup = async () => {
    if (!canCreate) return;
    setCreating(true);
    setError("");
    try {
      const res = await api.post("/chat/groups", {
        groupName: groupName.trim(),
        memberIds: selected.map((u) => u._id),
      });
      const list = await loadChats();
      const created = list.find((c) => c._id === res.data._id);
      setNewGroupOpen(false);
      if (created) openChat(created);
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not create group");
    } finally {
      setCreating(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm("Leave this group?")) return;
    try {
      await api.post(`/chat/groups/${activeChat._id}/leave`);
      closeChat();
      loadChats();
    } catch (err) {
      setError(err.response?.data?.message || "Could not leave group");
    }
  };

  const senderName = (id) =>
    activeChat?.participants?.find((p) => p._id === id)?.userName ||
    "Former member";

  const chattedUsers = chats.filter((c) => !c.isGroup).map((c) => c.user);

  const renderPickRow = (u) => (
    <li key={u._id} className="chat-item pick-item">
      <div className="avatar">{initials(u.userName)}</div>
      <div className="chat-item-body">
        <span className="chat-item-name">{u.userName}</span>
      </div>
      <input
        type="checkbox"
        className="pick-check"
        aria-label={`Select ${u.userName}`}
        checked={isSelected(u._id)}
        onChange={() => toggleSelect(u)}
      />
    </li>
  );

  return (
    <div
      className={`chat-app ${activeChat || newGroupOpen ? "chat-app-chat-open" : ""}`}
    >
      <aside className="sidebar">
        <button
          className={`sidebar-btn ${!accountMenuOpen ? "sidebar-btn-active" : ""}`}
          aria-label="Chats"
          onClick={() => {
            setDetail(null);
            setAccountMenuOpen(false);
          }}
        >
          <img src="/icons/chat.svg" alt="" className="icon" />
        </button>
        <button
          className={`sidebar-btn sidebar-btn-bottom ${accountMenuOpen ? "sidebar-btn-active" : ""}`}
          aria-label="Account"
          onClick={() => setAccountMenuOpen(true)}
        >
          <img src="/icons/account.svg" alt="" className="icon" />
        </button>
      </aside>

      <section className="chat-list">
        <header className="chat-list-header">
          <h1 className="chat-list-title">Chats</h1>

          <div className="menu-wrap" ref={listMenuRef}>
            <button
              className="icon-btn"
              aria-label="Menu"
              onClick={() => setListMenuOpen((o) => !o)}
            >
              <img src="/icons/more-vertical.svg" alt="" className="icon" />
            </button>
            {listMenuOpen && (
              <div className="popup-menu">
                <button
                  className="popup-item"
                  onClick={() => {
                    setListMenuOpen(false);
                    openNewGroup();
                  }}
                >
                  <img src="/icons/new-group.svg" alt="" className="icon" /> New
                  group
                </button>
                <button
                  className="popup-item"
                  onClick={() => {
                    setListMenuOpen(false);
                    handleLogout();
                  }}
                >
                  <img src="/icons/log-out.svg" alt="" className="icon" /> Log
                  out
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="chat-search">
          <img src="/icons/search.svg" alt="" className="icon" />
          <input
            type="text"
            className="chat-search-input"
            placeholder="Search a full username"
            maxLength={8}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && !activeChat && !newGroupOpen && (
          <p className="chat-error">{error}</p>
        )}

        <ul className="chat-items">
          {search.trim() ? (
            <>
              {searchMessage(listSearch.status, listSearch.results) && (
                <li className="chat-list-empty">
                  {searchMessage(listSearch.status, listSearch.results)}
                </li>
              )}
              {listSearch.status === "done" &&
                listSearch.results.map((u) => (
                  <li key={u._id} className="chat-item pick-item">
                    <div className="avatar">{initials(u.userName)}</div>
                    <div className="chat-item-body">
                      <span className="chat-item-name">{u.userName}</span>
                    </div>
                    <button
                      className="mini-btn"
                      onClick={() => startChatWithUser(u)}
                    >
                      Chat
                    </button>
                  </li>
                ))}
            </>
          ) : chats.length === 0 ? (
            <li className="chat-list-empty">
              No chats yet. Search a username to start one.
            </li>
          ) : (
            chats.map((chat) => (
              <li
                key={chat._id}
                className={`chat-item ${activeChat?._id === chat._id ? "chat-item-active" : ""}`}
                onClick={() => selectChat(chat)}
              >
                <div className="avatar">{initials(chat.name)}</div>
                <div className="chat-item-body">
                  <div className="chat-item-top">
                    <span className="chat-item-name">{chat.name}</span>
                    {chat.lastMessage && (
                      <span
                        className={`chat-item-time ${unread[chat._id] > 0 ? "chat-item-time-unread" : ""}`}
                      >
                        {formatListTime(chat.lastMessage.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="chat-item-bottom">
                    <span className="chat-item-preview">
                      {previewText(chat, meId)}
                    </span>
                    {unread[chat._id] > 0 && (
                      <span className="unread-badge">{unread[chat._id]}</span>
                    )}
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>

        <div className={`panel ${accountMenuOpen ? "panel-open" : ""}`}>
          <header className="panel-header">
            <button
              className="icon-btn"
              aria-label="Back"
              onClick={() => setAccountMenuOpen(false)}
            >
              <img src="/icons/arrow-left.svg" alt="" className="icon" />
            </button>
            <h2 className="panel-title">Account</h2>
          </header>
          <ul className="panel-options">
            <li>
              <button
                className="panel-option"
                onClick={() => setDetail("account")}
              >
                <img src="/icons/account.svg" alt="" className="icon" /> Account
                info
              </button>
            </li>
            <li>
              <button
                className="panel-option"
                onClick={() => setDetail("contact")}
              >
                <img src="/icons/mail.svg" alt="" className="icon" /> Contact us
              </button>
            </li>
            <li>
              <button
                className="panel-option panel-option-danger"
                onClick={handleLogout}
              >
                <img src="/icons/log-out.svg" alt="" className="icon" /> Log out
              </button>
            </li>
          </ul>
        </div>

        <div
          className={`panel panel-detail ${detail === "account" ? "panel-open" : ""}`}
        >
          <header className="panel-header">
            <button
              className="icon-btn"
              aria-label="Back"
              onClick={() => setDetail(null)}
            >
              <img src="/icons/arrow-left.svg" alt="" className="icon" />
            </button>
            <h2 className="panel-title">Account info</h2>
          </header>
          <div className="panel-body">
            <div className="avatar info-avatar">
              {initials(currentUser?.userName)}
            </div>
            <ul className="info-list">
              <li className="info-row">
                <span className="info-label">Username</span>
                <span className="info-value">{currentUser?.userName}</span>
              </li>
              <li className="info-row">
                <span className="info-label">Email</span>
                <span className="info-value">{currentUser?.userEmail}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ---------- contact us panel ---------- */}
        <div
          className={`panel panel-detail ${detail === "contact" ? "panel-open" : ""}`}
        >
          <header className="panel-header">
            <button
              className="icon-btn"
              aria-label="Back"
              onClick={() => setDetail(null)}
            >
              <img src="/icons/arrow-left.svg" alt="" className="icon" />
            </button>
            <h2 className="panel-title">Contact us</h2>
          </header>
          <div className="panel-body">
            <ul className="info-list">
              {dummyContact.emails.map((email) => (
                <li key={email} className="info-row info-row-icon">
                  <img src="/icons/mail.svg" alt="" className="icon" />
                  <div>
                    <span className="info-label">Support email</span>
                    <span className="info-value">{email}</span>
                  </div>
                </li>
              ))}
              <li className="info-row info-row-icon">
                <img src="/icons/phone.svg" alt="" className="icon" />
                <div>
                  <span className="info-label">Phone</span>
                  <span className="info-value">{dummyContact.phone}</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="conversation">
        {newGroupOpen ? (
          <>
            <header className="conversation-header">
              <button
                className="icon-btn"
                aria-label="Back"
                onClick={closeNewGroup}
              >
                <img src="/icons/arrow-left.svg" alt="" className="icon" />
              </button>
              <span className="conversation-name">Add new participants</span>
            </header>

            <div className="newgroup-body">
              <div className="newgroup-field">
                <label className="newgroup-label">Group name</label>
                <input
                  type="text"
                  className="newgroup-input"
                  placeholder="e.g. Team1"
                  maxLength={15}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
                <p
                  className={`newgroup-hint ${groupName && !groupNameValid ? "newgroup-hint-error" : ""}`}
                >
                  3 to 15 letters or digits
                </p>
              </div>

              <div className="chat-search">
                <img src="/icons/search.svg" alt="" className="icon" />
                <input
                  type="text"
                  className="chat-search-input"
                  placeholder="Search a full username"
                  maxLength={8}
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                />
              </div>

              {selected.length > 0 && (
                <div className="chip-row">
                  {selected.map((u) => (
                    <span key={u._id} className="chip">
                      {u.userName}
                    </span>
                  ))}
                </div>
              )}

              <ul className="chat-items">
                {groupSearch.trim() ? (
                  <>
                    {searchMessage(pickSearch.status, pickSearch.results) && (
                      <li className="chat-list-empty">
                        {searchMessage(pickSearch.status, pickSearch.results)}
                      </li>
                    )}
                    {pickSearch.status === "done" &&
                      pickSearch.results.map(renderPickRow)}
                  </>
                ) : chattedUsers.length === 0 ? (
                  <li className="chat-list-empty">
                    You have no chats yet. Search a username to add people.
                  </li>
                ) : (
                  chattedUsers.map(renderPickRow)
                )}
              </ul>
            </div>

            {error && <p className="chat-error">{error}</p>}

            <footer className="composer">
              <button
                className="create-group-btn"
                disabled={!canCreate}
                onClick={handleCreateGroup}
              >
                {creating
                  ? "Creating..."
                  : `Create group (${selected.length} selected, min 2)`}
              </button>
            </footer>
          </>
        ) : activeChat ? (
          <>
            <header className="conversation-header">
              <button
                className="icon-btn conversation-back"
                aria-label="Back to chats"
                onClick={closeChat}
              >
                <img src="/icons/arrow-left.svg" alt="" className="icon" />
              </button>
              <div className="avatar">{initials(activeChat.name)}</div>
              <span className="conversation-name">{activeChat.name}</span>

              <button className="icon-btn" aria-label="Search in chat">
                <img src="/icons/search.svg" alt="" className="icon" />
              </button>

              <div className="menu-wrap" ref={chatMenuRef}>
                <button
                  className="icon-btn"
                  aria-label="Menu"
                  onClick={() => setChatMenuOpen((o) => !o)}
                >
                  <img src="/icons/more-vertical.svg" alt="" className="icon" />
                </button>
                {chatMenuOpen && (
                  <div className="popup-menu">
                    <button
                      className="popup-item"
                      onClick={() => {
                        setChatMenuOpen(false);
                        setInfoOpen(true);
                      }}
                    >
                      <img
                        src="/icons/contact-info.svg"
                        alt=""
                        className="icon"
                      />{" "}
                      {activeChat.isGroup ? "Group info" : "Contact info"}
                    </button>
                    <button
                      className="popup-item"
                      onClick={() => setChatMenuOpen(false)}
                    >
                      <img src="/icons/search.svg" alt="" className="icon" />{" "}
                      Search
                    </button>
                    {!activeChat.isGroup && (
                      <button
                        className="popup-item popup-item-danger"
                        onClick={() => setChatMenuOpen(false)}
                      >
                        <img src="/icons/block.svg" alt="" className="icon" />{" "}
                        Block
                      </button>
                    )}
                    <button
                      className="popup-item"
                      onClick={() => setChatMenuOpen(false)}
                    >
                      <img
                        src="/icons/clear-chat.svg"
                        alt=""
                        className="icon"
                      />{" "}
                      Clear chat
                    </button>
                    <button
                      className="popup-item popup-item-danger"
                      onClick={() => setChatMenuOpen(false)}
                    >
                      <img
                        src="/icons/delete-chat.svg"
                        alt=""
                        className="icon"
                      />{" "}
                      Delete chat
                    </button>
                  </div>
                )}
              </div>
            </header>

            <div className="messages">
              {messages.map((m) => (
                <div
                  key={m._id}
                  className={`message ${m.sender === meId ? "message-me" : "message-them"}`}
                >
                  <div className="message-content">
                    {activeChat.isGroup && m.sender !== meId && (
                      <span className="message-sender">
                        {senderName(m.sender)}
                      </span>
                    )}
                    <span className="message-text">{m.text}</span>
                  </div>
                  <span className="message-time">
                    {formatTime(m.createdAt)}
                  </span>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {error && <p className="chat-error">{error}</p>}

            <footer className="composer">
              <input
                type="text"
                className="composer-input"
                placeholder="Type a message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
              />
              <button
                className="send-btn"
                aria-label="Send"
                onClick={handleSend}
              >
                <img src="/icons/send.svg" alt="" className="icon" />
              </button>
            </footer>

            {/* ---------- contact info / group info panel ---------- */}
            <div
              className={`panel panel-from-right ${infoOpen ? "panel-open" : ""}`}
            >
              <header className="panel-header">
                <button
                  className="icon-btn"
                  aria-label="Back"
                  onClick={() => setInfoOpen(false)}
                >
                  <img src="/icons/arrow-left.svg" alt="" className="icon" />
                </button>
                <h2 className="panel-title">
                  {activeChat.isGroup ? "Group info" : "Contact info"}
                </h2>
              </header>

              <div className="panel-body">
                <div className="avatar info-avatar">
                  {initials(activeChat.name)}
                </div>
                <h3 className="info-name">{activeChat.name}</h3>

                {activeChat.isGroup ? (
                  <>
                    <p className="info-sub">
                      Group · {activeChat.participants.length} participants
                    </p>
                    <h4 className="info-section-title">Participants</h4>
                    <ul className="info-list">
                      {activeChat.participants.map((p) => (
                        <li key={p._id} className="participant">
                          <div className="avatar">{initials(p.userName)}</div>
                          <span className="participant-name">
                            {p._id === meId ? "You" : p.userName}
                          </span>
                          {p._id === activeChat.admin && (
                            <span className="participant-role">Admin</span>
                          )}
                        </li>
                      ))}
                    </ul>
                    <button
                      className="panel-option panel-option-danger leave-group-btn"
                      onClick={handleLeaveGroup}
                    >
                      <img
                        src="/icons/leave-group.svg"
                        alt=""
                        className="icon"
                      />{" "}
                      Leave group
                    </button>
                  </>
                ) : (
                  <ul className="info-list">
                    <li className="info-row">
                      <span className="info-label">Username</span>
                      <span className="info-value">
                        {activeChat.user.userName}
                      </span>
                    </li>
                    <li className="info-row">
                      <span className="info-label">Email</span>
                      <span className="info-value">
                        {activeChat.user.userEmail}
                      </span>
                    </li>
                  </ul>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="conversation-empty">
            Select a chat to start messaging
          </div>
        )}
      </section>
    </div>
  );
}
