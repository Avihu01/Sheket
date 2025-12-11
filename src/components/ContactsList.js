import React from "react";

const ContactsList = function (props) {
  const { users, currentUser, selected, onSelect, onlineUsers } = props;

  if (!users || users.length === 0) {
    return <div className="text-muted small">No contacts yet.</div>;
  }

  const children = [];
  for (let i = 0; i < users.length; i += 1) {
    const u = users[i];
    if (currentUser && u.username === currentUser.username) {
      continue;
    }
    const active = selected === u.username;
    const isOnline = onlineUsers && onlineUsers.indexOf(u.username) !== -1;

    children.push(
      <div
        key={u.id}
        className={"contact-item p-2 mb-1 " + (active ? "active" : "")}
        onClick={function () { onSelect(u.username); }}
        role="button"
        tabIndex={0}
      >
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center">
            {u.avatarUrl ? (
              <img
                src={u.avatarUrl}
                alt={u.username}
                className="me-2"
                style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
              />
            ) : (
              <div className="avatar me-2">{(u.username || "U").charAt(0).toUpperCase()}</div>
            )}
            <div>
              <div className="fw-bold small">{u.username}</div>
            </div>
          </div>
          {isOnline ? (
            <span style={{ color: "green", fontSize: "1.2rem" }}>●</span>
          ) : null}
        </div>
      </div>
    );
  }

  return <div>{children}</div>;
};

export default ContactsList;