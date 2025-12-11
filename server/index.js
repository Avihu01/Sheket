const { setupWebSocket } = require("./websocket");
const express = require("express");
const path = require("path");
const http = require("http");
const fs = require("fs");
const db = require("./db");
const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 4000;

server.listen(port, function () {
  console.log("Server running on port", port);
});

// initialize WebSocket server (setupWebSocket will attach to the same HTTP server)
try {
  setupWebSocket(server);
  console.log("WebSocket setup called");
} catch (e) {
  console.error("Failed to initialize WebSocket:", e && e.stack ? e.stack : e);
}

// ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
  }
} catch (err) {
  console.error("Failed to ensure uploads directory:", err);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Simple request logger
app.use(function (req, res, next) {
  const now = new Date().toISOString();
  console.log(`[${now}] ${req.method} ${req.url}`);
  next();
});

const cors = require("cors");
app.use(cors());

// Mount API routes
app.use("/api/messages", require("./routes/messages"));
app.use("/api/users", require("./routes/users"));

// (Mental) health checkpoint 
app.get("/api/health", function (req, res) {
  res.json({ status: "ok" });
});

// Prevent favicon 404s
app.get("/favicon.ico", function (req, res) {
  res.status(204).end();
});

// Catch-all 404 handler for APIs and pages
app.use(function (req, res) {
  if (req.path && req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "API route not found: " + req.path });
  }
  res.status(404).send("<!doctype html><html><body><pre>Cannot GET " + req.path + "</pre></body></html>");
});

setTimeout(() => {
  try {
    const routes = [];
    app._router.stack.forEach(function (r) {
      if (r.route && r.route.path) {
        const methods = Object.keys(r.route.methods).join(",").toUpperCase();
        routes.push(`${methods} ${r.route.path}`);
      } else if (r.name === "router" && r.handle && r.handle.stack) {
        r.handle.stack.forEach(function (s) {
          if (s.route && s.route.path) {
            const methods = Object.keys(s.route.methods).join(",").toUpperCase();
            routes.push(`${methods} ${s.route.path}`);
          }
        });
      }
    });
    console.log("Registered routes:\n" + routes.join("\n"));
  } catch (e) {
    console.error("Failed to list routes:", e);
  }
}, 200);