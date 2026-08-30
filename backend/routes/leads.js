const express = require('express');
const { getDb, getLastInsertRowid, saveDatabase } = require('../database');
const authenticate = require('../middleware/auth');

const router = express.Router();

// Вспомогательная функция для получения лидов пользователя
function getLeadsByUser(userId) {
    const db = getDb();
    try {
        const result = db.exec('SELECT * FROM leads WHERE user_id = ? ORDER BY created_at DESC', [userId]);
        if (result && result.length > 0) {
            return result[0].values.map(row => ({
                id: row[0],
                name: row[1],
                phone: row[2],
                company: row[3],
                status: row[4],
                reminder_date: row[5],
                comment: row[6],
                user_id: row[7],
                created_at: row[8],
                updated_at: row[9]
            }));
        }
    } catch (error) {
        console.error('Error in getLeadsByUser:', error);
    }
    return [];
}

// Новая функция для поиска лидов по имени
function searchLeadsByName(userId, searchQuery) {
    const db = getDb();
    try {
        // Используем LIKE для поиска по части имени (регистронезависимый поиск)
        const result = db.exec(
            'SELECT * FROM leads WHERE user_id = ? AND LOWER(name) LIKE LOWER(?) ORDER BY created_at DESC',
            [userId, `%${searchQuery}%`]
        );
        if (result && result.length > 0) {
            return result[0].values.map(row => ({
                id: row[0],
                name: row[1],
                phone: row[2],
                company: row[3],
                status: row[4],
                reminder_date: row[5],
                comment: row[6],
                user_id: row[7],
                created_at: row[8],
                updated_at: row[9]
            }));
        }
    } catch (error) {
        console.error('Error in searchLeadsByName:', error);
    }
    return [];
}

// Вспомогательная функция для получения одного лида
function getLeadById(id, userId) {
    const db = getDb();
    try {
        const result = db.exec('SELECT * FROM leads WHERE id = ? AND user_id = ?', [id, userId]);
        if (result && result.length > 0 && result[0].values.length > 0) {
            const row = result[0].values[0];
            return {
                id: row[0],
                name: row[1],
                phone: row[2],
                company: row[3],
                status: row[4],
                reminder_date: row[5],
                comment: row[6],
                user_id: row[7],
                created_at: row[8],
                updated_at: row[9]
            };
        }
    } catch (error) {
        console.error('Error in getLeadById:', error);
    }
    return null;
}

// Получить все лиды пользователя
router.get('/', authenticate, (req, res) => {
    try {
        const leads = getLeadsByUser(req.userId);
        res.json(leads);
    } catch (error) {
        console.error('GET /leads error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// НОВЫЙ ЭНДПОИНТ: Поиск лидов по имени
router.get('/search', authenticate, (req, res) => {
    try {
        const query = req.query.q || '';
        
        // Если запрос пустой, возвращаем все лиды
        if (!query.trim()) {
            const leads = getLeadsByUser(req.userId);
            return res.json(leads);
        }
        
        // Иначе ищем по имени
        const leads = searchLeadsByName(req.userId, query.trim());
        res.json(leads);
    } catch (error) {
        console.error('GET /leads/search error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Получить один лид
router.get('/:id', authenticate, (req, res) => {
    try {
        const lead = getLeadById(parseInt(req.params.id), req.userId);
        
        if (!lead) {
            return res.status(404).json({ error: 'Лид не найден' });
        }
        res.json(lead);
    } catch (error) {
        console.error('GET /leads/:id error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Создать лид
router.post('/', authenticate, (req, res) => {
    const { name, phone, company, status, reminderDate, comment } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Имя клиента обязательно' });
    }

    try {
        const db = getDb();
        
        db.run(
            `INSERT INTO leads (name, phone, company, status, reminder_date, comment, user_id)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                name,
                phone || null,
                company || null,
                status || 'Новый',
                reminderDate || null,
                comment || null,
                req.userId
            ]
        );
        
        const leadId = getLastInsertRowid();
        saveDatabase();
        
        const lead = getLeadById(leadId, req.userId);
        res.status(201).json(lead);
    } catch (error) {
        console.error('POST /leads error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Обновить лид
router.put('/:id', authenticate, (req, res) => {
    const { name, phone, company, status, reminderDate, comment } = req.body;
    const leadId = parseInt(req.params.id);

    try {
        const existing = getLeadById(leadId, req.userId);
        
        if (!existing) {
            return res.status(404).json({ error: 'Лид не найден' });
        }

        const db = getDb();
        db.run(
            `UPDATE leads 
             SET name = ?, phone = ?, company = ?, status = ?, 
                 reminder_date = ?, comment = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND user_id = ?`,
            [
                name || existing.name,
                phone !== undefined ? phone : existing.phone,
                company !== undefined ? company : existing.company,
                status || existing.status,
                reminderDate !== undefined ? reminderDate : existing.reminder_date,
                comment !== undefined ? comment : existing.comment,
                leadId,
                req.userId
            ]
        );
        
        saveDatabase();
        
        const updatedLead = getLeadById(leadId, req.userId);
        res.json(updatedLead);
    } catch (error) {
        console.error('PUT /leads/:id error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Удалить лид
router.delete('/:id', authenticate, (req, res) => {
    try {
        const existing = getLeadById(parseInt(req.params.id), req.userId);
        
        if (!existing) {
            return res.status(404).json({ error: 'Лид не найден' });
        }

        const db = getDb();
        db.run('DELETE FROM leads WHERE id = ? AND user_id = ?', [parseInt(req.params.id), req.userId]);
        saveDatabase();
        
        res.json({ message: 'Лид удален' });
    } catch (error) {
        console.error('DELETE /leads/:id error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;