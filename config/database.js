const mysql = require('mysql2/promise');
require('dotenv').config();

// Create connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'teacher_monitoring',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Function to initialize database tables
const initializeTables = async () => {
    let connection;
    try {
        connection = await pool.getConnection();
        
        // Create teachers table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS teachers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                subject VARCHAR(100) NOT NULL,
                class VARCHAR(50) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Create attendance table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS attendance (
                id INT AUTO_INCREMENT PRIMARY KEY,
                teacher_id INT NOT NULL,
                date DATE NOT NULL,
                status ENUM('hadir', 'tidak_hadir', 'izin', 'sakit') NOT NULL,
                check_in_time TIME,
                check_out_time TIME,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
                UNIQUE KEY unique_attendance (teacher_id, date)
            )
        `);

        console.log('✅ Database tables initialized');
        
    } catch (error) {
        console.error('❌ Table initialization error:', error.message);
    } finally {
        if (connection) connection.release();
    }
};

// Test connection and initialize tables
const testConnection = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✅ MySQL connected');
        connection.release();
        
        // Initialize tables
        await initializeTables();
        return true;
    } catch (error) {
        console.error('❌ MySQL connection error:', error.message);
        return false;
    }
};

module.exports = pool;
module.exports.testConnection = testConnection;