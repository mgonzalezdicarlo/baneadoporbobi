const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create or open the database
const dbPath = path.join(__dirname, 'bot.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
    }
});

// Create the actions table
function createTables() {
    db.run(`CREATE TABLE IF NOT EXISTS actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    action_type TEXT NOT NULL, -- 'ban', 'kick', 'timeout'
    executor_id TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
        if (err) {
            console.error('\n❌ Error creating table:', err.message);
        } else {
            console.log('\n✅ Table created or already exists.');
        }
    });
}

// Insert an action into the database
function insertAction(user_id, action_type, executor_id) {
    const sql = `INSERT INTO actions (user_id, action_type, executor_id) VALUES (?, ?, ?)`;
    db.run(sql, [user_id, action_type, executor_id], (err) => {
        if (err) {
            console.error('\n❌ Error inserting action:', err.message);
        } else {
            console.log('📁 Action added to the database.');
        }
    });
}

// Close the database connection (useful for cleanup)
function closeDatabase() {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
    });
}

// Export functions
module.exports = {
    createTables,
    insertAction,
    closeDatabase
};