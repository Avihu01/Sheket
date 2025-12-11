import React from "react";

/*
  Props:
    isOpen: bool
    onClose: func
    conversation: { name, participants: [{username, avatarUrl}], createdAt }
    onDeleteConversation: func(peerName)
*/
const ConversationModal = function ({ isOpen, onClose, conversation, onDeleteConversation }) {
  if (!isOpen) return null;
  const c = conversation || {};
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ paddingTop: 20 }}>
          <h5 className="modal-title" style={{ width: "100%", textAlign: "center" }}>
            {`Conversation Settings of the user: ${c.name || ""}`}
          </h5>
          <button className="btn-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="modal-body modal-body-centered">
          <div style={{ marginBottom: 12, width: "100%" }}>
            <h6 className="mb-2" style={{ textAlign: "center" }}>
              <div>Here's a list of all the registered people,</div>
              <div style={{ marginTop: 6 }}><small style={{ color: "var(--muted)" }}>'cause why not, ya know?</small></div>
            </h6>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
              {(c.participants || []).map((p) => (
                <div key={p.username} style={{ display: "flex", gap: 8, alignItems: "center", width: "70%", justifyContent: "flex-start" }}>
                  {p.avatarUrl ? (
                    <img src={p.avatarUrl} alt={p.username} style={{ width: 36, height: 36, borderRadius: 8, objectFit: "cover" }} />
                  ) : (
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: "#ddd", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {p.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div style={{ fontWeight: 700 }}>{p.username}</div>
                </div>
              ))}
              {(!c.participants || c.participants.length === 0) && (
                <div style={{ color: "var(--muted)" }}>No participants to show.</div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", width: "100%" }}>
            
          </div>
        </div>

        <div className="modal-footer modal-footer-centered">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default ConversationModal;