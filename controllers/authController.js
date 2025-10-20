const db = require('../config/database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'sistem_pemantauan_guru_secret_key_2024';

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username dan password harus diisi' });
        }

        console.log('Login attempt for user:', username);

        // Cari user di database
        const [users] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (users.length === 0) {
            console.log('User not found:', username);
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        const user = users[0];

        // Simple password check
        if (password !== user.password) {
            console.log('Invalid password for user:', username);
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        console.log('Login successful for user:', username, 'Role:', user.role);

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
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
        return res.status(401).json({ error: 'Token tidak tersedia' });
    }

    const token = authHeader.split(' ')[1]; // Format: "Bearer <token>"

    if (!token) {
        return res.status(401).json({ error: 'Token tidak valid' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        console.log('Token verified for user:', decoded.username, 'Role:', decoded.role);
        next();
    } catch (error) {
        console.error('Token verification error:', error);
        return res.status(401).json({ error: 'Token tidak valid atau expired' });
    }
};

exports.checkAuth = (req, res) => {
    res.json({
        authenticated: true,
        user: req.user
    });
};