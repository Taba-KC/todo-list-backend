const path = require('path');
const Database = require('better-sqlite3');

// The database file lives alongside this module. It is created automatically
// on first run, so no manual setup step is required. DB_PATH can override the
// location (the test suite sets it to ':memory:' for an isolated database).
const dbPath = process.env.DB_PATH || path.join(__dirname, 'todos.db');
const db = new Database(dbPath);

// WAL mode gives better concurrency and durability for a small API like this.
db.pragma('journal_mode = WAL');

// completed is stored as INTEGER (0/1) because SQLite has no native boolean.
// It is converted back to a real boolean when todos are read (see todoModel).
db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    completed   INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    dueDate     TEXT,
    createdAt   TEXT NOT NULL
  )
`);

module.exports = db;
