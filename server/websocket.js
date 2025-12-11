const WebSocket = require("ws");

// Store active connections: { userId: { ws, username } }
const connections = {};
let wssInstance = null;

const setupWebSocket = function (server) {
  if (wssInstance) return wssInstance;
  const wss = new WebSocket.Server({ server });
  wssInstance = wss;

  wss.on("connection", function (ws, req) {
    console.log("New WebSocket connection");

    let userId = null;
    let username = null;

    ws.on("message", function (data) {
      try {
        const msg = JSON.parse(data);

        // User authenticates with their token/client-provided info
        if (msg.type === "auth") {
          userId = String(msg.userId);
          username = msg.username;
          if (userId) connections[userId] = { ws: ws, username: username };
          console.log((username || userId) + " connected");
          broadcastOnlineUsers();
          return;
        }

        // typing indicator
        if (msg.type === "typing") {
          const peerId = msg.peerId && String(msg.peerId);
          const isTyping = !!msg.isTyping;
          if (peerId && connections[peerId] && connections[peerId].ws.readyState === WebSocket.OPEN) {
            connections[peerId].ws.send(JSON.stringify({
              type: "typing",
              fromUsername: username,
              isTyping: isTyping
            }));
          }
          return;
        }

        // messageRead broadcast
        if (msg.type === "messageRead") {
          const messageId = msg.messageId;
          const payload = JSON.stringify({
            type: "messageRead",
            messageId: messageId,
            readBy: username
          });
          // broadcast to all
          for (const cId in connections) {
            const c = connections[cId];
            if (c.ws.readyState === WebSocket.OPEN) {
              c.ws.send(payload);
            }
          }
          return;
        }
      } catch (err) {
        console.error("WebSocket message error:", err);
      }
    });

    ws.on("close", function () {
      if (userId) {
        console.log((username || userId) + " disconnected");
        delete connections[userId];
        broadcastOnlineUsers();
      }
    });

    ws.on("error", function (err) {
      console.error("WebSocket error:", err);
    });
  });

  return wss;
};

const broadcastOnlineUsers = function () {
  const onlineUsers = [];
  for (const cId in connections) {
    onlineUsers.push(connections[cId].username);
  }
  const payload = JSON.stringify({ type: "onlineUsers", users: onlineUsers });
  for (const cId in connections) {
    const c = connections[cId];
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
};

// Broadcast an arbitrary object to all connected clients
const broadcast = function (obj) {
  if (!wssInstance) return;
  const data = typeof obj === "string" ? obj : JSON.stringify(obj);
  wssInstance.clients.forEach(function each(client) {
    if (client.readyState === WebSocket.OPEN) {
      try { client.send(data); } catch (e) { /* ignore send errors */ }
    }
  });
};

module.exports = { setupWebSocket, broadcast, connections };