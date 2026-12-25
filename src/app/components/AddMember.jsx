"use client";

import { useState } from "react";
import { useUserSearch } from "./hooks";
import { initials, searchMessage } from "./utils";

export default function AddMember({ chattedUsers, members, onAdd }) {
  const [search, setSearch] = useState("");
  const { status, results } = useUserSearch(search);

  // with no search text, suggest the people I already chat with
  const found = search.trim()
    ? status === "done"
      ? results
      : []
    : chattedUsers;
  const notInGroup = found.filter((u) => !members.some((m) => m._id === u._id));
  const message = search.trim() ? searchMessage(status, results) : "";

  return (
    <>
      <h4 className="info-section-title">Add members</h4>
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

      <ul className="info-list">
        {message && <li className="chat-list-empty">{message}</li>}
        {notInGroup.map((u) => (
          <li key={u._id} className="participant">
            <div className="avatar">{initials(u.userName)}</div>
            <span className="participant-name">{u.userName}</span>
            <button
              className="mini-btn"
              aria-label={`Add ${u.userName}`}
              onClick={() => onAdd(u)}
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
