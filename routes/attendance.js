const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { 
    createAttendance, 
    getAttendanceByDate,
    getTodayAttendanceByClass,
    createAttendanceMobile
} = require('../controllers/attendanceController');

const validation = [
    body('teacher_id').isInt(),
    body('date').isDate(),
    body('status').isIn(['hadir', 'tidak_hadir', 'izin', 'sakit'])
];

// Existing routes
router.post('/', validation, createAttendance);
router.get('/', getAttendanceByDate);

// New routes for client mobile
router.get('/today', getTodayAttendanceByClass);
router.post('/mobile', createAttendanceMobile);

module.exports = router;