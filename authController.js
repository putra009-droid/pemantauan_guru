const db = require('../config/database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your_jwt_secret_key'; // Ganti dengan secret key yang lebih aman

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username dan password harus diisi' });
        }

        // Cari user di database
        const [users] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (users.length === 0) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        const user = users[0];

        // Simple password check (dalam production gunakan bcrypt)
        if (password !== user.password) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user.id, 
                username: user.username, 
                kelas: user.kelas, 
                role: user.role 
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login berhasil',
            token,
            user: {
                id: user.id,
                username: user.username,
                kelas: user.kelas,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Error login:', error);
        res.status(500).json({ error: 'Server error: ' + error.message });
    }
};

exports.verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token tidak tersedia' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Token tidak valid' });
    }
};

exports.checkAuth = (req, res) => {
    res.json({
        authenticated: true,
        user: req.user
    });
};