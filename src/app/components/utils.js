export const USERNAME_REGEX = /^[a-zA-Z0-9]{3,8}$/;
export const GROUP_NAME_REGEX = /^[a-zA-Z0-9]{3,15}$/;

export const dummyContact = {
  emails: ["support@chatapp.com", "help@chatapp.com"],
  phone: "+92 300 1234567",
};

export const initials = (name = "") => {
  const parts = name.trim().split(/\s+/);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return letters.toUpperCase();
};

export const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

export const formatListTime = (iso) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? formatTime(iso)
    : d.toLocaleDateString([], { day: "numeric", month: "short" });
};

export const previewText = (chat, meId) => {
  const last = chat.lastMessage;
  if (!last) return chat.isGroup ? "Group created" : "";
  if (last.sender === meId) return `You: ${last.text}`;
  if (chat.isGroup) {
    const sender = chat.participants.find((p) => p._id === last.sender);
    return `${sender ? sender.userName : "Someone"}: ${last.text}`;
  }
  return last.text;
};

export const searchMessage = (status, results) => {
  if (status === "invalid")
    return "Type a full username (3 to 8 letters or digits)";
  if (status === "loading") return "Searching...";
  if (status === "done" && results.length === 0) return "No user found";
  return null;
};
