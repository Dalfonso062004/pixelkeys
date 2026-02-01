// backend/controllers/gameController.js
const { GameModel } = require('../models');

const gameController = {
    /**
     * Obtener todos los juegos
     */
    async getAllGames(req, res) {
        try {
            const { 
                page = 1, 
                limit = 10, 
                category, 
                platform, 
                minPrice, 
                maxPrice,
                inStock,
                search
            } = req.query;
            
            let result;
            
            // Si hay búsqueda, usar searchByName
            if (search && search.trim() !== '') {
                result = await GameModel.searchByName(search, page, limit);
            } else {
                // Usar filtros normales
                const filters = {};
                if (category) filters.category = category;
                if (platform) filters.platform = platform;
                if (minPrice) filters.minPrice = parseFloat(minPrice);
                if (maxPrice) filters.maxPrice = parseFloat(maxPrice);
                if (inStock === 'true') filters.inStock = true;
                
                result = await GameModel.findAll(filters, page, limit);
            }
            
            res.json({
                success: true,
                data: result.games,
                pagination: result.pagination,
                message: result.games.length > 0 ? 'Juegos encontrados' : 'No hay juegos disponibles'
            });
            
        } catch (error) {
            console.error('Error obteniendo juegos:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error al obtener juegos',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener juego por ID
     */
    async getGameById(req, res) {
        try {
            const game = await GameModel.findById(req.params.id);
            
            if (!game) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: game,
                message: 'Juego encontrado'
            });
            
        } catch (error) {
            console.error('Error obteniendo juego:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error al obtener el juego',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Crear nuevo juego (solo admin)
     */
    async createGame(req, res) {
        try {
            const gameData = req.body;
            
            // Validaciones básicas
            if (!gameData.name || !gameData.price || !gameData.key_code) {
                return res.status(400).json({
                    success: false,
                    message: 'Nombre, precio y código de llave son requeridos'
                });
            }
            
            if (gameData.price <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'El precio debe ser mayor a 0'
                });
            }
            
            const game = await GameModel.create(gameData);
            
            res.status(201).json({
                success: true,
                message: 'Juego creado exitosamente',
                data: game,
                gameId: game.id
            });
            
        } catch (error) {
            console.error('Error creando juego:', error.message);
            
            if (error.message.includes('código de llave ya existe')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error creando juego',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Actualizar juego (solo admin)
     */
    async updateGame(req, res) {
        try {
            const gameId = req.params.id;
            const updateData = req.body;
            
            // Verificar que el juego exista
            const existingGame = await GameModel.findById(gameId);
            if (!existingGame) {
                return res.status(404).json({
                    success: false,
                    message: 'Juego no encontrado'
                });
            }
            
            const updatedGame = await GameModel.update(gameId, updateData);
            
            res.json({
                success: true,
                message: 'Juego actualizado exitosamente',
                data: updatedGame
            });
            
        } catch (error) {
            console.error('Error actualizando juego:', error.message);
            
            if (error.message.includes('código de llave ya existe')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error actualizando juego',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Eliminar juego (solo admin)
     */
    async deleteGame(req, res) {
        try {
            const gameId = req.params.id;
            
            const result = await GameModel.delete(gameId);
            
            res.json({
                success: true,
                message: result.message,
                data: result.deletedGame
            });
            
        } catch (error) {
            console.error('Error eliminando juego:', error.message);
            
            if (error.message.includes('Juego no encontrado')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error eliminando juego',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener juegos por categoría
     */
    async getGamesByCategory(req, res) {
        try {
            const { category } = req.params;
            const { limit = 10 } = req.query;
            
            const games = await GameModel.findByCategory(category, limit);
            
            res.json({
                success: true,
                data: games,
                message: games.length > 0 
                    ? `Juegos encontrados en categoría ${category}`
                    : `No hay juegos en la categoría ${category}`
            });
            
        } catch (error) {
            console.error('Error obteniendo juegos por categoría:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo juegos por categoría'
            });
        }
    },

    /**
     * Obtener juegos populares
     */
    async getPopularGames(req, res) {
        try {
            const { limit = 5 } = req.query;
            
            const games = await GameModel.getPopular(limit);
            
            res.json({
                success: true,
                data: games,
                message: 'Juegos populares obtenidos'
            });
            
        } catch (error) {
            console.error('Error obteniendo juegos populares:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo juegos populares'
            });
        }
    },

    /**
     * Obtener estadísticas de juegos
     */
    async getGameStats(req, res) {
        try {
            const stats = await GameModel.getStats();
            
            res.json({
                success: true,
                data: stats,
                message: 'Estadísticas obtenidas'
            });
            
        } catch (error) {
            console.error('Error obteniendo estadísticas:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo estadísticas'
            });
        }
    },

    /**
     * Verificar disponibilidad de stock
     */
    async checkStock(req, res) {
        try {
            const gameId = req.params.id;
            const { quantity = 1 } = req.query;
            
            const availability = await GameModel.checkAvailability(gameId, parseInt(quantity));
            
            res.json({
                success: true,
                data: availability,
                message: availability.available 
                    ? 'Stock disponible' 
                    : 'Stock insuficiente'
            });
            
        } catch (error) {
            console.error('Error verificando stock:', error.message);
            
            if (error.message.includes('Juego no encontrado')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error verificando stock'
            });
        }
    }
};

module.exports = gameController;