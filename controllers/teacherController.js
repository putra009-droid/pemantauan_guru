const db = require('../config/database');
const { validationResult } = require('express-validator');

exports.getAllTeachers = async (req, res) => {
    try {
        const { kelas } = req.query;
        const userKelas = req.user?.kelas; // Get kelas from authenticated user
        
        let query = 'SELECT * FROM teachers';
        let params = [];

        // Jika user adalah ketua kelas, hanya tampilkan guru di kelasnya
        if (req.user && req.user.role === 'ketua_kelas' && req.user.kelas !== 'ALL') {
            query += ' WHERE class = ?';
            params.push(req.user.kelas);
        } else if (kelas) {
            // Jika admin filter by kelas
            query += ' WHERE class = ?';
            params.push(kelas);
        }

        query += ' ORDER BY class, name';

        console.log('Fetching teachers...', params.length ? `Filter: ${params[0]}` : 'All classes');
        const [teachers] = await db.execute(query, params);
        console.log('Teachers found:', teachers.length);
        res.json(teachers);
    } catch (error) {
        console.error('Error get teachers:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

// ... (fungsi lainnya tetap sama, hanya getAllTeachers yang diupdate)

exports.getAllClasses = async (req, res) => {
    try {
        const [classes] = await db.execute('SELECT DISTINCT class FROM teachers ORDER BY class');
        const classList = classes.map(c => c.class);
        console.log('Classes found:', classList);
        res.json(classList);
    } catch (error) {
        console.error('Error get classes:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

exports.createTeacher = async (req, res) => {
    try {
        console.log('Received data:', req.body);
        
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('Validation errors:', errors.array());
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, subject, class: teacherClass } = req.body;
        
        if (!name || !email || !subject || !teacherClass) {
            return res.status(400).json({ error: 'Semua field harus diisi' });
        }

        console.log('Checking email existence...');
        const [existing] = await db.execute('SELECT id FROM teachers WHERE email = ? AND id != ?', [email, req.body.id || 0]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email sudah terdaftar' });
        }

        console.log('Inserting new teacher...');
        const [result] = await db.execute(
            'INSERT INTO teachers (name, email, subject, class) VALUES (?, ?, ?, ?)',
            [name, email, subject, teacherClass]
        );

        console.log('Teacher inserted, ID:', result.insertId);
        
        const [newTeacher] = await db.execute('SELECT * FROM teachers WHERE id = ?', [result.insertId]);
        
        console.log('Teacher created successfully:', newTeacher[0]);
        res.status(201).json(newTeacher[0]);
        
    } catch (error) {
        console.error('Error create teacher:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email sudah terdaftar' });
        }
        
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

exports.updateTeacher = async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Updating teacher ID:', id, 'Data:', req.body);
        
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            console.log('Validation errors:', errors.array());
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, subject, class: teacherClass } = req.body;
        
        if (!name || !email || !subject || !teacherClass) {
            return res.status(400).json({ error: 'Semua field harus diisi' });
        }

        // Check if email already exists (excluding current teacher)
        const [existing] = await db.execute('SELECT id FROM teachers WHERE email = ? AND id != ?', [email, id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email sudah terdaftar' });
        }

        // Update teacher
        const [result] = await db.execute(
            'UPDATE teachers SET name = ?, email = ?, subject = ?, class = ? WHERE id = ?',
            [name, email, subject, teacherClass, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Teacher not found' });
        }

        // Get updated teacher
        const [updatedTeacher] = await db.execute('SELECT * FROM teachers WHERE id = ?', [id]);
        
        console.log('Teacher updated successfully:', updatedTeacher[0]);
        res.json(updatedTeacher[0]);
        
    } catch (error) {
        console.error('Error update teacher:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

exports.deleteTeacher = async (req, res) => {
    try {
        const { id } = req.params;
        console.log('Deleting teacher ID:', id);

        // First delete related attendance records
        await db.execute('DELETE FROM attendance WHERE teacher_id = ?', [id]);

        // Then delete teacher
        const [result] = await db.execute('DELETE FROM teachers WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Teacher not found' });
        }

        console.log('Teacher deleted successfully, ID:', id);
        res.json({ message: 'Teacher deleted successfully' });
        
    } catch (error) {
        console.error('Error delete teacher:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

exports.getTeacherById = async (req, res) => {
    try {
        const { id } = req.params;
        const [teachers] = await db.execute(
            'SELECT * FROM teachers WHERE id = ?',
            [id]
        );

        if (teachers.length === 0) {
            return res.status(404).json({ error: 'Teacher not found' });
        }

        res.json(teachers[0]);
    } catch (error) {
        console.error('Error fetching teacher:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};