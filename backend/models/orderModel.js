// backend/models/orderModel.js
const { query, transaction } = require('./db');

const OrderModel = {
    /**
     * Crear una nueva orden
     */
    async create(orderData) {
        try {
            const { 
                user_id, 
                game_id, 
                key_code, 
                total_price, 
                status = 'pending'
            } = orderData;
            
            // Validar campos requeridos
            if (!user_id || !game_id || !key_code || !total_price) {
                throw new Error('Todos los campos son requeridos: user_id, game_id, key_code, total_price');
            }
            
            if (total_price <= 0) {
                throw new Error('El precio total debe ser mayor a 0');
            }
            
            const sql = `
                INSERT INTO orders (user_id, game_id, key_code, total_price, status)
                VALUES (?, ?, ?, ?, ?)
            `;
            
            const result = await query(sql, [
                parseInt(user_id),
                parseInt(game_id),
                key_code,
                parseFloat(total_price),
                status
            ]);
            
            return {
                id: result.insertId,
                ...orderData,
                message: 'Orden creada exitosamente'
            };
            
        } catch (error) {
            console.error('Error en OrderModel.create:', error.message);
            throw error;
        }
    },

    /**
     * Buscar orden por ID
     */
    async findById(id) {
        try {
            const sql = `
                SELECT o.*, u.email as user_email, g.name as game_name 
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.id
                LEFT JOIN games g ON o.game_id = g.id
                WHERE o.id = ?
            `;
            
            const orders = await query(sql, [id]);
            return orders[0] || null;
            
        } catch (error) {
            console.error('Error en OrderModel.findById:', error.message);
            throw error;
        }
    },

    /**
     * Buscar órdenes por usuario
     */
    async findByUser(user_id, page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            
            const sql = `
                SELECT o.*, g.name as game_name, g.image_url 
                FROM orders o
                LEFT JOIN games g ON o.game_id = g.id
                WHERE o.user_id = ?
                ORDER BY o.purchase_date DESC
                LIMIT ? OFFSET ?
            `;
            
            const countSql = 'SELECT COUNT(*) as total FROM orders WHERE user_id = ?';
            
            const [orders, countResult] = await Promise.all([
                query(sql, [parseInt(user_id), parseInt(limit), parseInt(offset)]),
                query(countSql, [parseInt(user_id)])
            ]);
            
            const total = countResult[0]?.total || 0;
            
            return {
                orders,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: total,
                    totalPages: Math.ceil(total / limit),
                    user_id: user_id
                }
            };
            
        } catch (error) {
            console.error('Error en OrderModel.findByUser:', error.message);
            throw error;
        }
    },

    /**
     * Obtener todas las órdenes
     */
    async findAll(page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            
            const sql = `
                SELECT o.*, u.email as user_email, g.name as game_name 
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.id
                LEFT JOIN games g ON o.game_id = g.id
                ORDER BY o.purchase_date DESC
                LIMIT ? OFFSET ?
            `;
            
            const countSql = 'SELECT COUNT(*) as total FROM orders';
            
            const [orders, countResult] = await Promise.all([
                query(sql, [parseInt(limit), parseInt(offset)]),
                query(countSql)
            ]);
            
            const total = countResult[0]?.total || 0;
            
            return {
                orders,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: total,
                    totalPages: Math.ceil(total / limit)
                }
            };
            
        } catch (error) {
            console.error('Error en OrderModel.findAll:', error.message);
            throw error;
        }
    },

    /**
     * Actualizar estado de orden
     */
    async updateStatus(id, newStatus) {
        try {
            const validStatus = ['pending', 'completed', 'cancelled'];
            if (!validStatus.includes(newStatus)) {
                throw new Error('Estado inválido. Debe ser: pending, completed o cancelled');
            }
            
            const sql = 'UPDATE orders SET status = ? WHERE id = ?';
            await query(sql, [newStatus, id]);
            
            return await this.findById(id);
            
        } catch (error) {
            console.error('Error en OrderModel.updateStatus:', error.message);
            throw error;
        }
    },

    /**
     * Eliminar orden
     */
    async delete(id) {
        try {
            // Verificar que la orden exista
            const order = await this.findById(id);
            if (!order) {
                throw new Error('Orden no encontrada');
            }
            
            const sql = 'DELETE FROM orders WHERE id = ?';
            await query(sql, [id]);
            
            return {
                success: true,
                message: 'Orden eliminada correctamente',
                deletedOrder: order
            };
            
        } catch (error) {
            console.error('Error en OrderModel.delete:', error.message);
            throw error;
        }
    },

    /**
     * Comprar juego (transacción completa)
     */
    async purchaseGame(user_id, game_id) {
        try {
            return await transaction(async (connection) => {
                // 1. Verificar que el juego existe y tiene stock
                const [games] = await connection.execute(
                    'SELECT * FROM games WHERE id = ? FOR UPDATE',
                    [game_id]
                );
                
                if (games.length === 0) {
                    throw new Error('Juego no encontrado');
                }
                
                const game = games[0];
                if (game.stock < 1) {
                    throw new Error('Juego sin stock disponible');
                }
                
                // 2. Disminuir stock del juego
                await connection.execute(
                    'UPDATE games SET stock = stock - 1 WHERE id = ?',
                    [game_id]
                );
                
                // 3. Crear la orden
                const [result] = await connection.execute(
                    `INSERT INTO orders (user_id, game_id, key_code, total_price, status)
                     VALUES (?, ?, ?, ?, 'completed')`,
                    [user_id, game_id, game.key_code, game.price]
                );
                
                return {
                    success: true,
                    orderId: result.insertId,
                    game: game.name,
                    key: game.key_code,
                    price: game.price,
                    purchaseDate: new Date(),
                    message: 'Compra realizada exitosamente'
                };
            });
            
        } catch (error) {
            console.error('Error en OrderModel.purchaseGame:', error.message);
            throw error;
        }
    },

    /**
     * Obtener estadísticas de ventas
     */
    async getSalesStats() {
        try {
            const sql = `
                SELECT 
                    COUNT(*) as total_orders,
                    SUM(total_price) as total_revenue,
                    AVG(total_price) as average_order_value,
                    MIN(total_price) as min_order_value,
                    MAX(total_price) as max_order_value,
                    COUNT(DISTINCT user_id) as unique_customers,
                    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_orders,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                    SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_orders
                FROM orders
            `;
            
            const [stats] = await query(sql);
            return stats || {};
            
        } catch (error) {
            console.error('Error en OrderModel.getSalesStats:', error.message);
            throw error;
        }
    }
};

module.exports = OrderModel;