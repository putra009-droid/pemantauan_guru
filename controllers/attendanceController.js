const db = require('../config/database');
const { validationResult } = require('express-validator');

// Helper function to validate date format
function isValidDate(dateString) {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateString.match(regex)) return false;
    
    const date = new Date(dateString);
    const timestamp = date.getTime();
    
    if (typeof timestamp !== 'number' || Number.isNaN(timestamp)) {
        return false;
    }
    
    return date.toISOString().startsWith(dateString);
}

// GET attendance by date
const getAttendanceByDate = async (req, res) => {
    try {
        const { date, kelas } = req.query;
        const userKelas = req.user?.kelas;
        
        if (!date) {
            return res.status(400).json({ error: 'Date parameter is required' });
        }

        console.log('Fetching attendance for date:', date, kelas ? `Class: ${kelas}` : 'All classes');
        
        if (!isValidDate(date)) {
            return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
        }

        let query = `
            SELECT a.*, t.name as teacher_name, t.subject as teacher_subject, t.class as teacher_class 
            FROM attendance a 
            JOIN teachers t ON a.teacher_id = t.id 
            WHERE a.date = ?
        `;
        let params = [date];

        // Jika user adalah ketua kelas, hanya tampilkan attendance untuk kelasnya
        if (req.user && req.user.role === 'ketua_kelas' && req.user.kelas !== 'ALL') {
            query += ' AND t.class = ?';
            params.push(req.user.kelas);
        } else if (kelas) {
            query += ' AND t.class = ?';
            params.push(kelas);
        }

        query += ' ORDER BY t.class, a.check_in_time DESC';

        const [attendance] = await db.execute(query, params);

        console.log('Attendance found:', attendance.length);
        res.json(attendance || []);
        
    } catch (error) {
        console.error('Error fetching attendance:', error);
        res.json([]);
    }
};

// CREATE attendance
const createAttendance = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { teacher_id, date, status, check_in_time, notes } = req.body;
        
        // Jika user adalah ketua kelas, validasi bahwa guru tersebut ada di kelasnya
        if (req.user && req.user.role === 'ketua_kelas' && req.user.kelas !== 'ALL') {
            const [teacher] = await db.execute(
                'SELECT class FROM teachers WHERE id = ?',
                [teacher_id]
            );
            
            if (teacher.length === 0 || teacher[0].class !== req.user.kelas) {
                return res.status(403).json({ error: 'Anda hanya bisa input kehadiran untuk guru di kelas Anda' });
            }
        }

        console.log('Checking existing attendance...');
        const [existing] = await db.execute(
            'SELECT id FROM attendance WHERE teacher_id = ? AND date = ?',
            [teacher_id, date]
        );
        
        if (existing.length > 0) {
            console.log('Updating existing attendance...');
            await db.execute(
                'UPDATE attendance SET status = ?, check_in_time = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE teacher_id = ? AND date = ?',
                [status, check_in_time, notes, teacher_id, date]
            );
        } else {
            console.log('Inserting new attendance...');
            await db.execute(
                'INSERT INTO attendance (teacher_id, date, status, check_in_time, notes) VALUES (?, ?, ?, ?, ?)',
                [teacher_id, date, status, check_in_time, notes]
            );
        }

        console.log('Fetching updated attendance...');
        const [attendance] = await db.execute(
            'SELECT a.*, t.name as teacher_name, t.subject as teacher_subject, t.class as teacher_class FROM attendance a JOIN teachers t ON a.teacher_id = t.id WHERE a.teacher_id = ? AND a.date = ?',
            [teacher_id, date]
        );

        res.json({ 
            message: 'Success', 
            attendance: attendance[0] || {} 
        });
    } catch (error) {
        console.error('Error creating attendance:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

// GET today's attendance for specific class - FOR CLIENT MOBILE
const getTodayAttendanceByClass = async (req, res) => {
    try {
        const userClass = req.query.class;
        
        console.log('📥 Request for class:', userClass);
        
        if (!userClass) {
            return res.status(400).json({ error: 'Class parameter required' });
        }

        const today = new Date().toISOString().split('T')[0];
        console.log('📅 Today:', today);

        // Query yang sesuai dengan struktur database Anda
        const query = `
            SELECT 
                a.*, 
                t.name as teacher_name, 
                t.subject as teacher_subject,
                t.class as teacher_class,
                a.date as created_at,
                a.notes,
                a.status,
                '' as late_reason,
                '' as absence_reason
            FROM attendance a 
            JOIN teachers t ON a.teacher_id = t.id 
            WHERE a.date = ? AND t.class = ?
            ORDER BY a.check_in_time DESC
        `;
        
        const params = [today, userClass];
        console.log('🔍 Executing query with params:', params);

        const [attendance] = await db.execute(query, params);

        // Format data untuk client mobile
        const formattedAttendance = attendance.map(item => ({
            teacher_name: item.teacher_name,
            subject: item.teacher_subject,
            status: item.status,
            created_at: item.created_at,
            notes: item.notes || '',
            late_reason: item.late_reason || '',
            absence_reason: item.absence_reason || '',
            class: item.teacher_class
        }));

        console.log('✅ Data found:', formattedAttendance.length, 'records for class', userClass);
        
        res.json({ 
            success: true,
            attendance: formattedAttendance 
        });
        
    } catch (error) {
        console.error('❌ Database error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Database error: ' + error.message 
        });
    }
};

// CREATE attendance for client mobile (FIXED VERSION)
const createAttendanceMobile = async (req, res) => {
    try {
        const { teacher_name, subject, status, notes, class: userClass } = req.body;
        
        console.log('📱 Mobile attendance submission:', { teacher_name, subject, status, userClass });

        if (!teacher_name || !subject || !status || !userClass) {
            return res.status(400).json({ 
                success: false,
                error: 'Semua field wajib diisi' 
            });
        }

        const today = new Date().toISOString().split('T')[0];
        const currentTime = new Date().toTimeString().split(' ')[0];

        // Cari teacher berdasarkan nama dan kelas (tanpa email)
        const [existingTeacher] = await db.execute(
            'SELECT id FROM teachers WHERE name = ? AND class = ? AND subject = ?',
            [teacher_name, userClass, subject]
        );

        let teacherId;

        if (existingTeacher.length > 0) {
            teacherId = existingTeacher[0].id;
            console.log('✅ Teacher found:', teacherId);
        } else {
            // Buat teacher baru tanpa email
            console.log('🆕 Creating new teacher...');
            const [newTeacher] = await db.execute(
                'INSERT INTO teachers (name, subject, class) VALUES (?, ?, ?)',
                [teacher_name, subject, userClass]
            );
            teacherId = newTeacher.insertId;
            console.log('✅ New teacher created:', teacherId);
        }

        // Cek apakah sudah ada attendance untuk hari ini
        const [existingAttendance] = await db.execute(
            'SELECT id FROM attendance WHERE teacher_id = ? AND date = ?',
            [teacherId, today]
        );

        if (existingAttendance.length > 0) {
            // Update existing
            console.log('📝 Updating existing attendance...');
            await db.execute(
                'UPDATE attendance SET status = ?, check_in_time = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE teacher_id = ? AND date = ?',
                [status, currentTime, notes, teacherId, today]
            );
        } else {
            // Insert new
            console.log('📝 Inserting new attendance...');
            await db.execute(
                'INSERT INTO attendance (teacher_id, date, status, check_in_time, notes) VALUES (?, ?, ?, ?, ?)',
                [teacherId, today, status, currentTime, notes]
            );
        }

        console.log('✅ Attendance saved successfully');

        res.json({ 
            success: true,
            message: 'Laporan kehadiran berhasil disimpan!'
        });
        
    } catch (error) {
        console.error('❌ Error creating mobile attendance:', error);
        
        // Handle specific duplicate email error
        if (error.message.includes('Duplicate entry') && error.message.includes('email')) {
            return res.status(400).json({ 
                success: false,
                error: 'Error database: Kolom email harus unik. Perbaiki struktur tabel teachers.' 
            });
        }
        
        res.status(500).json({ 
            success: false,
            error: 'Server error: ' + error.message 
        });
    }
};
// Export semua functions
module.exports = {
    createAttendance,
    getAttendanceByDate,
    getTodayAttendanceByClass,
    createAttendanceMobile
};