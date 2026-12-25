import { useState } from "react";
import AddMember from "./AddMember";
import { initials } from "./utils";

export default function InfoPanel({
  chat,
  meId,
  open,
  onClose,
  onLeaveGroup,
  chattedUsers,
  onAddMember,
  onRemoveMember,
}) {
  const [error, setError] = useState("");
  const isAdmin = chat.isGroup && chat.admin === meId;

  return (
    <div className={`panel panel-from-right ${open ? "panel-open" : ""}`}>
      <header className="panel-header">
        <button className="icon-btn" aria-label="Back" onClick={onClose}>
          <img src="/icons/arrow-left.svg" alt="" className="icon" />
        </button>
        <h2 className="panel-title">
          {chat.isGroup ? "Group info" : "Contact info"}
        </h2>
      </header>

      <div className="panel-body">
        <div className="avatar info-avatar">{initials(chat.name)}</div>
        <h3 className="info-name">{chat.name}</h3>

        {chat.isGroup ? (
          <>
            <p className="info-sub">
              Group · {chat.participants.length} participants
            </p>
            <h4 className="info-section-title">Participants</h4>
            <ul className="info-list">
              {chat.participants.map((p) => (
                <li key={p._id} className="participant">
                  <div className="avatar">{initials(p.userName)}</div>
                  <span className="participant-name">
                    {p._id === meId ? "You" : p.userName}
                  </span>
                  {p._id === chat.admin && (
                    <span className="participant-role">Admin</span>
                  )}
                  {isAdmin && p._id !== meId && (
                    <button
                      className="mini-btn"
                      aria-label={`Remove ${p.userName}`}
                      onClick={async () => setError(await onRemoveMember(p))}
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {error && <p className="chat-error">{error}</p>}
            {isAdmin && (
              <AddMember
                chattedUsers={chattedUsers}
                members={chat.participants}
                onAdd={async (user) => setError(await onAddMember(user))}
              />
            )}
            <button
              className="panel-option panel-option-danger leave-group-btn"
              onClick={onLeaveGroup}
            >
              <img src="/icons/leave-group.svg" alt="" className="icon" /> Leave
              group
            </button>
          </>
        ) : (
          <ul className="info-list">
            <li className="info-row">
              <span className="info-label">Username</span>
              <span className="info-value">{chat.user.userName}</span>
            </li>
            <li className="info-row">
              <span className="info-label">Email</span>
              <span className="info-value">{chat.user.userEmail}</span>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
