// backend/controllers/orderController.js
const { OrderModel, GameModel } = require('../models');

const orderController = {
    /**
     * Obtener órdenes del usuario actual
     */
    async getUserOrders(req, res) {
        try {
            const userId = req.user.id;
            const { page = 1, limit = 10 } = req.query;
            
            const result = await OrderModel.findByUser(userId, page, limit);
            
            res.json({
                success: true,
                data: result.orders,
                pagination: result.pagination,
                message: result.orders.length > 0 
                    ? 'Órdenes encontradas' 
                    : 'No hay órdenes registradas'
            });
            
        } catch (error) {
            console.error('Error obteniendo órdenes:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error al obtener órdenes',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener todas las órdenes (solo admin)
     */
    async getAllOrders(req, res) {
        try {
            const { page = 1, limit = 10 } = req.query;
            
            const result = await OrderModel.findAll(page, limit);
            
            res.json({
                success: true,
                data: result.orders,
                pagination: result.pagination,
                message: 'Todas las órdenes obtenidas'
            });
            
        } catch (error) {
            console.error('Error obteniendo todas las órdenes:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo órdenes',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener orden por ID
     */
    async getOrderById(req, res) {
        try {
            const orderId = req.params.id;
            
            const order = await OrderModel.findById(orderId);
            
            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: 'Orden no encontrada'
                });
            }
            
            // Verificar que el usuario tenga permiso para ver esta orden
            if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
                return res.status(403).json({
                    success: false,
                    message: 'No tienes permiso para ver esta orden'
                });
            }
            
            res.json({
                success: true,
                data: order,
                message: 'Orden encontrada'
            });
            
        } catch (error) {
            console.error('Error obteniendo orden:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo orden'
            });
        }
    },

    /**
     * Crear nueva orden (comprar juego)
     */
    async createOrder(req, res) {
        try {
            const userId = req.user.id;
            const { game_id } = req.body;
            
            if (!game_id) {
                return res.status(400).json({
                    success: false,
                    message: 'ID del juego es requerido'
                });
            }
            
            // Verificar que el juego existe
            const game = await GameModel.findById(game_id);
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }
            
            // Verificar stock
            if (game.stock < 1) {
                return res.status(400).json({
                    success: false,
                    message: 'Juego sin stock disponible'
                });
            }
            
            // Realizar compra
            const purchaseResult = await OrderModel.purchaseGame(userId, game_id);
            
            res.status(201).json({
                success: true,
                message: purchaseResult.message,
                data: {
                    orderId: purchaseResult.orderId,
                    game: purchaseResult.game,
                    key: purchaseResult.key,
                    price: purchaseResult.price,
                    purchaseDate: purchaseResult.purchaseDate
                }
            });
            
        } catch (error) {
            console.error('Error creando orden:', error.message);
            
            if (error.message.includes('sin stock disponible')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }
            
            if (error.message.includes('Juego no encontrado')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error procesando la compra',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Crear orden manual (solo admin - para pruebas o administración)
     */
    async createManualOrder(req, res) {
        try {
            const orderData = req.body;
            
            // Validaciones
            if (!orderData.user_id || !orderData.game_id || !orderData.key_code || !orderData.total_price) {
                return res.status(400).json({
                    success: false,
                    message: 'Todos los campos son requeridos: user_id, game_id, key_code, total_price'
                });
            }
            
            const order = await OrderModel.create(orderData);
            
            res.status(201).json({
                success: true,
                message: 'Orden creada manualmente',
                data: order,
                orderId: order.id
            });
            
        } catch (error) {
            console.error('Error creando orden manual:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error creando orden manual'
            });
        }
    },

    /**
     * Actualizar estado de orden (solo admin)
     */
    async updateOrderStatus(req, res) {
        try {
            const orderId = req.params.id;
            const { status } = req.body;
            
            if (!status) {
                return res.status(400).json({
                    success: false,
                    message: 'Nuevo estado es requerido'
                });
            }
            
            const updatedOrder = await OrderModel.updateStatus(orderId, status);
            
            res.json({
                success: true,
                message: 'Estado de orden actualizado',
                data: updatedOrder
            });
            
        } catch (error) {
            console.error('Error actualizando estado de orden:', error.message);
            
            if (error.message.includes('Estado inválido')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }
            
            if (error.message.includes('Orden no encontrada')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error actualizando estado de orden'
            });
        }
    },

    /**
     * Eliminar orden (solo admin)
     */
    async deleteOrder(req, res) {
        try {
            const orderId = req.params.id;
            
            const result = await OrderModel.delete(orderId);
            
            res.json({
                success: true,
                message: result.message,
                data: result.deletedOrder
            });
            
        } catch (error) {
            console.error('Error eliminando orden:', error.message);
            
            if (error.message.includes('Orden no encontrada')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error eliminando orden'
            });
        }
    },

    /**
     * Obtener estadísticas de ventas (solo admin)
     */
    async getSalesStats(req, res) {
        try {
            const stats = await OrderModel.getSalesStats();
            
            res.json({
                success: true,
                data: stats,
                message: 'Estadísticas de ventas obtenidas'
            });
            
        } catch (error) {
            console.error('Error obteniendo estadísticas de ventas:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo estadísticas de ventas'
            });
        }
    }
};

module.exports = orderController;