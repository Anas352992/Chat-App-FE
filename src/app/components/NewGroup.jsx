"use client";

import { useState } from "react";
import api from "../lib/api";
import { useUserSearch } from "./hooks";
import { GROUP_NAME_REGEX, initials, searchMessage } from "./utils";

export default function NewGroup({
  chattedUsers,
  onClose,
  onCreated,
  onLogout,
}) {
  const [groupName, setGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const pickSearch = useUserSearch(groupSearch);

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
      await onCreated(res.data._id);
    } catch (err) {
      if (err.response?.status === 401) return onLogout();
      setError(err.response?.data?.message || "Could not create group");
    } finally {
      setCreating(false);
    }
  };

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
    <>
      <header className="conversation-header">
        <button className="icon-btn" aria-label="Back" onClick={onClose}>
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
  );
}
