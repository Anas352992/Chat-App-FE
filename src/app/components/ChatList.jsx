"use client";

import { useRef, useState } from "react";
import { useOutsideClick, useUserSearch } from "./hooks";
import { formatListTime, initials, previewText, searchMessage } from "./utils";

export default function ChatList({
  chats,
  activeChatId,
  unread,
  meId,
  error,
  onSelectChat,
  onStartChat,
  onNewGroup,
  onLogout,
  children,
}) {
  const [search, setSearch] = useState("");
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const listMenuRef = useRef(null);
  const listSearch = useUserSearch(search);

  useOutsideClick(listMenuRef, () => setListMenuOpen(false));

  const handleStartChat = async (user) => {
    if (await onStartChat(user)) setSearch("");
  };

  return (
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
                  onNewGroup();
                }}
              >
                <img src="/icons/new-group.svg" alt="" className="icon" /> New
                group
              </button>
              <button
                className="popup-item"
                onClick={() => {
                  setListMenuOpen(false);
                  onLogout();
                }}
              >
                <img src="/icons/log-out.svg" alt="" className="icon" /> Log out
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

      {error && <p className="chat-error">{error}</p>}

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
                    onClick={() => handleStartChat(u)}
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
              className={`chat-item ${activeChatId === chat._id ? "chat-item-active" : ""}`}
              onClick={() => onSelectChat(chat)}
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

      {children}
    </section>
  );
}
