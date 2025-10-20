const mysql = require('mysql2/promise');

async function updateDatabase() {
    let connection;
    
    try {
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'teacher_monitoring'
        });

        console.log('✅ Connected to database');

        // Update teachers table if needed
        await connection.execute(`
            ALTER TABLE teachers 
            MODIFY COLUMN class VARCHAR(50) NOT NULL
        `);
        console.log('✅ Updated teachers table');

        // Insert sample data for 12 classes
        const classes = [
            'X IPA 1', 'X IPA 2', 'X IPA 3',
            'X IPS 1', 'X IPS 2', 'X IPS 3', 
            'XI IPA 1', 'XI IPA 2', 'XI IPA 3',
            'XI IPS 1', 'XI IPS 2', 'XI IPS 3',
            'XII IPA 1', 'XII IPA 2', 'XII IPA 3', 
            'XII IPS 1', 'XII IPS 2', 'XII IPS 3'
        ];

        const teachers = [
            // X IPA
            { name: 'Budi Santoso', email: 'budi@sekolah.sch.id', subject: 'Matematika', class: 'X IPA 1' },
            { name: 'Siti Rahayu', email: 'siti@sekolah.sch.id', subject: 'Fisika', class: 'X IPA 1' },
            { name: 'Ahmad Wijaya', email: 'ahmad@sekolah.sch.id', subject: 'Kimia', class: 'X IPA 2' },
            { name: 'Dewi Lestari', email: 'dewi@sekolah.sch.id', subject: 'Biologi', class: 'X IPA 2' },
            { name: 'Rina Melati', email: 'rina@sekolah.sch.id', subject: 'Bahasa Indonesia', class: 'X IPA 3' },
            
            // X IPS
            { name: 'Joko Prasetyo', email: 'joko@sekolah.sch.id', subject: 'Ekonomi', class: 'X IPS 1' },
            { name: 'Maya Sari', email: 'maya@sekolah.sch.id', subject: 'Geografi', class: 'X IPS 1' },
            { name: 'Rizki Pratama', email: 'rizki@sekolah.sch.id', subject: 'Sosiologi', class: 'X IPS 2' },
            { name: 'Linda Wati', email: 'linda@sekolah.sch.id', subject: 'Sejarah', class: 'X IPS 2' },
            { name: 'Fajar Nugroho', email: 'fajar@sekolah.sch.id', subject: 'Akuntansi', class: 'X IPS 3' },
            
            // XI IPA
            { name: 'Eko Susilo', email: 'eko@sekolah.sch.id', subject: 'Matematika', class: 'XI IPA 1' },
            { name: 'Diana Putri', email: 'diana@sekolah.sch.id', subject: 'Fisika', class: 'XI IPA 1' },
            { name: 'Hendra Kurniawan', email: 'hendra@sekolah.sch.id', subject: 'Kimia', class: 'XI IPA 2' },
            { name: 'Sari Indah', email: 'sari@sekolah.sch.id', subject: 'Biologi', class: 'XI IPA 2' },
            { name: 'Rudi Hermawan', email: 'rudi@sekolah.sch.id', subject: 'Bahasa Inggris', class: 'XI IPA 3' },
            
            // XI IPS
            { name: 'Anita Sari', email: 'anita@sekolah.sch.id', subject: 'Ekonomi', class: 'XI IPS 1' },
            { name: 'Bambang Sudrajat', email: 'bambang@sekolah.sch.id', subject: 'Geografi', class: 'XI IPS 1' },
            { name: 'Citra Dewi', email: 'citra@sekolah.sch.id', subject: 'Sosiologi', class: 'XI IPS 2' },
            { name: 'Dodi Setiawan', email: 'dodi@sekolah.sch.id', subject: 'Sejarah', class: 'XI IPS 2' },
            { name: 'Eva Marlina', email: 'eva@sekolah.sch.id', subject: 'Akuntansi', class: 'XI IPS 3' },
            
            // XII IPA
            { name: 'Firman Syah', email: 'firman@sekolah.sch.id', subject: 'Matematika', class: 'XII IPA 1' },
            { name: 'Gita Anggraini', email: 'gita@sekolah.sch.id', subject: 'Fisika', class: 'XII IPA 1' },
            { name: 'Hadi Pranoto', email: 'hadi@sekolah.sch.id', subject: 'Kimia', class: 'XII IPA 2' },
            { name: 'Indah Permata', email: 'indah@sekolah.sch.id', subject: 'Biologi', class: 'XII IPA 2' },
            { name: 'Jefri Gunawan', email: 'jefri@sekolah.sch.id', subject: 'Bahasa Indonesia', class: 'XII IPA 3' },
            
            // XII IPS
            { name: 'Kartika Sari', email: 'kartika@sekolah.sch.id', subject: 'Ekonomi', class: 'XII IPS 1' },
            { name: 'Lukman Hakim', email: 'lukman@sekolah.sch.id', subject: 'Geografi', class: 'XII IPS 1' },
            { name: 'Mira Utami', email: 'mira@sekolah.sch.id', subject: 'Sosiologi', class: 'XII IPS 2' },
            { name: 'Nanda Pratama', email: 'nanda@sekolah.sch.id', subject: 'Sejarah', class: 'XII IPS 2' },
            { name: 'Oki Setiawan', email: 'oki@sekolah.sch.id', subject: 'Akuntansi', class: 'XII IPS 3' }
        ];

        // Clear existing data and insert new sample data
        await connection.execute('DELETE FROM teachers');
        console.log('✅ Cleared existing teachers data');

        for (const teacher of teachers) {
            await connection.execute(
                'INSERT INTO teachers (name, email, subject, class) VALUES (?, ?, ?, ?)',
                [teacher.name, teacher.email, teacher.subject, teacher.class]
            );
        }
        console.log(`✅ Inserted ${teachers.length} sample teachers`);

        console.log('\n🎉 Database updated with 12 classes!');
        console.log('📊 Kelas yang tersedia:');
        classes.forEach(className => {
            console.log(`   - ${className}`);
        });
        
    } catch (error) {
        console.error('❌ Update error:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

updateDatabase();