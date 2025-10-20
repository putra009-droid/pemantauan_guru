// Global error handling middleware
const errorHandler = (err, req, res, next) => {
    console.error('Error Stack:', err.stack);

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Token tidak valid' });
    }
    
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired' });
    }

    // MySQL duplicate entry error
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ 
            error: 'Data sudah ada dalam sistem' 
        });
    }

    // MySQL foreign key constraint error
    if (err.code === 'ER_NO_REFERENCED_ROW') {
        return res.status(400).json({ 
            error: 'Data referensi tidak ditemukan' 
        });
    }

    // Default error
    res.status(500).json({ 
        error: 'Terjadi kesalahan pada server',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
};

module.exports = errorHandler;