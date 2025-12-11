import React from "react";
import MessageItem from "./MessageItem";

const MessageList = function (props) {
  const { messages, onDelete, onEdit, currentUser } = props;

  if (!messages || messages.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">✉️</div>
        <p className="empty-state-text">No messages yet. Be the first to post!</p>
      </div>
    );
  }

  return (
    <div className="list-group">
      {messages.map((m) => (
        <MessageItem
          key={m.id}
          message={m}
          onDelete={onDelete}
          onEdit={onEdit}
          currentUser={currentUser}
        />
      ))}
    </div>
  );
};

export default MessageList;