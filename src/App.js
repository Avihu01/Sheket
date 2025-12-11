import React, { useState, useEffect, useCallback, useRef } from "react";
import ContactsList from "./components/ContactsList";
import MessageList from "./components/MessageList";
import MessageForm from "./components/MessageForm";
import Register from "./components/Register";
import Login from "./components/Login";
import UserModal from "./components/UserModal";
import MessageModal from "./components/MessageModal";
import ConversationModal from "./components/ConversationModal";

const USER_KEY = "sheket_user";
const THEME_KEY = "sheket_theme";

const App = function () {
  // core app state
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);

  const [theme, setTheme] = useState("light");
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState(null);
  const [peer, setPeer] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  // modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [modalUser, setModalUser] = useState(null);

  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [modalMessage, setModalMessage] = useState(null);

  const [convModalOpen, setConvModalOpen] = useState(false);
  const [modalConv, setModalConv] = useState(null);

  const toastTimerRef = useRef(null);

  useEffect(function () {
    try {
      const rawUser = window.localStorage.getItem(USER_KEY);
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed && parsed.username && parsed.token) {
          setCurrentUser(parsed);
          setPage("chat");
        }
      }
    } catch (e) { }

    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.type) {
          setTheme(parsed.type);
          applyThemeObject(parsed);
        } else {
          setTheme("light");
          applyThemeObject({ type: "light" });
        }
      } else {
        setTheme("light");
        applyThemeObject({ type: "light" });
      }
    } catch (e) {
      setTheme("light");
      applyThemeObject({ type: "light" });
    }

    return function () {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  // Helper: make authenticated fetch requests (returns a fresh options copy)
  const authFetch = useCallback(function (url, options = {}) {
    const outOptions = Object.assign({}, options);
    const outHeaders = Object.assign({}, outOptions.headers || {});
    if (currentUser && currentUser.token) {
      outHeaders.Authorization = "Bearer " + currentUser.token;
    }
    if (Object.keys(outHeaders).length > 0) outOptions.headers = outHeaders;
    return fetch(url, outOptions);
  }, [currentUser]);

  // load users when in chat
  useEffect(function () {
    if (page !== "chat" || !currentUser) return;

    setUsersError(null);

    authFetch("/api/users")
      .then(function (res) {
        if (!res.ok) {
          return res.text().then(function (body) {
            throw new Error("Server error: " + res.status + " - " + body);
          });
        }
        return res.json();
      })
      .then(function (data) {
        setUsers(data || []);
        let first = "";
        for (let i = 0; i < (data || []).length; i += 1) {
          const u = data[i];
          if (u.username !== currentUser.username) {
            first = u.username;
            break;
          }
        }
        setPeer(prev => prev || first);
      })
      .catch(function (err) {
        console.error("Failed to load users:", err);
        setUsers([]);
        setUsersError(err.message || "Failed to load users");
      });
  }, [page, currentUser, authFetch]);

  // load messages
  useEffect(function () {
    if (page !== "chat" || !currentUser || !peer) {
      setMessages([]);
      return;
    }
    setLoading(true);

    const url = "/api/messages?me=" + encodeURIComponent(currentUser.username) + "&peer=" + encodeURIComponent(peer);
    authFetch(url)
      .then(function (res) {
        if (!res.ok) {
          return res.text().then(function (body) {
            throw new Error("Server error: " + res.status + " - " + body);
          });
        }
        return res.json();
      })
      .then(function (data) {
        setMessages(data || []);
      })
      .catch(function (err) {
        console.error("Failed to load messages:", err);
        setMessages([]);
      })
      .finally(function () {
        setLoading(false);
      });
  }, [page, currentUser, peer, authFetch]);

  useEffect(() => {
    let pollTimer = null;
    let isActive = true;

    async function fetchLatest() {
      if (!isActive) return;
      if (page !== "chat" || !currentUser || !peer) return;
      try {
        const url = "/api/messages?me=" + encodeURIComponent(currentUser.username) + "&peer=" + encodeURIComponent(peer);
        const res = await authFetch(url);
        if (!res.ok) return;
        const data = await res.json();
        // Replace messages only when changed to avoid re-renders
        setMessages(prev => {
          // Quick and simple check by ids + length
          const prevIds = (prev || []).map(m => String(m.id)).join(",");
          const newIds = (data || []).map(m => String(m.id)).join(",");
          if (prevIds === newIds) return prev;
          return data;
        });
      } catch (err) {
        // console.warn("poll error", err);
      }
    }

    // initial fetch then poll
    fetchLatest();
    pollTimer = setInterval(fetchLatest, 2000); // poll every 2s

    return () => {
      isActive = false;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [page, currentUser, peer, authFetch]);

  // Theme helpers
  const generateMysteryPalette = function () {
    const hueA = Math.floor(Math.random() * 360);
    const hueB = (hueA + Math.floor(Math.random() * 180) + 60) % 360;
    const bg = "hsl(" + hueA + " 30% 12%)";
    const cardBg = "hsl(" + hueA + " 25% 16%)";
    const text = "hsl(" + hueB + " 70% 92%)";
    const muted = "hsl(" + hueB + " 30% 75%)";
    const avatar = "hsl(" + ((hueA + 90) % 360) + " 60% 50%)";
    const bubbleMe = "hsl(" + ((hueA + 20) % 360) + " 60% 70%)";
    const bubbleThem = "hsl(" + ((hueB + 20) % 360) + " 60% 65%)";
    return { bg: bg, cardBg: cardBg, text: text, muted: muted, avatar: avatar, bubbleMe: bubbleMe, bubbleThem: bubbleThem };
  };

  const applyThemeObject = function (obj) {
    const t = (obj && obj.type) || "light";
    document.body.classList.remove("theme-light", "theme-dark", "theme-mystery");

    if (t === "mystery" && obj.palette) {
      const p = obj.palette;
      document.body.style.setProperty("--bg", p.bg);
      document.body.style.setProperty("--card-bg", p.cardBg);
      document.body.style.setProperty("--text-color", p.text);
      document.body.style.setProperty("--muted", p.muted);
      document.body.style.setProperty("--avatar-bg", p.avatar);
      document.body.style.setProperty("--bubble-me", p.bubbleMe);
      document.body.style.setProperty("--bubble-them", p.bubbleThem);
      document.body.classList.add("theme-mystery");
      setTheme("mystery");
      return;
    }

    if (t === "dark") {
      document.body.classList.add("theme-dark");
      document.body.style.removeProperty("--bg");
      document.body.style.removeProperty("--card-bg");
      document.body.style.removeProperty("--text-color");
      document.body.style.removeProperty("--muted");
      document.body.style.removeProperty("--avatar-bg");
      document.body.style.removeProperty("--bubble-me");
      document.body.style.removeProperty("--bubble-them");
      setTheme("dark");
      return;
    }

    document.body.classList.add("theme-light");
    document.body.style.removeProperty("--bg");
    document.body.style.removeProperty("--card-bg");
    document.body.style.removeProperty("--text-color");
    document.body.style.removeProperty("--muted");
    document.body.style.removeProperty("--avatar-bg");
    document.body.style.removeProperty("--bubble-me");
    document.body.style.removeProperty("--bubble-them");
    setTheme("light");
  };

  const applyTheme = function (t) {
    setTheme(t);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }

    if (t === "mystery") {
      const palette = generateMysteryPalette();
      const save = { type: "mystery", palette: palette };
      try { window.localStorage.setItem(THEME_KEY, JSON.stringify(save)); } catch (e) { }
      applyThemeObject(save);
      setToastMessage("✨ New mystery theme applied!");
      toastTimerRef.current = setTimeout(function () { setToastMessage(""); toastTimerRef.current = null; }, 2500);
      return;
    }
    const save2 = { type: t };
    try { window.localStorage.setItem(THEME_KEY, JSON.stringify(save2)); } catch (e) { }
    applyThemeObject(save2);
    setToastMessage("🎨 Switched to " + t.charAt(0).toUpperCase() + t.slice(1) + " theme");
    toastTimerRef.current = setTimeout(function () { setToastMessage(""); toastTimerRef.current = null; }, 2500);
  };

  // auth helpers
  const registerUser = function (username, password, avatarFile, cb) {
    const fd = new FormData();
    fd.append("username", username);
    fd.append("password", password);
    if (avatarFile) fd.append("avatar", avatarFile);

    fetch("/api/users/register", { method: "POST", body: fd })
      .then(function (res) { if (!res.ok) return res.json().then(function (err) { throw err; }); return res.json(); })
      .then(function (user) {
        setCurrentUser(user);
        setPage("chat");
        try { window.localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) { }
        if (typeof cb === "function") cb(null, user);
      })
      .catch(function (err) { if (typeof cb === "function") cb(err); else window.alert("Registration failed."); });
  };

  const loginUser = function (username, password, cb) {
    fetch("/api/users/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: username, password: password }) })
      .then(function (res) { if (!res.ok) return res.json().then(function (err) { throw err; }); return res.json(); })
      .then(function (user) {
        setCurrentUser(user);
        setPage("chat");
        try { window.localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) { }
        if (typeof cb === "function") cb(null, user);
      })
      .catch(function (err) { if (typeof cb === "function") cb(err); else window.alert("Login failed."); });
  };

  const logout = function () {
    setCurrentUser(null);
    try { window.localStorage.removeItem(USER_KEY); } catch (e) { }
    setPage("login");
  };

  // message helpers
  const safeParseBody = async function (res) {
    try {
      const ct = res.headers.get("content-type") || "";
      if (ct.indexOf("application/json") !== -1) {
        const j = await res.json();
        if (j == null) return "";
        if (typeof j === "object") {
          if (j.message) return j.message;
          try { return JSON.stringify(j); } catch (e) { return String(j); }
        }
        return String(j);
      }
      const t = await res.text();
      return t;
    } catch (e) {
      return "<unable to read response body>";
    }
  };

  const addMessage = async function (authorName, messageText, imageFile) {
    if (!currentUser || !currentUser.username) { window.alert("You must be logged in to send messages."); setPage("login"); return; }
    if (!peer) { window.alert("Please select a contact to chat with."); return; }

    try {
      let res;
      if (imageFile) {
        const fd = new FormData();
        fd.append("recipient", peer);
        fd.append("text", messageText || "");
        fd.append("image", imageFile);

        res = await authFetch("/api/messages", { method: "POST", body: fd });
      } else {
        const payload = { recipient: peer, text: messageText || "" };
        res = await authFetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }

      if (!res.ok) {
        const body = await safeParseBody(res);
        throw new Error("Failed to create message: " + res.status + (body ? " - " + body : ""));
      }

      const created = await res.json();
      setMessages(prev => [created, ...prev]);
    } catch (err) {
      console.error("Add message error:", err);
      window.alert("Failed to send message: " + (err && err.message ? err.message : "Unknown error"));
    }
  };

  const deleteMessage = function (messageId) {
    authFetch("/api/messages/" + encodeURIComponent(messageId), { method: "DELETE" })
      .then(function (res) { if (!res.ok) return res.json().then(function (err) { throw err; }); return res.json(); })
      .then(function () {
        setMessages(prev => prev.filter(m => String(m.id) !== String(messageId)));
      })
      .catch(function (err) { console.error("Delete message error:", err); window.alert("Failed to delete message."); });
  };

  const editMessage = function (messageId, newText) {
    authFetch("/api/messages/" + encodeURIComponent(messageId), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: newText }) })
      .then(function (res) { if (!res.ok) return res.json().then(function (err) { throw err; }); return res.json(); })
      .then(function (updated) {
        setMessages(prev => prev.map(m => (m.id === updated.id ? updated : m)));
      })
      .catch(function (err) { console.error("Edit message error:", err); window.alert("Failed to edit message."); });
  };

  // Modal handlers!
  const openUserModal = function (user) { setModalUser(user || currentUser); setUserModalOpen(true); };
  const closeUserModal = function () { setUserModalOpen(false); setModalUser(null); };

  const openMessageModal = function (message) { setModalMessage(message); setMessageModalOpen(true); };
  const closeMessageModal = function () { setMessageModalOpen(false); setModalMessage(null); };

  const openConvModal = function (conv) { setModalConv(conv || { name: peer, participants: users || [], createdAt: null }); setConvModalOpen(true); };
  const closeConvModal = function () { setConvModalOpen(false); setModalConv(null); };

  // Header component
  const Header = function () {
    return (
      <div className="d-flex justify-content-between align-items-center mb-2 header-row">
        <div>
          <h3 className="card-title mb-0"><span className="brand">Sheket</span> messaging website</h3>
        </div>

        <div className="d-flex align-items-center">
          <label className="small me-2 mb-0">Theme:</label>
          <select className="form-select form-select-sm d-inline-block me-2" style={{ width: "160px" }} value={theme} onChange={function (e) { applyTheme(e.target.value); }}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="mystery">Mystery</option>
          </select>

          {theme === "mystery" ? (
            <button className="btn btn-outline-secondary btn-sm me-2" onClick={function () { applyTheme("mystery"); }}>
              New mystery theme!
            </button>
          ) : null}

          {currentUser ? (
            <div className="d-flex align-items-center">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt="avatar"
                  className="me-2"
                  style={{ width: 32, height: 32, borderRadius: 16, objectFit: "cover", cursor: "pointer" }}
                  onClick={function () { openUserModal(currentUser); }}
                />
              ) : (
                <div
                  className="me-2 avatar"
                  style={{ width: 32, height: 32, borderRadius: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  onClick={function () { openUserModal(currentUser); }}
                >
                  {(currentUser.username || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <span className="user-greeting" style={{ color: "var(--text-color)", cursor: "pointer" }} onClick={function () { openUserModal(currentUser); }}>
                Hi {currentUser.username}
              </span>
              <button
                className="btn btn-link btn-sm p-0 logout-button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
                style={{ fontSize: "1.05rem", lineHeight: 1, marginLeft: 10 }}
              >
                🔓
              </button>
            </div>
          ) : (
            <span className="small">
              <button className="btn btn-link btn-sm p-0 me-2" onClick={function () { setPage("login"); }}>Login</button>
              <button className="btn btn-link btn-sm p-0" onClick={function () { setPage("register"); }}>Register</button>
            </span>
          )}
        </div>

        {toastMessage ? (
          <div className="toast-notification">
            {toastMessage}
          </div>
        ) : null}
      </div>
    );
  };

  const ContactsWrapper = function () {
    if (!currentUser) return null;
    return (
      <div>
        {usersError ? (<div className="text-danger small mb-2">Failed to load contacts: {usersError}</div>) : null}
        <ContactsList users={users} currentUser={currentUser} selected={peer} onSelect={function (u) { setPeer(u); }} />
      </div>
    );
  };

  // chat header that shows peer & opens conversation modal
  const ChatHeader = function () {
    return (
      <div className="d-flex align-items-center justify-content-between mb-2" style={{ padding: "0 6px" }}>
        <div style={{ cursor: "pointer" }} onClick={function () { openConvModal(); }}>
          <strong>{peer ? `Conversation with ${peer}:` : "No contact selected"}</strong>
        </div>
        <div>
          <button className="btn btn-link btn-sm p-0" onClick={function () { openConvModal(); }} title="Conversation settings">⚙️</button>
        </div>
      </div>
    );
  };

  return (
    <div className="container my-4">
      <div className="row">
        <div className="col-12">
          <div className="card shadow">
            <div className="card-body">
              <Header />

              {page === "register" ? (
                <Register onRegister={registerUser} onBack={function () { setPage("login"); }} />
              ) : page === "login" ? (
                <Login onLogin={loginUser} onGotoRegister={function () { setPage("register"); }} />
              ) : (
                <div className="d-flex app-body">
                  <div className="contacts-col me-3">
                    <h6 className="mb-2">Contacts</h6>
                    <ContactsWrapper />
                  </div>

                  <div className="chat-col flex-grow-1 d-flex flex-column">
                    <ChatHeader />

                    {loading ? (
                      <div className="text-center text-muted small">Loading messages…</div>
                    ) : (
                      <div className="messages-wrapper flex-grow-1">
                        <MessageList
                          messages={messages}
                          onDelete={deleteMessage}
                          onEdit={editMessage}
                          currentUser={currentUser}
                          onOpenMessageModal={openMessageModal}
                        />
                      </div>
                    )}

                    <div className="mt-2">
                      <MessageForm onAdd={addMessage} currentUser={currentUser} peer={peer} />
                    </div>
                  </div>
                </div>
              )}

              {/* Modals */}
              <UserModal isOpen={userModalOpen} onClose={closeUserModal} user={modalUser} />

              <MessageModal
                isOpen={messageModalOpen}
                onClose={closeMessageModal}
                message={modalMessage}
                onEdit={(m) => { }}
                onDelete={(m) => { if (m && m.id) deleteMessage(m.id); }}
                onReply={(m) => { }}
                onCopy={(m) => { }}
                onReport={(m) => { window.alert("Reported (demo)"); }}
              />

              <ConversationModal
                isOpen={convModalOpen}
                onClose={closeConvModal}
                conversation={{ name: peer, participants: users.map(u => ({ username: u.username, avatarUrl: u.avatarUrl })), createdAt: null }}
                onDeleteConversation={(peerName) => { deleteConversation(peerName); }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;