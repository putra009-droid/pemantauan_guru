const mysql = require('mysql2/promise');

async function setupDatabase() {
    let connection;
    
    try {
        // Connect to MySQL without selecting database first
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: ''
        });

        console.log('✅ Connected to MySQL server');

        // Create database if not exists
        await connection.execute('CREATE DATABASE IF NOT EXISTS teacher_monitoring');
        console.log('✅ Database teacher_monitoring created/verified');

        // Use the database
        await connection.execute('USE teacher_monitoring');
        console.log('✅ Using database teacher_monitoring');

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
        console.log('✅ Table teachers created');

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
        console.log('✅ Table attendance created');

        // Insert sample data
        await connection.execute(`
            INSERT IGNORE INTO teachers (name, email, subject, class) VALUES
            ('Budi Santoso', 'budi.santoso@sekolah.sch.id', 'Matematika', 'X IPA 1'),
            ('Siti Rahayu', 'siti.rahayu@sekolah.sch.id', 'Bahasa Indonesia', 'X IPS 2'),
            ('Ahmad Wijaya', 'ahmad.wijaya@sekolah.sch.id', 'Fisika', 'XI IPA 1'),
            ('Dewi Lestari', 'dewi.lestari@sekolah.sch.id', 'Kimia', 'XII IPA 2')
        `);
        console.log('✅ Sample teachers data inserted');

        // Insert sample attendance
        const today = new Date().toISOString().split('T')[0];
        await connection.execute(`
            INSERT IGNORE INTO attendance (teacher_id, date, status, check_in_time, notes) VALUES
            (1, '${today}', 'hadir', '07:30:00', 'Hadir tepat waktu'),
            (2, '${today}', 'hadir', '07:45:00', 'Sedang rapat'),
            (3, '${today}', 'izin', NULL, 'Ijin keluarga'),
            (4, '${today}', 'sakit', NULL, 'Sakit demam')
        `);
        console.log('✅ Sample attendance data inserted');

        console.log('\n🎉 DATABASE SETUP COMPLETED SUCCESSFULLY!');
        
    } catch (error) {
        console.error('❌ Database setup error:', error.message);
        console.log('\n🔧 TROUBLESHOOTING:');
        console.log('1. Pastikan XAMPP MySQL sedang berjalan');
        console.log('2. Buka XAMPP Control Panel dan start MySQL');
        console.log('3. Default XAMPP: user=root, password=(kosong)');
    } finally {
        if (connection) {
            await connection.end();
            console.log('✅ Database connection closed');
        }
    }
}

// Run setup
setupDatabase();