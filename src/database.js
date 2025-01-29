const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Ensure the database file is in the correct location
const dbPath = path.resolve(__dirname, '../database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Could not connect to database:', err.message);
    } else {
        console.log('✅ Connected to SQLite database.');
    }
});

// Wait for the database to be ready before running queries
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS kick_logs (
                                                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                                                 user_id TEXT NOT NULL,
                                                 username TEXT NOT NULL,
                                                 kicked_by TEXT NOT NULL,
                                                 kicked_at TEXT NOT NULL
        );
    `, (err) => {
        if (err) {
            console.error('❌ Error creating table:', err.message);
        } else {
            console.log('✅ kick_logs table is ready.');
        }
    });
});

module.exports = db;
