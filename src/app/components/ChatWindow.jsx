"use client";

import { useEffect, useRef, useState } from "react";
import { useOutsideClick } from "./hooks";
import { formatTime, initials } from "./utils";

export default function ChatWindow({
  chat: activeChat,
  messages,
  meId,
  error,
  onSend,
  onClose,
  onOpenInfo,
  onToggleBlock,
  onDeleteChat,
  children,
}) {
  const [text, setText] = useState("");
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const chatMenuRef = useRef(null);
  const bottomRef = useRef(null);

  useOutsideClick(chatMenuRef, () => setChatMenuOpen(false));

  // keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (onSend(text)) setText("");
  };

  const senderName = (id) =>
    activeChat.participants?.find((p) => p._id === id)?.userName ||
    "Former member";

  return (
    <>
      <header className="conversation-header">
        <button
          className="icon-btn conversation-back"
          aria-label="Back to chats"
          onClick={onClose}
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
                  onOpenInfo();
                }}
              >
                <img src="/icons/contact-info.svg" alt="" className="icon" />{" "}
                {activeChat.isGroup ? "Group info" : "Contact info"}
              </button>
              <button
                className="popup-item"
                onClick={() => setChatMenuOpen(false)}
              >
                <img src="/icons/search.svg" alt="" className="icon" /> Search
              </button>
              {!activeChat.isGroup && (
                <button
                  className="popup-item popup-item-danger"
                  onClick={() => {
                    setChatMenuOpen(false);
                    onToggleBlock();
                  }}
                >
                  <img src="/icons/block.svg" alt="" className="icon" />{" "}
                  {activeChat.blockedByMe ? "Unblock" : "Block"}
                </button>
              )}
              <button
                className="popup-item popup-item-danger"
                onClick={() => {
                  setChatMenuOpen(false);
                  onDeleteChat();
                }}
              >
                <img src="/icons/delete-chat.svg" alt="" className="icon" />{" "}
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
                <span className="message-sender">{senderName(m.sender)}</span>
              )}
              <span className="message-text">{m.text}</span>
            </div>
            <span className="message-time">{formatTime(m.createdAt)}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="chat-error">{error}</p>}

      {activeChat.blockedByMe ? (
        <footer className="composer composer-blocked">
          <span>You blocked this user</span>
          <button className="mini-btn" onClick={onToggleBlock}>
            Unblock
          </button>
        </footer>
      ) : activeChat.blockedMe ? (
        <footer className="composer composer-blocked">
          <span>You can&apos;t message this user</span>
        </footer>
      ) : (
        <footer className="composer">
          <input
            type="text"
            className="composer-input"
            placeholder="Type a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <button className="send-btn" aria-label="Send" onClick={handleSend}>
            <img src="/icons/send.svg" alt="" className="icon" />
          </button>
        </footer>
      )}

      {children}
    </>
  );
}
