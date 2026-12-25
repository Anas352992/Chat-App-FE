"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import api from "../lib/api";
import { connectSocket, getSocket, disconnectSocket } from "../lib/socket";
import { Logout } from "../redux/slice";
import Sidebar from "./Sidebar";
import ChatList from "./ChatList";
import AccountPanel from "./AccountPanel";
import NewGroup from "./NewGroup";
import ChatWindow from "./ChatWindow";
import InfoPanel from "./InfoPanel";
import "./chat.css";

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
  const [error, setError] = useState("");

  // ----- UI state -----
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const activeChatRef = useRef(null);
  const meRef = useRef(null);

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

      // refresh the open chat (group members, block status)
      const current = activeChatRef.current;
      if (current) {
        let fresh = res.data.find((c) => c._id === current._id);

        // new or deleted chats are not in the list, so ask for the block status
        if (!fresh && !current.isGroup) {
          const state = await api.post("/chat/conversations", {
            userId: current.user._id,
          });
          fresh = { ...current, ...state.data };
        }

        if (fresh && activeChatRef.current?._id === current._id) {
          activeChatRef.current = fresh;
          setActiveChat(fresh);
        }

        // a group that left the list means I was removed, so close it
        if (
          !fresh &&
          current.isGroup &&
          activeChatRef.current?._id === current._id
        ) {
          activeChatRef.current = null;
          setActiveChat(null);
          setMessages([]);
          setInfoOpen(false);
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
      setNewGroupOpen(false);
      openChat({
        _id: res.data._id,
        isGroup: false,
        name: user.userName,
        user,
        blockedByMe: res.data.blockedByMe,
        blockedMe: res.data.blockedMe,
      });
      return true;
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not start chat");
      return false;
    }
  };

  // ---------- sending ----------
  // returns true if the message was handed to the socket
  const handleSend = (text) => {
    const trimmed = text.trim();
    const socket = getSocket();
    if (!trimmed || !activeChat || !socket) return false;

    setError("");
    socket.emit(
      "send_message",
      { conversationId: activeChat._id, text: trimmed },
      (ack) => {
        if (!ack?.ok) setError(ack?.error || "Message failed to send");
      },
    );
    return true;
  };

  // ---------- new group ----------
  const openNewGroup = () => {
    closeChat();
    setError("");
    setNewGroupOpen(true);
  };

  const handleGroupCreated = async (groupId) => {
    const list = await loadChats();
    const created = list.find((c) => c._id === groupId);
    setNewGroupOpen(false);
    if (created) openChat(created);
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

  // ---------- group members ----------
  // both return an error message, or "" when it worked
  const changeMembers = async (request) => {
    try {
      await request();
      await loadChats();
      return "";
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
      return err.response?.data?.message || "Could not update members";
    }
  };

  const handleAddMember = (user) =>
    changeMembers(() =>
      api.post(`/chat/groups/${activeChat._id}/members`, { userId: user._id }),
    );

  const handleRemoveMember = async (user) => {
    if (!window.confirm(`Remove ${user.userName} from the group?`)) return "";
    return changeMembers(() =>
      api.delete(`/chat/groups/${activeChat._id}/members/${user._id}`),
    );
  };

  // ---------- block and delete ----------
  const handleToggleBlock = async () => {
    const { user, blockedByMe } = activeChat;
    if (!blockedByMe && !window.confirm(`Block ${user.userName}?`)) return;
    try {
      const url = `/chat/users/${user._id}/block`;
      await (blockedByMe ? api.delete(url) : api.post(url));
      setError("");
      await loadChats();
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not update block");
    }
  };

  const handleDeleteChat = async () => {
    if (!window.confirm("Delete this chat? It is removed only for you."))
      return;
    const { _id } = activeChat;
    try {
      await api.delete(`/chat/conversations/${_id}`);
      closeChat();
      setUnread((u) => ({ ...u, [_id]: 0 }));
      loadChats();
    } catch (err) {
      if (err.response?.status === 401) return handleLogout();
      setError(err.response?.data?.message || "Could not delete chat");
    }
  };

  // people with a block can't be added, so don't suggest them
  const chattedUsers = chats
    .filter((c) => !c.isGroup && !c.blockedByMe && !c.blockedMe)
    .map((c) => c.user);

  return (
    <div
      className={`chat-app ${activeChat || newGroupOpen ? "chat-app-chat-open" : ""}`}
    >
      <Sidebar
        accountMenuOpen={accountMenuOpen}
        onShowChats={() => {
          setDetail(null);
          setAccountMenuOpen(false);
        }}
        onShowAccount={() => setAccountMenuOpen(true)}
      />

      <ChatList
        chats={chats}
        activeChatId={activeChat?._id}
        unread={unread}
        meId={meId}
        error={!activeChat && !newGroupOpen ? error : ""}
        onSelectChat={selectChat}
        onStartChat={startChatWithUser}
        onNewGroup={openNewGroup}
        onLogout={handleLogout}
      >
        <AccountPanel
          accountMenuOpen={accountMenuOpen}
          detail={detail}
          onDetailChange={setDetail}
          onClose={() => setAccountMenuOpen(false)}
          onLogout={handleLogout}
        />
      </ChatList>

      <section className="conversation">
        {newGroupOpen ? (
          <NewGroup
            chattedUsers={chattedUsers}
            onClose={() => setNewGroupOpen(false)}
            onCreated={handleGroupCreated}
            onLogout={handleLogout}
          />
        ) : activeChat ? (
          <ChatWindow
            key={activeChat._id}
            chat={activeChat}
            messages={messages}
            meId={meId}
            error={error}
            onSend={handleSend}
            onClose={closeChat}
            onOpenInfo={() => setInfoOpen(true)}
            onToggleBlock={handleToggleBlock}
            onDeleteChat={handleDeleteChat}
          >
            <InfoPanel
              chat={activeChat}
              meId={meId}
              open={infoOpen}
              onClose={() => setInfoOpen(false)}
              onLeaveGroup={handleLeaveGroup}
              chattedUsers={chattedUsers}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
            />
          </ChatWindow>
        ) : (
          <div className="conversation-empty">
            Select a chat to start messaging
          </div>
        )}
      </section>
    </div>
  );
}
