const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Инициализируем базу данных перед запуском сервера
const { initDatabase } = require('./database');

async function startServer() {
    try {
        await initDatabase();
        console.log('✅ Database ready');
        
        // Routes
        const authRoutes = require('./routes/auth');
        const leadsRoutes = require('./routes/leads');
        
        app.use('/api/auth', authRoutes);
        app.use('/api/leads', leadsRoutes);
        
        // Serve frontend - ВАЖНО: это должно быть после всех API маршрутов
        app.use(express.static(path.join(__dirname, '../frontend')));
        
        // Для всех остальных запросов отдаем index.html (SPA)
        app.get('*', (req, res) => {
            res.sendFile(path.join(__dirname, '../frontend/index.html'));
        });
        
        // Тестовый эндпоинт для проверки
        app.get('/api/health', (req, res) => {
            res.json({ status: 'ok', timestamp: new Date().toISOString() });
        });
        
        const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:3000`);
});
    } catch (error) {
        console.error('❌ Failed to initialize database:', error);
        process.exit(1);
    }
}

startServer();