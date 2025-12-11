
// Use this script to clean up self-messages from the database. 

// ALTERNATIVELY: 
// you could just go to Sheket/server and physically delete messages.db and the uploads/ folder to start fresh.

//  #!/usr/bin/env node
/** 
 * Usage:
 *   node server/scripts/clean-self-messages.js <username>
 *
 * Deletes messages where authorName = recipient = <username>
 * Removes referenced image files from server/uploads/.
 *
 * IMPORTANT: Backup your DB and uploads/ directory before running.
 */

const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

if (process.argv.length < 3) {
  console.error("Usage: node clean-self-messages.js <username>");
  process.exit(1);
}

const username = process.argv[2];
const dbPath = path.join(__dirname, "..", "messages.db");
const uploadsDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(dbPath)) {
  console.error("Database not found at", dbPath);
  process.exit(1);
}

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE, (err) => {
  if (err) {
    console.error("Failed to open DB:", err.message);
    process.exit(1);
  }
});

function normalizeImagePath(imageUrl) {
  if (!imageUrl) return null;
  // stored as "/uploads/filename" or "uploads/filename"
  let rel = imageUrl.replace(/^\/+/, "");
  return path.join(__dirname, "..", rel);
}

db.serialize(() => {
  db.all(
    "SELECT id, imageUrl FROM messages WHERE authorName = ? AND recipient = ?",
    [username, username],
    (err, rows) => {
      if (err) {
        console.error("Failed to query messages:", err);
        db.close();
        process.exit(1);
      }

      if (!rows || rows.length === 0) {
        console.log("No self-messages found for user:", username);
        db.close();
        process.exit(0);
      }

      console.log(`Found ${rows.length} message(s) from "${username}" to themselves. Preparing to delete...`);

      // collect ids and attempt to delete image files
      const ids = [];
      let filesDeleted = 0;
      let filesMissing = 0;

      rows.forEach((r) => {
        ids.push(r.id);
        if (r.imageUrl) {
          const filePath = normalizeImagePath(r.imageUrl);
          try {
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
              filesDeleted += 1;
              console.log("Deleted file:", filePath);
            } else {
              filesMissing += 1;
              console.warn("Image file missing (skipping):", filePath);
            }
          } catch (e) {
            console.error("Failed to delete file:", filePath, e.message);
          }
        }
      });

      // Delete DB rows in a single statement
      const placeholders = ids.map(() => "?").join(", ");
      const sql = `DELETE FROM messages WHERE id IN (${placeholders})`;
      db.run(sql, ids, function (delErr) {
        if (delErr) {
          console.error("Failed to delete messages:", delErr.message);
        } else {
          console.log(`Deleted ${this.changes} message row(s) from the database.`);
          console.log(`Image files removed: ${filesDeleted}, missing: ${filesMissing}`);
        }
        db.close();
      });
    }
  );
});