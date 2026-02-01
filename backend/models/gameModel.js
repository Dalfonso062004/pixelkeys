// backend/models/gameModel.js
const { query, transaction } = require('./db');

const GameModel = {
    /**
     * Crear un nuevo juego
     */
    async create(gameData) {
        try {
            const { 
                name, 
                description = '', 
                price, 
                key_code, 
                stock = 1,
                image_url = '',
                category = 'General',
                platform = 'Steam'
            } = gameData;
            
            // Validar campos requeridos
            if (!name || !price || !key_code) {
                throw new Error('Nombre, precio y código de llave son requeridos');
            }
            
            if (price <= 0) {
                throw new Error('El precio debe ser mayor a 0');
            }
            
            if (stock < 0) {
                throw new Error('El stock no puede ser negativo');
            }
            
            // Verificar que el key_code sea único
            const existingGame = await this.findByKeyCode(key_code);
            if (existingGame) {
                throw new Error('El código de llave ya existe');
            }
            
            // Insertar juego
            const sql = `
                INSERT INTO games 
                (name, description, price, key_code, stock, image_url, category, platform) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `;
            
            const params = [
                name, 
                description, 
                parseFloat(price), 
                key_code, 
                parseInt(stock), 
                image_url, 
                category, 
                platform
            ];
            
            const result = await query(sql, params);
            
            return {
                id: result.insertId,
                ...gameData,
                message: 'Juego creado exitosamente'
            };
            
        } catch (error) {
            console.error('Error en GameModel.create:', error.message);
            throw error;
        }
    },

    /**
     * Buscar juego por ID
     */
    async findById(id) {
        try {
            const sql = 'SELECT * FROM games WHERE id = ?';
            const games = await query(sql, [id]);
            return games[0] || null;
        } catch (error) {
            console.error('Error en GameModel.findById:', error.message);
            throw error;
        }
    },

    /**
     * Buscar juego por código de llave
     */
    async findByKeyCode(key_code) {
        try {
            const sql = 'SELECT * FROM games WHERE key_code = ?';
            const games = await query(sql, [key_code]);
            return games[0] || null;
        } catch (error) {
            console.error('Error en GameModel.findByKeyCode:', error.message);
            throw error;
        }
    },

    /**
     * Obtener todos los juegos (con filtros opcionales)
     */
    // REEMPLAZA el método findAll en gameModel.js con este código:

    /**
     * Obtener todos los juegos (con filtros opcionales)
     */
    // REEMPLAZA el método findAll con ESTA VERSIÓN SIMPLIFICADA:

    /**
     * Obtener todos los juegos (VERSIÓN SIMPLIFICADA)
     */
    async findAll(filters = {}, page = 1, limit = 10) {
        try {
            console.log('🔍 findAll SIMPLIFICADO llamado');
            console.log('   Parámetros recibidos:');
            console.log('   - filters:', filters);
            console.log('   - page:', page, '(tipo:', typeof page, ')');
            console.log('   - limit:', limit, '(tipo:', typeof limit, ')');
            
            // 1. Obtener total de juegos primero
            const countResult = await query('SELECT COUNT(*) as total FROM games');
            const total = countResult[0]?.total || 0;
            
            // 2. Calcular paginación
            const pageNum = Math.max(1, parseInt(page) || 1);
            const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10));
            const offset = (pageNum - 1) * limitNum;
            
            console.log('   Valores calculados:');
            console.log('   - pageNum:', pageNum);
            console.log('   - limitNum:', limitNum);
            console.log('   - offset:', offset);
            
            // 3. Consulta SIMPLE sin placeholders problemáticos
            const sql = `SELECT * FROM games ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offset}`;
            
            console.log('   SQL final:', sql);
            
            const games = await query(sql); // Sin parámetros
            
            return {
                games,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total: total,
                    totalPages: Math.ceil(total / limitNum) || 1,
                    filters: filters
                }
            };
            
        } catch (error) {
            console.error('❌ Error en findAll simplificado:', error.message);
            
            // Último recurso: sin paginación
            const games = await query('SELECT * FROM games ORDER BY created_at DESC LIMIT 10');
            
            return {
                games,
                pagination: {
                    page: 1,
                    limit: 10,
                    total: games.length,
                    totalPages: 1
                }
            };
        }
    },

    /**
     * Buscar juegos por nombre (búsqueda)
     */
    async searchByName(searchTerm, page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            const searchParam = `%${searchTerm}%`;
            
            const sql = `
                SELECT * FROM games 
                WHERE name LIKE ? OR description LIKE ?
                ORDER BY name ASC
                LIMIT ? OFFSET ?
            `;
            
            const countSql = `
                SELECT COUNT(*) as total FROM games 
                WHERE name LIKE ? OR description LIKE ?
            `;
            
            const [games, countResult] = await Promise.all([
                query(sql, [searchParam, searchParam, parseInt(limit), parseInt(offset)]),
                query(countSql, [searchParam, searchParam])
            ]);
            
            const total = countResult[0]?.total || 0;
            
            return {
                games,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: total,
                    totalPages: Math.ceil(total / limit),
                    searchTerm: searchTerm
                }
            };
            
        } catch (error) {
            console.error('Error en GameModel.searchByName:', error.message);
            throw error;
        }
    },

    /**
     * Actualizar juego
     */
    async update(id, gameData) {
        try {
            // Verificar que el juego exista
            const existingGame = await this.findById(id);
            if (!existingGame) {
                throw new Error('Juego no encontrado');
            }
            
            const updates = [];
            const params = [];
            
            if (gameData.name !== undefined) {
                updates.push('name = ?');
                params.push(gameData.name);
            }
            
            if (gameData.description !== undefined) {
                updates.push('description = ?');
                params.push(gameData.description);
            }
            
            if (gameData.price !== undefined) {
                if (gameData.price <= 0) {
                    throw new Error('El precio debe ser mayor a 0');
                }
                updates.push('price = ?');
                params.push(parseFloat(gameData.price));
            }
            
            if (gameData.key_code !== undefined) {
                // Verificar que el nuevo código no exista en otro juego
                const gameWithKey = await this.findByKeyCode(gameData.key_code);
                if (gameWithKey && gameWithKey.id !== parseInt(id)) {
                    throw new Error('El código de llave ya existe en otro juego');
                }
                updates.push('key_code = ?');
                params.push(gameData.key_code);
            }
            
            if (gameData.stock !== undefined) {
                if (gameData.stock < 0) {
                    throw new Error('El stock no puede ser negativo');
                }
                updates.push('stock = ?');
                params.push(parseInt(gameData.stock));
            }
            
            if (gameData.image_url !== undefined) {
                updates.push('image_url = ?');
                params.push(gameData.image_url);
            }
            
            if (gameData.category !== undefined) {
                updates.push('category = ?');
                params.push(gameData.category);
            }
            
            if (gameData.platform !== undefined) {
                updates.push('platform = ?');
                params.push(gameData.platform);
            }
            
            if (updates.length === 0) {
                throw new Error('No hay datos para actualizar');
            }
            
            params.push(id);
            
            const sql = `
                UPDATE games 
                SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP 
                WHERE id = ?
            `;
            
            await query(sql, params);
            
            // Retornar juego actualizado
            return await this.findById(id);
            
        } catch (error) {
            console.error('Error en GameModel.update:', error.message);
            throw error;
        }
    },

    /**
     * Eliminar juego
     */
    async delete(id) {
        try {
            // Verificar que el juego exista
            const game = await this.findById(id);
            if (!game) {
                throw new Error('Juego no encontrado');
            }
            
            const sql = 'DELETE FROM games WHERE id = ?';
            await query(sql, [id]);
            
            return {
                success: true,
                message: 'Juego eliminado correctamente',
                deletedGame: game
            };
            
        } catch (error) {
            console.error('Error en GameModel.delete:', error.message);
            throw error;
        }
    },

    /**
     * Disminuir stock (para compras)
     */
    async decreaseStock(id, quantity = 1) {
        try {
            if (quantity <= 0) {
                throw new Error('La cantidad debe ser mayor a 0');
            }
            
            return await transaction(async (connection) => {
                // Verificar stock disponible con bloqueo de fila
                const [games] = await connection.execute(
                    'SELECT stock FROM games WHERE id = ? FOR UPDATE',
                    [id]
                );
                
                if (games.length === 0) {
                    throw new Error('Juego no encontrado');
                }
                
                const currentStock = games[0].stock;
                if (currentStock < quantity) {
                    throw new Error(`Stock insuficiente. Disponible: ${currentStock}`);
                }
                
                // Disminuir stock
                const newStock = currentStock - quantity;
                await connection.execute(
                    'UPDATE games SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
                    [newStock, id]
                );
                
                return {
                    success: true,
                    id: id,
                    oldStock: currentStock,
                    newStock: newStock,
                    quantitySold: quantity,
                    message: 'Stock actualizado correctamente'
                };
            });
            
        } catch (error) {
            console.error('Error en GameModel.decreaseStock:', error.message);
            throw error;
        }
    },

    /**
     * Aumentar stock
     */
    async increaseStock(id, quantity = 1) {
        try {
            if (quantity <= 0) {
                throw new Error('La cantidad debe ser mayor a 0');
            }
            
            const sql = 'UPDATE games SET stock = stock + ? WHERE id = ?';
            await query(sql, [quantity, id]);
            
            return await this.findById(id);
            
        } catch (error) {
            console.error('Error en GameModel.increaseStock:', error.message);
            throw error;
        }
    },

    /**
     * Buscar juegos por categoría
     */
    async findByCategory(category, limit = 10) {
        try {
            const sql = `
                SELECT * FROM games 
                WHERE category = ? AND stock > 0 
                ORDER BY created_at DESC 
                LIMIT ?
            `;
            
            const games = await query(sql, [category, parseInt(limit)]);
            return games;
            
        } catch (error) {
            console.error('Error en GameModel.findByCategory:', error.message);
            throw error;
        }
    },

    /**
     * Obtener juegos más populares (con menos stock)
     */
    async getPopular(limit = 5) {
        try {
            const sql = `
                SELECT * FROM games 
                WHERE stock > 0 
                ORDER BY stock ASC, created_at DESC 
                LIMIT ?
            `;
            
            const games = await query(sql, [parseInt(limit)]);
            return games;
            
        } catch (error) {
            console.error('Error en GameModel.getPopular:', error.message);
            throw error;
        }
    },

    /**
     * Obtener estadísticas
     */
    async getStats() {
        try {
            const sql = `
                SELECT 
                    COUNT(*) as total_games,
                    SUM(stock) as total_stock,
                    AVG(price) as average_price,
                    MIN(price) as min_price,
                    MAX(price) as max_price,
                    COUNT(DISTINCT category) as categories_count,
                    COUNT(DISTINCT platform) as platforms_count
                FROM games
            `;
            
            const [stats] = await query(sql);
            return stats || {};
            
        } catch (error) {
            console.error('Error en GameModel.getStats:', error.message);
            throw error;
        }
    },

    /**
     * Verificar disponibilidad de stock
     */
    async checkAvailability(id, quantity = 1) {
        try {
            const game = await this.findById(id);
            if (!game) {
                throw new Error('Juego no encontrado');
            }
            
            return {
                available: game.stock >= quantity,
                currentStock: game.stock,
                required: quantity,
                game: game.name
            };
            
        } catch (error) {
            console.error('Error en GameModel.checkAvailability:', error.message);
            throw error;
        }
    }
};

module.exports = GameModel;