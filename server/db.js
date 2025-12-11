const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "messages.db");

const db = new sqlite3.Database(dbPath, function (err) {
  if (err) {
    console.error("Error opening database:", err);
  } else {
    console.log("Connected to SQLite database at", dbPath);
    initializeTables();
  }
});

const initializeTables = function () {
  // Users table
  db.run(
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      avatarUrl TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    function (err) {
      if (err) console.error("Error creating users table:", err);
      else console.log("Users table ready");
      // ensure bio/emoji columns exist
      db.all("PRAGMA table_info(users)", [], function (err2, rows) {
        if (err2) {
          console.error("Failed to read users table info:", err2);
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
    }
  );

  // Messages table with isRead field
  db.run(
    `CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      authorId INTEGER NOT NULL,
      authorName TEXT NOT NULL,
      recipient TEXT NOT NULL,
      content TEXT NOT NULL,
      imageUrl TEXT,
      isRead INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      editedAt DATETIME,
      FOREIGN KEY (authorId) REFERENCES users(id)
    )`,
    function (err) {
      if (err) console.error("Error creating messages table:", err);
      else console.log("Messages table ready");
    }
  );
};

module.exports = db;