const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
    getAllTeachers,
    createTeacher,
    getTeacherById,
    getAllClasses,
    updateTeacher,
    deleteTeacher
} = require('../controllers/teacherController');

const validation = [
    body('name').notEmpty().withMessage('Nama harus diisi'),
    body('email').isEmail().withMessage('Email harus valid'),
    body('subject').notEmpty().withMessage('Mata pelajaran harus diisi'),
    body('class').notEmpty().withMessage('Kelas harus diisi')
];

router.get('/', getAllTeachers);
router.get('/classes', getAllClasses);
router.post('/', validation, createTeacher);
router.get('/:id', getTeacherById);
router.put('/:id', validation, updateTeacher);
router.delete('/:id', deleteTeacher);

module.exports = router;