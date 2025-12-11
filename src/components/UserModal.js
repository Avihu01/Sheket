import React from "react";

// Shows avatar, email, and a small centered info rectangle with two lines of text.

const UserModal = function ({ isOpen, onClose, user }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ paddingTop: 20 }}>
          <h5 className="modal-title">
            Profile Settings{user && user.username ? ` — ${user.username}` : ""}
          </h5>
          <button className="btn-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="modal-body modal-body-centered">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            {user && user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt="avatar"
                style={{ width: 96, height: 96, borderRadius: 14, objectFit: "cover" }}
              />
            ) : (
              <div style={{
                width: 96,
                height: 96,
                borderRadius: 14,
                background: "var(--avatar-bg, #ddd)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2rem",
              }}>
                {user && user.username ? (user.username.charAt(0) || "U").toUpperCase() : "U"}
              </div>
            )}

            {user && user.email ? <div style={{ color: "var(--muted)" }}>{user.email}</div> : null}

            <div style={{
              marginTop: 8,
              border: "1px solid var(--border-color, rgba(0,0,0,0.08))",
              background: "var(--card-bg)",
              padding: "8px 12px",
              borderRadius: 8,
              boxShadow: "0 6px 14px rgba(0,0,0,0.06)",
              maxWidth: 420,
              textAlign: "center",
              color: "var(--text-color)"
            }}>
              <div>This is the user's profile modal.</div>
              <div style={{ marginTop: 6 }}><small style={{ color: "var(--muted)" }}>idk what to add here lol</small></div>
            </div>
          </div>
        </div>

        <div className="modal-footer modal-footer-centered">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default UserModal;