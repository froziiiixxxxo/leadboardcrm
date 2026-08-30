const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb, getLastInsertRowid, saveDatabase } = require('../database');

const router = express.Router();

// Вспомогательная функция для получения пользователя по username
function getUserByUsername(username) {
    const db = getDb();
    try {
        // Используем exec с параметрами
        const result = db.exec('SELECT * FROM users WHERE username = ?', [username]);
        if (result && result.length > 0 && result[0].values.length > 0) {
            const row = result[0].values[0];
            return {
                id: row[0],
                name: row[1],
                username: row[2],
                password: row[3],
                created_at: row[4]
            };
        }
    } catch (error) {
        console.error('Error in getUserByUsername:', error);
    }
    return null;
}

// Вспомогательная функция для получения пользователя по ID
function getUserById(id) {
    const db = getDb();
    try {
        const result = db.exec('SELECT * FROM users WHERE id = ?', [id]);
        if (result && result.length > 0 && result[0].values.length > 0) {
            const row = result[0].values[0];
            return {
                id: row[0],
                name: row[1],
                username: row[2],
                password: row[3],
                created_at: row[4]
            };
        }
    } catch (error) {
        console.error('Error in getUserById:', error);
    }
    return null;
}

// Регистрация
router.post('/register', async (req, res) => {
    console.log('Registration request received:', req.body);
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
        return res.status(400).json({ error: 'Все поля обязательны' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const db = getDb();
        
        // Проверяем, существует ли пользователь
        const existing = getUserByUsername(username);
        if (existing) {
            return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
        }
        
        // Вставляем нового пользователя
        db.run(
            'INSERT INTO users (name, username, password) VALUES (?, ?, ?)',
            [name, username, hashedPassword]
        );
        
        const userId = getLastInsertRowid();
        saveDatabase();
        
        console.log('User registered successfully:', { id: userId, name, username });
        
        const token = jwt.sign(
            { userId },
            process.env.JWT_SECRET || 'default_secret_key_change_me',
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: userId,
                name,
                username
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

// Вход
router.post('/login', async (req, res) => {
    console.log('Login request received:', req.body);
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Все поля обязательны' });
    }

    try {
        const user = getUserByUsername(username);

        if (!user) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET || 'default_secret_key_change_me',
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                username: user.username
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Проверка токена
router.get('/verify', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret_key_change_me');
        const user = getUserById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({ error: 'Пользователь не найден' });
        }
        res.json({ 
            user: {
                id: user.id,
                name: user.name,
                username: user.username
            }
        });
    } catch (error) {
        console.error('Verify error:', error);
        res.status(401).json({ error: 'Неверный токен' });
    }
});

module.exports = router;