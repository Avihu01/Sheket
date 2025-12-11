import React from "react";

/*
  Props:
    isOpen: bool
    onClose: func
    message: object
    onEdit: func(message)
    onDelete: func(message)
    onReply: func(message)
    onCopy: func(message)
    onReport: func(message)
    funky fresh modal for message actions yall
*/
const MessageModal = function ({ isOpen, onClose, message, onEdit, onDelete, onReply, onCopy, onReport }) {
  if (!isOpen || !message) return null;

  const handleCopy = function () {
    try {
      navigator.clipboard && navigator.clipboard.writeText(message.text || "");
    } catch (e) {
      console.warn("Copy failed", e);
    }
    if (typeof onCopy === "function") onCopy(message);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h5 className="modal-title">Message actions</h5>
          <button className="btn-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="modal-body">
          <div style={{ marginBottom: 8 }}>
            <strong>{message.author}</strong> • <span style={{ color: "var(--muted)" }}>{new Date(message.timestamp).toLocaleString()}</span>
            <div style={{ marginTop: 8 }}>{message.text}</div>
            {message.imageUrl ? <img src={message.imageUrl} alt="attached" style={{ maxWidth: "100%", marginTop: 8, borderRadius: 6 }} /> : null}
          </div>

          <div className="modal-actions">
            <button className="btn btn-link" onClick={() => { if (onEdit) onEdit(message); onClose(); }}>✏️ Edit</button>
            <button className="btn btn-link text-danger" onClick={() => { if (onDelete) onDelete(message); onClose(); }}>🗑️ Delete</button>
            <button className="btn btn-link" onClick={() => { if (onReply) onReply(message); onClose(); }}>↩️ Reply</button>
            <button className="btn btn-link" onClick={handleCopy}>📋 Copy</button>
            <button className="btn btn-link text-warning" onClick={() => { if (onReport) onReport(message); onClose(); }}>⚠️ Report</button>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default MessageModal;