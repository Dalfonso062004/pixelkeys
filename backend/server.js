// backend/server.js - VERSIÓN CON RUTAS SEPARADAS
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({
  path: process.env.NODE_ENV === 'production' 
    ? '.env.production' 
    : '.env'
});

// Importar rutas
const { 
    authRoutes, 
    gameRoutes, 
    orderRoutes, 
    userRoutes 
} = require('./routes');

// Importar utilidades de base de datos
const { db } = require('./models');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL || 'https://pixelkeys.vercel.app'
    : 'http://localhost:5500',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Manejar preflight requests
app.options('*', cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware para logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// Servir archivos estáticos para el frontend (si está en la misma carpeta)
app.use(express.static(path.join(__dirname, '../frontend')));

// ==================== RUTAS DE LA API ====================

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'API de PixelKeys - Tienda de llaves digitales',
        version: '1.0.0',
        documentation: {
            auth: '/api/auth',
            games: '/api/games',
            orders: '/api/orders',
            users: '/api/users'
        }
    });
});

// Verificar estado del servidor
app.get('/api/health', async (req, res) => {
    try {
        const isConnected = await db.testConnection();
        
        res.json({
            success: true,
            status: 'healthy',
            timestamp: new Date().toISOString(),
            database: isConnected ? 'connected' : 'disconnected',
            uptime: process.uptime(),
            memory: process.memoryUsage()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            status: 'unhealthy',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Usar rutas separadas
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);

// ==================== MANEJO DE ERRORES ====================

// Ruta no encontrada
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
        suggestion: 'Consulta / para ver los endpoints disponibles'
    });
});

// Manejador de errores global
app.use((err, req, res, next) => {
    console.error('❌ Error global del servidor:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        body: req.body
    });
    
    // Si el error ya tiene un código de estado, usarlo
    const statusCode = err.statusCode || 500;
    
    res.status(statusCode).json({
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? {
            message: err.message,
            stack: err.stack
        } : undefined,
        timestamp: new Date().toISOString()
    });
});

// ==================== INICIAR SERVIDOR ====================

const server = app.listen(PORT, async () => {
    console.log('='.repeat(60));
    console.log(`🚀 Servidor PixelKeys iniciado`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📁 Entorno: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🗄️  Base de datos: ${process.env.DB_NAME || 'pixelkeys_db'}`);
    console.log('='.repeat(60));
    
    // Probar conexión a la base de datos
    try {
        await db.testConnection();
        console.log('✅ Base de datos conectada correctamente');
    } catch (error) {
        console.error('❌ Error conectando a la base de datos:', error.message);
        console.log('⚠️  Verifica que MySQL esté corriendo y las credenciales sean correctas');
    }
    
    console.log('\n📋 Endpoints disponibles:');
    console.log('  🔓 Públicos:');
    console.log('    • GET  /                    - Información de la API');
    console.log('    • GET  /api/health          - Estado del servidor');
    console.log('    • POST /api/auth/register   - Registrar usuario');
    console.log('    • POST /api/auth/login      - Iniciar sesión');
    console.log('    • GET  /api/games           - Listar juegos');
    console.log('    • GET  /api/games/:id       - Ver juego específico');
    console.log('  🔐 Protegidos (Usuario):');
    console.log('    • GET  /api/auth/profile    - Perfil de usuario');
    console.log('    • PUT  /api/auth/profile    - Actualizar perfil');
    console.log('    • POST /api/orders          - Realizar compra');
    console.log('    • GET  /api/orders          - Mis órdenes');
    console.log('  ⚡ Protegidos (Admin):');
    console.log('    • POST /api/games           - Crear juego');
    console.log('    • PUT  /api/games/:id       - Actualizar juego');
    console.log('    • DEL  /api/games/:id       - Eliminar juego');
    console.log('    • GET  /api/users           - Listar usuarios');
    console.log('    • GET  /api/orders/all      - Todas las órdenes');
    console.log('='.repeat(60));
    console.log('💡 Usa Postman o cURL para probar los endpoints');
    console.log('🔑 Para probar como admin, usa: email: admin@pixelkeys.com, password: admin123');
    console.log('='.repeat(60));
});

// Manejar cierre elegante del servidor
process.on('SIGTERM', () => {
    console.log('SIGTERM recibido. Cerrando servidor...');
    server.close(() => {
        console.log('Servidor cerrado.');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT recibido. Cerrando servidor...');
    server.close(() => {
        console.log('Servidor cerrado.');
        process.exit(0);
    });
});

module.exports = app;