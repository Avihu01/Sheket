import React, { useState, useRef, useEffect } from "react";

/*
  emojis? yes please
  Props:
    onAdd(authorName, text, imageFile)
    currentUser
    peer
*/
const EMOJIS = ["😀","😅","😊","😍","😎","🤔","😢","😭","👍","👎","🙏","🔥","❤️"];

const MessageForm = function ({ onAdd, currentUser, peer }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    // cleanup preview URL on unmount or when file changes
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFile = function (e) {
    const f = e.target.files && e.target.files[0];
    if (!f) { setFile(null); setPreviewUrl(null); return; }
    if (f.size > 5 * 1024 * 1024) {
      window.alert("Image must be 5MB or smaller.");
      e.target.value = "";
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreviewUrl(url);
  };

  const handleSubmit = async function (e) {
    if (e) e.preventDefault();
    if (!currentUser) { window.alert("Please login"); return; }
    if (!peer) { window.alert("Please select a contact"); return; }
    if (!text && !file) { window.alert("Message or image required"); return; }
    setBusy(true);
    try {
      await onAdd(currentUser.username, text, file);
      setText("");
      setFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      const input = document.getElementById("message-file-input");
      if (input) input.value = "";
    } catch (err) {
      console.error("Send failed:", err);
    } finally {
      setBusy(false);
    }
  };

  const handleKeyDown = function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const insertEmoji = function (emoji) {
    const ta = textareaRef.current;
    if (!ta) {
      setText(prev => prev + emoji);
      setShowEmojiPicker(false);
      return;
    }
    const start = ta.selectionStart || 0;
    const end = ta.selectionEnd || 0;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const next = before + emoji + after;
    setText(next);
    requestAnimationFrame(() => {
      try {
        ta.focus();
        const pos = start + emoji.length;
        ta.selectionStart = ta.selectionEnd = pos;
      } catch (e) {}
    });
    setShowEmojiPicker(false);
  };

  return (
    <form onSubmit={handleSubmit} className="d-flex align-items-center" style={{ gap: 8 }}>
      <div style={{ flex: 1, position: "relative" }}>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a message..."
          style={{
            width: "100%",
            height: 40,
            resize: "none",
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid var(--border-color, #ddd)",
            background: "var(--card-bg)",
            color: "var(--text-color)"
          }}
        />
        {showEmojiPicker ? (
          <div style={{
            position: "absolute",
            bottom: 46,
            left: 8,
            background: "var(--card-bg)",
            border: "1px solid var(--border-color)",
            boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
            padding: 8,
            borderRadius: 8,
            zIndex: 60,
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            width: 220
          }}>
            {EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => insertEmoji(e)} style={{ border: "none", background: "transparent", fontSize: 20, cursor: "pointer" }}>
                {e}
              </button>
            ))}
          </div>
        ) : null}

        {/* image preview */}
        {previewUrl ? (
          <div style={{ marginTop: 8 }}>
            <img src={previewUrl} alt="preview" style={{ maxWidth: 160, maxHeight: 120, borderRadius: 8 }} />
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <label className="btn btn-outline-secondary btn-sm mb-0" style={{ padding: "6px 8px", cursor: "pointer" }}>
          📎
          <input id="message-file-input" type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />
        </label>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => setShowEmojiPicker(s => !s)}
          title="Insert emoji"
          style={{ padding: "6px 8px" }}
        >
          😊
        </button>

        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "..." : "Send"}
        </button>
      </div>
    </form>
  );
};

export default MessageForm;