// backend/routes/gameRoutes.js
const express = require('express');
const router = express.Router();

// Importar controladores
const { gameController } = require('../controllers');

// Importar middleware
const { authenticateJWT, isAdmin } = require('../middleware/authMiddleware');

// ==================== RUTAS PÚBLICAS ====================

/**
 * @route   GET /api/games
 * @desc    Obtener todos los juegos (con filtros y paginación)
 * @access  Public
 */
router.get('/', gameController.getAllGames);

/**
 * @route   GET /api/games/:id
 * @desc    Obtener un juego por ID
 * @access  Public
 */
router.get('/:id', gameController.getGameById);

/**
 * @route   GET /api/games/category/:category
 * @desc    Obtener juegos por categoría
 * @access  Public
 */
router.get('/category/:category', gameController.getGamesByCategory);

/**
 * @route   GET /api/games/popular
 * @desc    Obtener juegos populares
 * @access  Public
 */
router.get('/popular', gameController.getPopularGames);

/**
 * @route   GET /api/games/stats
 * @desc    Obtener estadísticas de juegos
 * @access  Public
 */
router.get('/stats', gameController.getGameStats);

/**
 * @route   GET /api/games/:id/stock
 * @desc    Verificar disponibilidad de stock
 * @access  Public
 */
router.get('/:id/stock', gameController.checkStock);

// ==================== RUTAS PROTEGIDAS (ADMIN) ====================

/**
 * @route   POST /api/games
 * @desc    Crear nuevo juego
 * @access  Private (Admin)
 */
router.post('/', authenticateJWT, isAdmin, gameController.createGame);

/**
 * @route   PUT /api/games/:id
 * @desc    Actualizar juego existente
 * @access  Private (Admin)
 */
router.put('/:id', authenticateJWT, isAdmin, gameController.updateGame);

/**
 * @route   DELETE /api/games/:id
 * @desc    Eliminar juego
 * @access  Private (Admin)
 */
router.delete('/:id', authenticateJWT, isAdmin, gameController.deleteGame);

module.exports = router;