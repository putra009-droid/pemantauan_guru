const express = require('express');
const router = express.Router();
const { login, verifyToken, checkAuth } = require('../controllers/authController');

router.post('/login', login);
router.get('/check', verifyToken, checkAuth);

module.exports = router;