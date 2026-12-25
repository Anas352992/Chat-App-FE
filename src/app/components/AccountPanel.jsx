"use client";

import { useSelector } from "react-redux";
import { dummyContact, initials } from "./utils";

export default function AccountPanel({
  accountMenuOpen,
  detail,
  onDetailChange,
  onClose,
  onLogout,
}) {
  const currentUser = useSelector((state) => state.AuthManager.currentUser);

  return (
    <>
      <div className={`panel ${accountMenuOpen ? "panel-open" : ""}`}>
        <header className="panel-header">
          <button className="icon-btn" aria-label="Back" onClick={onClose}>
            <img src="/icons/arrow-left.svg" alt="" className="icon" />
          </button>
          <h2 className="panel-title">Account</h2>
        </header>
        <ul className="panel-options">
          <li>
            <button
              className="panel-option"
              onClick={() => onDetailChange("account")}
            >
              <img src="/icons/account.svg" alt="" className="icon" /> Account
              info
            </button>
          </li>
          <li>
            <button
              className="panel-option"
              onClick={() => onDetailChange("contact")}
            >
              <img src="/icons/mail.svg" alt="" className="icon" /> Contact us
            </button>
          </li>
          <li>
            <button
              className="panel-option panel-option-danger"
              onClick={onLogout}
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
            onClick={() => onDetailChange(null)}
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
            onClick={() => onDetailChange(null)}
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
    </>
  );
}
