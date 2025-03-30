const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { getTimestamp } = require('./customFunctions.js');

// Create or open the database
const dbPath = path.join(__dirname, 'bot.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Error opening database:', err.message);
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
            console.log(`\n✅ [${getTimestamp()}] Database ready.`);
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

// Get the top 3 most banned, kicked, or timeouted members
function getTop3Members(callback) {
    const sql = `
        SELECT user_id,
               SUM(CASE WHEN action_type = 'ban' THEN 1 ELSE 0 END) AS bans,
               SUM(CASE WHEN action_type = 'kick' THEN 1 ELSE 0 END) AS kicks,
               SUM(CASE WHEN action_type = 'timeout' THEN 1 ELSE 0 END) AS timeouts,
               COUNT(*) as count
        FROM actions
        WHERE action_type IN ('ban', 'kick', 'timeout')
        GROUP BY user_id
        ORDER BY count DESC
            LIMIT 3;
    `;
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('\n❌ Error fetching top members:', err.message);
            callback(err, null);
        } else {
            callback(null, rows);
        }
    });
}

// Get the top 3 users who have kicked, banned, or timed out others the most
function getTop3ActionTakers(callback) {
    const sql = `
        SELECT executor_id,
               SUM(CASE WHEN action_type = 'ban' THEN 1 ELSE 0 END) AS bans,
               SUM(CASE WHEN action_type = 'kick' THEN 1 ELSE 0 END) AS kicks,
               SUM(CASE WHEN action_type = 'timeout' THEN 1 ELSE 0 END) AS timeouts,
               COUNT(*) as count
        FROM actions
        WHERE action_type IN ('ban', 'kick', 'timeout')
        GROUP BY executor_id
        ORDER BY count DESC
            LIMIT 3;
    `;
    db.all(sql, [], (err, rows) => {
        if (err) {
            console.error('\n❌ Error fetching top action takers:', err.message);
            callback(err, null);
        } else {
            const details = rows.map(row => {
                return new Promise((resolve, reject) => {
                    const mostAffectedSql = `
                        SELECT user_id, COUNT(*) as count
                        FROM actions
                        WHERE executor_id = ? AND action_type IN ('ban', 'kick', 'timeout')
                        GROUP BY user_id
                        ORDER BY count DESC
                            LIMIT 1;
                    `;
                    db.get(mostAffectedSql, [row.executor_id], (err, mostAffectedRow) => {
                        if (err) {
                            reject(err);
                        } else {
                            row.mostAffectedUser = mostAffectedRow ? mostAffectedRow.user_id : null;
                            row.mostAffectedCount = mostAffectedRow ? mostAffectedRow.count : 0;
                            resolve(row);
                        }
                    });
                });
            });

            Promise.all(details)
                .then(results => callback(null, results))
                .catch(err => callback(err, null));
        }
    });
}

// Get statistics for a specific user
function getUserStatistics(userId, callback) {
    const sql = `
        WITH main_victim_cte AS (
            SELECT user_id FROM actions WHERE executor_id = ? GROUP BY user_id ORDER BY COUNT(*) DESC LIMIT 1
            )
        SELECT
            SUM(CASE WHEN action_type = 'ban' AND user_id = ? THEN 1 ELSE 0 END) AS bans_received,
            SUM(CASE WHEN action_type = 'kick' AND user_id = ? THEN 1 ELSE 0 END) AS kicks_received,
            SUM(CASE WHEN action_type = 'timeout' AND user_id = ? THEN 1 ELSE 0 END) AS timeouts_received,
            SUM(CASE WHEN action_type = 'ban' AND executor_id = ? THEN 1 ELSE 0 END) AS bans_given,
            SUM(CASE WHEN action_type = 'kick' AND executor_id = ? THEN 1 ELSE 0 END) AS kicks_given,
            SUM(CASE WHEN action_type = 'timeout' AND executor_id = ? THEN 1 ELSE 0 END) AS timeouts_given,
            (SELECT user_id FROM main_victim_cte) AS main_victim,
            (SELECT COUNT(*) FROM actions WHERE executor_id = ? AND user_id = (SELECT user_id FROM main_victim_cte)) AS actions_against_main_victim
        FROM actions
        WHERE action_type IN ('ban', 'kick', 'timeout');
    `;
    db.get(sql, [userId, userId, userId, userId, userId, userId, userId, userId], (err, row) => {
        if (err) {
            console.error('\n❌ Error fetching user statistics:', err.message);
            callback(err, null);
        } else {
            callback(null, row);
        }
    });
}

//Get last 15 actions given an user
function getLast15Actions(userId, callback) {
    const sql = `
        SELECT user_id, action_type, timestamp
        FROM actions
        WHERE executor_id = ?
        ORDER BY timestamp DESC
            LIMIT 15;
    `;
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            console.error('\n❌ Error fetching last 15 actions:', err.message);
            callback(err, null);
        } else {
            callback(null, rows);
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
    getTop3Members,
    getTop3ActionTakers,
    getUserStatistics,
    getLast15Actions,
    closeDatabase
};