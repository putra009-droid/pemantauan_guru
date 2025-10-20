const mysql = require('mysql2/promise');

async function createUsersTable() {
    let connection;
    
    try {
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'teacher_monitoring'
        });

        console.log('✅ Connected to database');

        // Create users table
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                kelas VARCHAR(50) NOT NULL,
                role ENUM('ketua_kelas', 'admin') DEFAULT 'ketua_kelas',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Users table created');

        // Insert sample ketua kelas data
        const ketuaKelas = [
            { username: 'ketua_xipa1', password: '123456', kelas: 'X IPA 1', role: 'ketua_kelas' },
            { username: 'ketua_xipa2', password: '123456', kelas: 'X IPA 2', role: 'ketua_kelas' },
            { username: 'ketua_xipa3', password: '123456', kelas: 'X IPA 3', role: 'ketua_kelas' },
            { username: 'ketua_xips1', password: '123456', kelas: 'X IPS 1', role: 'ketua_kelas' },
            { username: 'ketua_xips2', password: '123456', kelas: 'X IPS 2', role: 'ketua_kelas' },
            { username: 'ketua_xips3', password: '123456', kelas: 'X IPS 3', role: 'ketua_kelas' },
            { username: 'ketua_xIipa1', password: '123456', kelas: 'XI IPA 1', role: 'ketua_kelas' },
            { username: 'ketua_xIipa2', password: '123456', kelas: 'XI IPA 2', role: 'ketua_kelas' },
            { username: 'ketua_xIipa3', password: '123456', kelas: 'XI IPA 3', role: 'ketua_kelas' },
            { username: 'ketua_xIips1', password: '123456', kelas: 'XI IPS 1', role: 'ketua_kelas' },
            { username: 'ketua_xIips2', password: '123456', kelas: 'XI IPS 2', role: 'ketua_kelas' },
            { username: 'ketua_xIips3', password: '123456', kelas: 'XI IPS 3', role: 'ketua_kelas' },
            { username: 'ketua_xIIipa1', password: '123456', kelas: 'XII IPA 1', role: 'ketua_kelas' },
            { username: 'ketua_xIIipa2', password: '123456', kelas: 'XII IPA 2', role: 'ketua_kelas' },
            { username: 'ketua_xIIipa3', password: '123456', kelas: 'XII IPA 3', role: 'ketua_kelas' },
            { username: 'ketua_xIIips1', password: '123456', kelas: 'XII IPS 1', role: 'ketua_kelas' },
            { username: 'ketua_xIIips2', password: '123456', kelas: 'XII IPS 2', role: 'ketua_kelas' },
            { username: 'ketua_xIIips3', password: '123456', kelas: 'XII IPS 3', role: 'ketua_kelas' },
            { username: 'admin', password: 'admin123', kelas: 'ALL', role: 'admin' }
        ];

        // Clear existing data and insert new sample data
        await connection.execute('DELETE FROM users');
        console.log('✅ Cleared existing users data');

        let insertedCount = 0;
        for (const user of ketuaKelas) {
            // Pastikan semua nilai terdefinisi
            const username = user.username || '';
            const password = user.password || '';
            const kelas = user.kelas || '';
            const role = user.role || 'ketua_kelas';
            
            if (username && password && kelas && role) {
                await connection.execute(
                    'INSERT INTO users (username, password, kelas, role) VALUES (?, ?, ?, ?)',
                    [username, password, kelas, role]
                );
                insertedCount++;
                console.log(`✅ Inserted user: ${username}`);
            } else {
                console.log(`❌ Skipping invalid user data:`, user);
            }
        }
        
        console.log(`✅ Successfully inserted ${insertedCount} users`);

        console.log('\n🎉 Users table created successfully!');
        console.log('📋 Sample login credentials:');
        console.log('   Admin: username=admin, password=admin123');
        console.log('   Ketua Kelas: username=ketua_xipa1, password=123456 (dan seterusnya)');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('💡 Troubleshooting:');
        console.log('   1. Pastikan database teacher_monitoring ada');
        console.log('   2. Pastikan tabel teachers sudah dibuat');
        console.log('   3. Cek koneksi MySQL');
    } finally {
        if (connection) {
            await connection.end();
            console.log('✅ Database connection closed');
        }
    }
}

createUsersTable();