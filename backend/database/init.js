const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../../database.db');

// Initialize database
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initializeTables();
    }
});

// Create all tables
function initializeTables() {
    // Users table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            storage_limit INTEGER DEFAULT 10737418240,
            storage_used INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login DATETIME,
            is_active BOOLEAN DEFAULT 1
        )
    `, (err) => {
        if (err) console.error('Error creating users table:', err.message);
        else console.log('Users table created or already exists');
    });

    // Files table
    db.run(`
        CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            original_name TEXT NOT NULL,
            file_path TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            mime_type TEXT,
            folder_id INTEGER,
            is_folder BOOLEAN DEFAULT 0,
            parent_id INTEGER,
            download_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (parent_id) REFERENCES files(id)
        )
    `, (err) => {
        if (err) console.error('Error creating files table:', err.message);
        else console.log('Files table created or already exists');
    });

    // Activity logs table
    db.run(`
        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            action TEXT NOT NULL,
            details TEXT,
            ip_address TEXT,
            user_agent TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `, (err) => {
        if (err) console.error('Error creating activity_logs table:', err.message);
        else console.log('Activity logs table created or already exists');
    });

    // Backups table
    db.run(`
        CREATE TABLE IF NOT EXISTS backups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            file_path TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            created_by INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'completed',
            FOREIGN KEY (created_by) REFERENCES users(id)
        )
    `, (err) => {
        if (err) console.error('Error creating backups table:', err.message);
        else console.log('Backups table created or already exists');
    });

    // Settings table
    db.run(`
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            key TEXT NOT NULL,
            value TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(user_id, key)
        )
    `, (err) => {
        if (err) console.error('Error creating settings table:', err.message);
        else console.log('Settings table created or already exists');
    });

    // Shared files table
    db.run(`
        CREATE TABLE IF NOT EXISTS shared_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            file_id INTEGER NOT NULL,
            shared_by INTEGER NOT NULL,
            shared_with INTEGER,
            share_token TEXT UNIQUE,
            expires_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (file_id) REFERENCES files(id),
            FOREIGN KEY (shared_by) REFERENCES users(id),
            FOREIGN KEY (shared_with) REFERENCES users(id)
        )
    `, (err) => {
        if (err) console.error('Error creating shared_files table:', err.message);
        else console.log('Shared files table created or already exists');
    });

    // Create indexes for better performance
    createIndexes();
    
    // Create default admin user
    setTimeout(createDefaultAdmin, 1000);
}

function createIndexes() {
    db.run('CREATE INDEX IF NOT EXISTS idx_files_user_id ON files(user_id)', (err) => {
        if (err) console.error('Error creating index:', err.message);
    });
    
    db.run('CREATE INDEX IF NOT EXISTS idx_files_parent_id ON files(parent_id)', (err) => {
        if (err) console.error('Error creating index:', err.message);
    });
    
    db.run('CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id)', (err) => {
        if (err) console.error('Error creating index:', err.message);
    });
    
    db.run('CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at)', (err) => {
        if (err) console.error('Error creating index:', err.message);
    });
}

function createDefaultAdmin() {
    const defaultPassword = 'admin123';
    bcrypt.hash(defaultPassword, 10, (err, hash) => {
        if (err) {
            console.error('Error hashing password:', err.message);
            return;
        }
        
        db.run(`
            INSERT OR IGNORE INTO users (username, email, password, role, storage_limit)
            VALUES (?, ?, ?, ?, ?)
        `, ['admin', 'admin@portablecloud.local', hash, 'admin', 107374182400], (err) => {
            if (err) {
                console.error('Error creating default admin:', err.message);
            } else {
                console.log('Default admin user created (username: admin, password: admin123)');
            }
        });
    });
}

// Close database connection
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed');
        }
        process.exit(0);
    });
});

module.exports = db;
