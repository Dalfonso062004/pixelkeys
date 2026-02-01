// backend/routes/orderRoutes.js
const express = require('express');
const router = express.Router();

// Importar controladores
const { orderController } = require('../controllers');

// Importar middleware
const { authenticateJWT, isAdmin, isUserOrAdmin } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/orders
 * @desc    Obtener las órdenes del usuario actual
 * @access  Private (Usuario o Admin)
 */
router.get('/', authenticateJWT, isUserOrAdmin, orderController.getUserOrders);

/**
 * @route   POST /api/orders
 * @desc    Crear nueva orden (comprar juego)
 * @access  Private (Usuario o Admin)
 */
router.post('/', authenticateJWT, isUserOrAdmin, orderController.createOrder);

/**
 * @route   GET /api/orders/:id
 * @desc    Obtener orden por ID
 * @access  Private (Usuario puede ver sus órdenes, Admin puede ver todas)
 */
router.get('/:id', authenticateJWT, orderController.getOrderById);

// ==================== RUTAS SOLO PARA ADMIN ====================

/**
 * @route   GET /api/orders/all
 * @desc    Obtener todas las órdenes (solo admin)
 * @access  Private (Admin)
 */
router.get('/all', authenticateJWT, isAdmin, orderController.getAllOrders);

/**
 * @route   POST /api/orders/manual
 * @desc    Crear orden manualmente (solo admin - para pruebas o administración)
 * @access  Private (Admin)
 */
router.post('/manual', authenticateJWT, isAdmin, orderController.createManualOrder);

/**
 * @route   PUT /api/orders/:id/status
 * @desc    Actualizar estado de una orden (solo admin)
 * @access  Private (Admin)
 */
router.put('/:id/status', authenticateJWT, isAdmin, orderController.updateOrderStatus);

/**
 * @route   DELETE /api/orders/:id
 * @desc    Eliminar una orden (solo admin)
 * @access  Private (Admin)
 */
router.delete('/:id', authenticateJWT, isAdmin, orderController.deleteOrder);

/**
 * @route   GET /api/orders/stats/sales
 * @desc    Obtener estadísticas de ventas (solo admin)
 * @access  Private (Admin)
 */
router.get('/stats/sales', authenticateJWT, isAdmin, orderController.getSalesStats);

module.exports = router;