const express = require("express");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const db = require("../db");
const { generateToken } = require("../jwt-config");
const { authMiddleware } = require("../jwt-config");

const router = express.Router();

console.log("Users route loaded"); // <-- helps confirm route file is required by server

const UPLOADS = path.join(__dirname, "..", "uploads");

// ensure uploads exists
try {
  if (!fs.existsSync(UPLOADS)) {
    fs.mkdirSync(UPLOADS);
  }
} catch (e) {
  console.error("Failed to create uploads dir:", e);
}

// Multer setup for avatars (5MB)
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

// helper: ensure users table has bio and emoji columns
const ensureUserColumns = function () {
  db.all("PRAGMA table_info(users)", [], function (err, rows) {
    if (err) {
      console.error("Failed to read users table info:", err);
      return;
    }
    const cols = (rows || []).map(r => r.name);
    if (!cols.includes("bio")) {
      db.run("ALTER TABLE users ADD COLUMN bio TEXT", [], function (e) {
        if (e) console.error("Failed to add bio column:", e.message);
        else console.log("Added bio column to users table");
      });
    }
    if (!cols.includes("emoji")) {
      db.run("ALTER TABLE users ADD COLUMN emoji TEXT", [], function (e) {
        if (e) console.error("Failed to add emoji column:", e.message);
        else console.log("Added emoji column to users table");
      });
    }
  });
};
ensureUserColumns();

// GET /api/users  -> returns users without passwords
router.get("/", function (req, res) {
  db.all("SELECT id, username, avatarUrl, bio, emoji FROM users ORDER BY id DESC", [], function (err, rows) {
    if (err) {
      console.error("GET /api/users error:", err);
      return res.status(500).json({ error: "Failed to load users" });
    }
    const safe = [];
    for (let i = 0; i < (rows || []).length; i += 1) {
      const u = rows[i];
      safe.push({ id: u.id, username: u.username, avatarUrl: u.avatarUrl || null, bio: u.bio || null, emoji: u.emoji || null });
    }
    res.json(safe);
  });
});

// Register and login (unchanged)...
// POST /api/users/register
router.post("/register", upload.single("avatar"), function (req, res) {
  try {
    const body = req.body || {};
    const username = (body.username || "").toString().trim();
    const password = (body.password || "").toString();

    if (!username) return res.status(400).json({ error: "Username required" });
    if (!password) return res.status(400).json({ error: "Password required" });

    db.get("SELECT id FROM users WHERE username = ?", [username], function (err, row) {
      if (err) {
        console.error("Register query error:", err);
        return res.status(500).json({ error: "Registration failed" });
      }

      if (row) {
        return res.status(400).json({ error: "Username already taken" });
      }

      let avatarUrl = null;
      if (req.file && req.file.filename) {
        avatarUrl = "/uploads/" + req.file.filename;
      }

      db.run(
        "INSERT INTO users (username, password, avatarUrl, bio, emoji) VALUES (?, ?, ?, ?, ?)",
        [username, password, avatarUrl, "", ""],
        function (err) {
          if (err) {
            console.error("Insert user error:", err);
            return res.status(500).json({ error: "Registration failed" });
          }

          const userId = this.lastID;
          const token = generateToken(userId, username);

          res.status(201).json({
            id: userId,
            username: username,
            avatarUrl: avatarUrl || null,
            bio: "",
            emoji: "",
            token: token
          });
        }
      );
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// POST /api/users/login
router.post("/login", function (req, res) {
  const body = req.body || {};
  const username = (body.username || "").toString().trim();
  const password = (body.password || "").toString();

  if (!username || !password) return res.status(400).json({ error: "Username and password required" });

  db.get("SELECT id, username, password, avatarUrl, bio, emoji FROM users WHERE username = ?", [username], function (err, user) {
    if (err) {
      console.error("Login query error:", err);
      return res.status(500).json({ error: "Login failed" });
    }

    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = generateToken(user.id, user.username);

    res.json({
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl || null,
      bio: user.bio || "",
      emoji: user.emoji || "",
      token: token
    });
  });
});

// PUT /api/users/me -> update avatar/bio/emoji for authenticated user
router.put("/me", authMiddleware, upload.single("avatar"), function (req, res) {
  try {
    const userId = (req.user && req.user.id) || null;
    if (!userId) return res.status(401).json({ error: "No user" });

    const isMultipart = req.file || (req.headers["content-type"] && req.headers["content-type"].indexOf("multipart/form-data") !== -1);

    let avatarUrl = null;
    let bio = null;
    let emoji = null;

    if (isMultipart) {
      if (req.file && req.file.filename) {
        avatarUrl = "/uploads/" + req.file.filename;
      }
      bio = typeof req.body.bio === "string" ? req.body.bio : null;
      emoji = typeof req.body.emoji === "string" ? req.body.emoji : null;
    } else {
      const body = req.body || {};
      bio = typeof body.bio === "string" ? body.bio : null;
      emoji = typeof body.emoji === "string" ? body.emoji : null;
    }

    // Build update statement dynamically
    const updates = [];
    const params = [];
    if (avatarUrl !== null) { updates.push("avatarUrl = ?"); params.push(avatarUrl); }
    if (bio !== null) { updates.push("bio = ?"); params.push(bio); }
    if (emoji !== null) { updates.push("emoji = ?"); params.push(emoji); }

    if (updates.length === 0) {
      db.get("SELECT id, username, avatarUrl, bio, emoji FROM users WHERE id = ?", [userId], function (err, row) {
        if (err) return res.status(500).json({ error: "Failed to fetch user" });
        if (!row) return res.status(404).json({ error: "User not found" });
        return res.json({ id: row.id, username: row.username, avatarUrl: row.avatarUrl || null, bio: row.bio || "", emoji: row.emoji || "" });
      });
      return;
    }

    params.push(userId);
    const sql = "UPDATE users SET " + updates.join(", ") + " WHERE id = ?";
    db.run(sql, params, function (err) {
      if (err) {
        console.error("Failed to update user:", err);
        return res.status(500).json({ error: "Failed to update user", detail: err.message });
      }

      db.get("SELECT id, username, avatarUrl, bio, emoji FROM users WHERE id = ?", [userId], function (err2, row2) {
        if (err2) return res.status(500).json({ error: "Failed to fetch user" });
        if (!row2) return res.status(404).json({ error: "User not found" });
        res.json({ id: row2.id, username: row2.username, avatarUrl: row2.avatarUrl || null, bio: row2.bio || "", emoji: row2.emoji || "" });
      });
    });
  } catch (err) {
    console.error("PUT /api/users/me error:", err);
    res.status(500).json({ error: "Failed to update user", detail: err && err.message });
  }
});

module.exports = router;