const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import controllers
const { verifyToken } = require('./controllers/authController');

// Public routes - tidak perlu authentication
app.use('/api/auth', require('./routes/auth'));

// Health check (public)
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Teacher Monitoring API is running',
        database: 'MySQL',
        timestamp: new Date().toISOString()
    });
});

// ✅ TAMBAHKAN PUBLIC ENDPOINTS UNTUK DASHBOARD - TIDAK PERLU AUTH
const db = require('./config/database');

// Public endpoint untuk mendapatkan attendance hari ini
app.get('/api/public/attendance/today', async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        console.log('📊 Public request for today attendance:', today);
        
        const query = `
            SELECT 
                a.*, 
                t.name as teacher_name, 
                t.subject as teacher_subject,
                t.class as teacher_class
            FROM attendance a 
            JOIN teachers t ON a.teacher_id = t.id 
            WHERE a.date = ?
            ORDER BY t.class, a.check_in_time DESC
        `;
        
        const [attendance] = await db.execute(query, [today]);
        
        console.log('✅ Public attendance data found:', attendance.length, 'records');
        
        res.json({ 
            success: true,
            attendance: attendance 
        });
        
    } catch (error) {
        console.error('❌ Error in public attendance:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message 
        });
    }
});

// Public endpoint untuk mendapatkan semua teachers
app.get('/api/public/teachers', async (req, res) => {
    try {
        console.log('👨‍🏫 Public request for teachers');
        
        const [teachers] = await db.execute('SELECT * FROM teachers ORDER BY class, name');
        
        console.log('✅ Public teachers data found:', teachers.length, 'teachers');
        
        res.json({ 
            success: true,
            teachers: teachers 
        });
        
    } catch (error) {
        console.error('❌ Error in public teachers:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message 
        });
    }
});

// Public endpoint untuk mendapatkan statistik
app.get('/api/public/stats', async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        
        console.log('📈 Public request for stats');
        
        // Get total teachers
        const [teachers] = await db.execute('SELECT COUNT(*) as total FROM teachers');
        const totalTeachers = teachers[0].total;
        
        // Get today's attendance stats
        const [attendance] = await db.execute(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as present
            FROM attendance 
            WHERE date = ?
        `, [today]);
        
        const present = attendance[0].present || 0;
        const percentage = totalTeachers > 0 ? Math.round((present / totalTeachers) * 100) : 0;
        
        const stats = {
            totalTeachers,
            presentToday: present,
            percentage: percentage,
            absentToday: totalTeachers - present
        };
        
        console.log('✅ Public stats:', stats);
        
        res.json({
            success: true,
            stats: stats
        });
        
    } catch (error) {
        console.error('❌ Error in public stats:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message 
        });
    }
});

// Public endpoint untuk mendapatkan data per kelas
app.get('/api/public/attendance/class/:className', async (req, res) => {
    try {
        const { className } = req.params;
        const today = new Date().toISOString().split('T')[0];
        
        console.log('🏫 Public request for class:', className);
        
        const query = `
            SELECT 
                a.*, 
                t.name as teacher_name, 
                t.subject as teacher_subject,
                t.class as teacher_class
            FROM attendance a 
            JOIN teachers t ON a.teacher_id = t.id 
            WHERE a.date = ? AND t.class = ?
            ORDER BY a.check_in_time DESC
        `;
        
        const [attendance] = await db.execute(query, [today, className]);
        
        console.log('✅ Class attendance data found:', attendance.length, 'records for', className);
        
        res.json({ 
            success: true,
            class: className,
            attendance: attendance 
        });
        
    } catch (error) {
        console.error('❌ Error in public class attendance:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message 
        });
    }
});

// Protected routes - require authentication
app.use('/api/teachers', verifyToken, require('./routes/teachers'));
app.use('/api/attendance', verifyToken, require('./routes/attendance'));

// Root endpoint (public)
app.get('/', (req, res) => {
    res.json({
        message: 'Teacher Monitoring System API',
        version: '1.0.0',
        database: 'MySQL',
        authentication: 'JWT Token',
        endpoints: {
            public: {
                health: 'GET /api/health',
                attendance_today: 'GET /api/public/attendance/today',
                teachers: 'GET /api/public/teachers',
                stats: 'GET /api/public/stats',
                class_attendance: 'GET /api/public/attendance/class/:className'
            },
            auth: {
                login: 'POST /api/auth/login',
                check: 'GET /api/auth/check'
            },
            protected: {
                teachers: 'GET/POST /api/teachers',
                attendance: 'GET/POST /api/attendance'
            }
        }
    });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
    try {
        // Test database connection
        await testConnection();
        
        app.listen(PORT, () => {
            console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
            console.log(`📊 Database: MySQL`);
            console.log(`🔐 Authentication: JWT Enabled`);
            console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`\n📋 API Endpoints:`);
            console.log(`   PUBLIC ROUTES (No Auth):`);
            console.log(`     Dashboard: http://localhost:${PORT}/api/public/attendance/today`);
            console.log(`     Teachers:  http://localhost:${PORT}/api/public/teachers`);
            console.log(`     Stats:     http://localhost:${PORT}/api/public/stats`);
            console.log(`   AUTH ROUTES:`);
            console.log(`     Login:     http://localhost:${PORT}/api/auth/login`);
            console.log(`     Teachers:  http://localhost:${PORT}/api/teachers`);
            console.log(`     Attendance: http://localhost:${PORT}/api/attendance`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();

module.exports = app;