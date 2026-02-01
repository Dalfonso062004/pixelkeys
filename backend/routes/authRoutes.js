// backend/routes/authRoutes.js
const express = require('express');
const router = express.Router();

// Importar controladores
const { authController } = require('../controllers');

// Importar middleware
const { authenticateJWT } = require('../middleware/authMiddleware');

/**
 * @route   POST /api/auth/register
 * @desc    Registrar nuevo usuario
 * @access  Public
 */
router.post('/register', authController.register);

/**
 * @route   POST /api/auth/login
 * @desc    Iniciar sesión de usuario
 * @access  Public
 */
router.post('/login', authController.login);

/**
 * @route   GET /api/auth/profile
 * @desc    Obtener perfil del usuario actual
 * @access  Private
 */
router.get('/profile', authenticateJWT, authController.getProfile);

/**
 * @route   PUT /api/auth/profile
 * @desc    Actualizar perfil del usuario actual
 * @access  Private
 */
router.put('/profile', authenticateJWT, authController.updateProfile);

/**
 * @route   GET /api/auth/verify
 * @desc    Verificar token JWT
 * @access  Private
 */
router.get('/verify', authenticateJWT, authController.verifyToken);

module.exports = router;