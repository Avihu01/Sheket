const express = require("express");
const db = require("../db");
const { authMiddleware } = require("../jwt-config");
const multer = require("multer");
const path = require("path");

const router = express.Router();
const UPLOADS = path.join(__dirname, "..", "uploads");

// simple multer for message image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOADS);
  },
  filename: function (req, file, cb) {
    const safe = Date.now() + "-" + Math.floor(Math.random() * 10000) + "-" + file.originalname.replace(/\s+/g, "_");
    cb(null, safe);
  }
});
const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } });

// helper to broadcast via websocket helper (if present)
function broadcastMessage(obj) {
  try {
    const ws = require("../websocket");
    if (ws && typeof ws.broadcast === "function") ws.broadcast(obj);
  } catch (e) { /* ignore if websocket module not present */ }
}

// GET messages for conversation
router.get("/", authMiddleware, function (req, res) {
  const me = req.query.me;
  const peer = req.query.peer;
  if (!me || !peer) return res.status(400).json({ error: "Missing me/peer" });

  db.all(
    "SELECT id, authorId, authorName AS author, recipient, content AS text, imageUrl, editedAt AS edited, createdAt AS timestamp FROM messages WHERE (authorName = ? AND recipient = ?) OR (authorName = ? AND recipient = ?) ORDER BY id DESC",
    [me, peer, peer, me],
    function (err, rows) {
      if (err) {
        console.error("GET /api/messages error:", err);
        return res.status(500).json({ error: "Failed to load messages" });
      }
      res.json(rows || []);
    }
  );
});

// POST create message (with optional image!)
router.post("/", authMiddleware, upload.single("image"), function (req, res) {
  try {
    const authorId = req.user.id;
    const authorName = req.user.username;
    const recipient = (req.body.recipient || "").toString();
    const text = (req.body.text || "").toString();
    let imageUrl = null;
    if (req.file && req.file.filename) imageUrl = "/uploads/" + req.file.filename;

    if (!recipient) return res.status(400).json({ error: "Missing recipient" });

    db.run(
      "INSERT INTO messages (authorId, authorName, recipient, content, imageUrl) VALUES (?, ?, ?, ?, ?)",
      [authorId, authorName, recipient, text, imageUrl],
      function (err) {
        if (err) {
          console.error("Failed to insert message:", err);
          return res.status(500).json({ error: "Failed to create message" });
        }
        const createdId = this.lastID;
        db.get("SELECT id, authorId, authorName AS author, recipient, content AS text, imageUrl, editedAt AS edited, createdAt AS timestamp FROM messages WHERE id = ?", [createdId], function (err2, row) {
          if (err2) {
            return res.status(500).json({ error: "Failed to fetch created message" });
          }
          // broadcast to connected WS clients (if any)
          broadcastMessage({ type: "message", message: row });
          res.status(201).json(row);
        });
      }
    );
  } catch (err) {
    console.error("POST /api/messages error:", err);
    res.status(500).json({ error: "Failed to create message" });
  }
});

// PUT update a message (edit text) - only author may edit
router.put("/:id", authMiddleware, function (req, res) {
  const id = req.params.id;
  const newText = (req.body.text || "").toString();
  const user = req.user;

  if (!newText) return res.status(400).json({ error: "No text provided" });

  // Fetch message to check ownership
  db.get("SELECT id, authorId, authorName FROM messages WHERE id = ?", [id], function (err, row) {
    if (err) {
      console.error("Failed to query message:", err);
      return res.status(500).json({ error: "Failed to edit message" });
    }
    if (!row) return res.status(404).json({ error: "Message not found" });

    // allow edit only by the original author (match by user id or username)
    const allowed = (user && (String(user.id) === String(row.authorId) || user.username === row.authorName));
    if (!allowed) {
      return res.status(403).json({ error: "Not allowed to edit this message" });
    }

    const now = new Date().toISOString();
    db.run("UPDATE messages SET content = ?, editedAt = ? WHERE id = ?", [newText, now, id], function (upErr) {
      if (upErr) {
        console.error("Failed to update message:", upErr);
        return res.status(500).json({ error: "Failed to update message" });
      }
      db.get("SELECT id, authorId, authorName AS author, recipient, content AS text, imageUrl, editedAt AS edited, createdAt AS timestamp FROM messages WHERE id = ?", [id], function (err2, updated) {
        if (err2) {
          console.error("Failed to fetch updated message:", err2);
          return res.status(500).json({ error: "Failed to fetch updated message" });
        }
        // broadcast update
        broadcastMessage({ type: "messageUpdated", message: updated });
        res.json(updated);
      });
    });
  });
});

// DELETE single message (existing)
router.delete("/:id", authMiddleware, function (req, res) {
  const id = req.params.id;
  db.run("DELETE FROM messages WHERE id = ?", [id], function (err) {
    if (err) return res.status(500).json({ error: "Failed to delete message" });
    // broadcast deletion
    broadcastMessage({ type: "messageDeleted", id: Number(id) });
    res.json({ ok: true });
  });
});



module.exports = router;