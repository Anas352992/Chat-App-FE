export default function Sidebar({
  accountMenuOpen,
  onShowChats,
  onShowAccount,
}) {
  return (
    <aside className="sidebar">
      <button
        className={`sidebar-btn ${!accountMenuOpen ? "sidebar-btn-active" : ""}`}
        aria-label="Chats"
        onClick={onShowChats}
      >
        <img src="/icons/chat.svg" alt="" className="icon" />
      </button>
      <button
        className={`sidebar-btn sidebar-btn-bottom ${accountMenuOpen ? "sidebar-btn-active" : ""}`}
        aria-label="Account"
        onClick={onShowAccount}
      >
        <img src="/icons/account.svg" alt="" className="icon" />
      </button>
    </aside>
  );
}
