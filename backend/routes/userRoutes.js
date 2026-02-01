// backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();

// Importar controladores
const { userController } = require('../controllers');

// Importar middleware
const { authenticateJWT, isAdmin } = require('../middleware/authMiddleware');

// ==================== RUTAS PARA ADMIN ====================

/**
 * @route   GET /api/users
 * @desc    Obtener todos los usuarios (solo admin)
 * @access  Private (Admin)
 */
router.get('/', authenticateJWT, isAdmin, userController.getAllUsers);

/**
 * @route   GET /api/users/:id
 * @desc    Obtener usuario por ID (solo admin)
 * @access  Private (Admin)
 */
router.get('/:id', authenticateJWT, isAdmin, userController.getUserById);

/**
 * @route   PUT /api/users/:id/role
 * @desc    Cambiar rol de usuario (solo admin)
 * @access  Private (Admin)
 */
router.put('/:id/role', authenticateJWT, isAdmin, userController.changeUserRole);

/**
 * @route   DELETE /api/users/:id
 * @desc    Eliminar usuario (solo admin)
 * @access  Private (Admin)
 */
router.delete('/:id', authenticateJWT, isAdmin, userController.deleteUser);

/**
 * @route   GET /api/users/stats
 * @desc    Obtener estadísticas de usuarios (solo admin)
 * @access  Private (Admin)
 */
router.get('/stats', authenticateJWT, isAdmin, userController.getUserStats);

// ==================== RUTAS PARA USUARIOS REGULARES ====================

/**
 * @route   PUT /api/users/:id
 * @desc    Actualizar información de usuario (propio usuario o admin)
 * @access  Private (Usuario puede actualizar su propio perfil)
 */
router.put('/:id', authenticateJWT, userController.updateUser);

module.exports = router;