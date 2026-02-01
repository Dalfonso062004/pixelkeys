// backend/models/index.js
const { query, transaction, pool, testConnection } = require('./db');
const UserModel = require('./userModel');
const GameModel = require('./gameModel');
const OrderModel = require('./orderModel');

// Exportar todo en un objeto organizado
module.exports = {
    // Funciones de base de datos
    db: {
        query,
        transaction,
        pool,
        testConnection
    },
    
    // Modelos
    UserModel,
    GameModel,
    OrderModel,
    
    // Alias cortos (opcional)
    users: UserModel,
    games: GameModel,
    orders: OrderModel,
    
    // Función para inicializar conexión
    async initialize() {
        try {
            const isConnected = await testConnection();
            if (isConnected) {
                console.log('✅ Modelos inicializados correctamente');
                return true;
            } else {
                console.error('❌ Error al inicializar modelos');
                return false;
            }
        } catch (error) {
            console.error('❌ Error en initialize:', error.message);
            return false;
        }
    }
};