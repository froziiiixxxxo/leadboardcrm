const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

// Используем временную директорию или текущую
const dbPath = process.env.DB_PATH || path.join(__dirname, 'crm.db');
let db = null;

// Функция для сохранения базы данных
function saveDatabase() {
    if (db) {
        try {
            const data = db.export();
            const buffer = Buffer.from(data);
            fs.writeFileSync(dbPath, buffer);
            console.log('💾 Database saved');
        } catch (error) {
            console.error('❌ Error saving database:', error);
        }
    }
}

// ... остальной код без изменений

// Функция для инициализации базы данных
async function initDatabase() {
    const SQL = await initSqlJs();
    
    let dbData = null;
    if (fs.existsSync(dbPath)) {
        const fileBuffer = fs.readFileSync(dbPath);
        dbData = new Uint8Array(fileBuffer);
    }
    
    db = new SQL.Database(dbData);
    
    // Создаем таблицы
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    db.run(`
        CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT,
            company TEXT,
            status TEXT DEFAULT 'Новый',
            reminder_date TEXT,
            comment TEXT,
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);
    
    saveDatabase();
    
    console.log('✅ Database initialized');
    return db;
}

// Функция для получения последнего ID
function getLastInsertRowid() {
    const result = db.exec('SELECT last_insert_rowid()');
    if (result && result.length > 0 && result[0].values.length > 0) {
        return result[0].values[0][0];
    }
    return null;
}

function getDb() {
    return db;
}

module.exports = { 
    initDatabase, 
    getDb,
    saveDatabase,
    getLastInsertRowid
};