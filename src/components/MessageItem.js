import React, { useState } from "react";

function formatTime(ms) {
  try {
    const d = new Date(ms);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
}

const MessageItem = function (props) {
  const { message, onDelete, onEdit, currentUser } = props;

  const isMe = currentUser && message.author === currentUser.username;
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(message.text || "");
  const [showImageModal, setShowImageModal] = useState(false);

  const startEditing = function () {
    setDraftText(message.text || "");
    setIsEditing(true);
  };

  const cancelEditing = function () {
    setDraftText(message.text || "");
    setIsEditing(false);
  };

  const saveEditing = function () {
    if (!draftText || draftText.trim() === "") {
      window.alert("Message cannot be empty.");
      return;
    }
    onEdit(message.id, draftText.trim());
    setIsEditing(false);
  };

  const removeMessage = function () {
    const ok = window.confirm("Delete this message?");
    if (ok) onDelete(message.id);
  };

  return (
    <div className={"message-row d-flex " + (isMe ? "justify-content-end" : "justify-content-start")}>
      <div className={"message-bubble " + (isMe ? "me" : "them")}>
        <div className="message-meta small mb-1" style={{ opacity: 0.95 }}>
          <strong className="me-1">{message.author}</strong>
          <span>{formatTime(message.timestamp)}</span>
          {message.edited ? <span className="ms-2">• edited</span> : null}
        </div>

        {!isEditing ? (
          <div>
            {message.imageUrl ? (
              <div style={{ marginBottom: 8 }}>
                <img 
                  src={message.imageUrl} 
                  alt="attached" 
                  style={{ maxWidth: 280, borderRadius: 8, cursor: "pointer" }}
                  onClick={function () { setShowImageModal(true); }}
                />
              </div>
            ) : null}
            <div className="message-text">{message.text}</div>
          </div>
        ) : (
          <div>
            <textarea className="form-control mb-2" rows="2" value={draftText} onChange={function (e) { setDraftText(e.target.value); }} />
            <div>
              <button className="btn btn-primary btn-sm me-2" onClick={saveEditing}>Save</button>
              <button className="btn btn-secondary btn-sm" onClick={cancelEditing}>Cancel</button>
            </div>
          </div>
        )}

        <div className="mt-2 small controls text-end">
          {isMe ? (
            <button
              className="btn btn-link btn-sm p-0 me-2"
              onClick={startEditing}
              title="Edit message"
              aria-label="Edit message"
              style={{ fontSize: "1.05rem", lineHeight: 1 }}
            >
              ✏️
            </button>
          ) : null}

          {isMe ? (
            <button
              className="btn btn-link btn-sm p-0 text-danger"
              onClick={removeMessage}
              title="Delete message"
              aria-label="Delete message"
              style={{ fontSize: "1.05rem", lineHeight: 1 }}
            >
              🗑️
            </button>
          ) : null}
        </div>
      </div>

      {showImageModal ? (
        <div 
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.9)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer"
          }}
          onClick={function () { setShowImageModal(false); }}
        >
          <img 
            src={message.imageUrl} 
            alt="fullscreen" 
            style={{ maxWidth: "90vw", maxHeight: "90vh", objectFit: "contain" }}
            onClick={function (e) { e.stopPropagation(); }}
          />
          <button 
            className="btn btn-light" 
            style={{ position: "fixed", top: 20, right: 20 }}
            onClick={function () { setShowImageModal(false); }}
          >
            ✕ Close
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default MessageItem;