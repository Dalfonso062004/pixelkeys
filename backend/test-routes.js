// backend/test-routes.js
require('dotenv').config();
const request = require('supertest');
const app = require('./server');

async function testRoutes() {
    console.log('🧪 Probando rutas con supertest\n');
    
    let authToken = '';
    let adminToken = '';
    let testUserId = '';
    let testGameId = '';
    let testOrderId = '';
    const timestamp = Date.now();
    
    try {
        // 1. Probar ruta principal
        console.log('1. 🏠 Probando ruta principal...');
        const rootRes = await request(app).get('/');
        console.log(`   ✅ GET /: ${rootRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // 2. Probar health check
        console.log('\n2. ❤️  Probando health check...');
        const healthRes = await request(app).get('/api/health');
        console.log(`   ✅ GET /api/health: ${healthRes.status === 200 ? 'PASS' : 'FAIL'}`);
        console.log(`   Database: ${healthRes.body.database}`);
        
        // 3. Registrar usuario
        console.log('\n3. 📝 Probando registro de usuario...');
        const userEmail = `test${timestamp}@pixelkeys.com`;
        const registerRes = await request(app)
            .post('/api/auth/register')
            .send({
                email: userEmail,
                password: 'test123'
            });
        
        if (registerRes.status === 201) {
            console.log(`   ✅ POST /api/auth/register: PASS`);
            authToken = registerRes.body.data.token;
            testUserId = registerRes.body.data.userId;
        } else {
            console.log(`   ❌ POST /api/auth/register: FAIL - ${registerRes.body.message}`);
        }
        
        // 4. Probar login
        console.log('\n4. 🔐 Probando login...');
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: userEmail,
                password: 'test123'
            });
        
        if (loginRes.status === 200) {
            console.log(`   ✅ POST /api/auth/login: PASS`);
            authToken = loginRes.body.data.token;
        } else {
            console.log(`   ❌ POST /api/auth/login: FAIL - ${loginRes.body.message}`);
        }
        
        // 5. Probar rutas de juegos (públicas)
        console.log('\n5. 🎮 Probando rutas de juegos...');
        
        // Listar juegos
        const gamesRes = await request(app).get('/api/games?limit=3');
        console.log(`   ✅ GET /api/games: ${gamesRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // Buscar por categoría (si hay juegos)
        if (gamesRes.body.data && gamesRes.body.data.length > 0) {
            const firstGame = gamesRes.body.data[0];
            const categoryRes = await request(app).get(`/api/games/category/${encodeURIComponent(firstGame.category || 'Action')}`);
            console.log(`   ✅ GET /api/games/category/:category: ${categoryRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
            // Ver juego específico
            const gameRes = await request(app).get(`/api/games/${firstGame.id}`);
            console.log(`   ✅ GET /api/games/:id: ${gameRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
            // Verificar stock
            const stockRes = await request(app).get(`/api/games/${firstGame.id}/stock`);
            console.log(`   ✅ GET /api/games/:id/stock: ${stockRes.status === 200 ? 'PASS' : 'FAIL'}`);
        }
        
        // Juegos populares
        const popularRes = await request(app).get('/api/games/popular');
        console.log(`   ✅ GET /api/games/popular: ${popularRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // Estadísticas
        const statsRes = await request(app).get('/api/games/stats');
        console.log(`   ✅ GET /api/games/stats: ${statsRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // 6. Probar rutas protegidas de auth
        console.log('\n6. 👤 Probando rutas protegidas de auth...');
        
        // Perfil de usuario
        const profileRes = await request(app)
            .get('/api/auth/profile')
            .set('Authorization', `Bearer ${authToken}`);
        console.log(`   ✅ GET /api/auth/profile: ${profileRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // Verificar token
        const verifyRes = await request(app)
            .get('/api/auth/verify')
            .set('Authorization', `Bearer ${authToken}`);
        console.log(`   ✅ GET /api/auth/verify: ${verifyRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // 7. Login como admin
        console.log('\n7. ⚡ Probando como administrador...');
        const adminLoginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'admin@pixelkeys.com',
                password: 'admin123'
            });
        
        if (adminLoginRes.status === 200 && adminLoginRes.body.data.role === 'admin') {
            adminToken = adminLoginRes.body.data.token;
            console.log(`   ✅ Login como admin: PASS`);
            
            // 8. Probar rutas de admin (juegos)
            console.log('\n8. 🛠️  Probando rutas de admin (juegos)...');
            
            // Crear juego
            const createGameRes = await request(app)
                .post('/api/games')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    name: `Juego Test API ${timestamp}`,
                    description: 'Juego de prueba creado desde API',
                    price: 39.99,
                    key_code: `API-TEST-${timestamp}`,
                    stock: 15,
                    category: 'Test',
                    platform: 'Steam',
                    image_url: 'https://via.placeholder.com/300x200'
                });
            
            if (createGameRes.status === 201) {
                testGameId = createGameRes.body.gameId;
                console.log(`   ✅ POST /api/games: PASS (ID: ${testGameId})`);
                
                // Actualizar juego
                const updateGameRes = await request(app)
                    .put(`/api/games/${testGameId}`)
                    .set('Authorization', `Bearer ${adminToken}`)
                    .send({
                        price: 34.99,
                        description: 'Juego actualizado desde prueba'
                    });
                console.log(`   ✅ PUT /api/games/:id: ${updateGameRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
            
            // 9. Probar rutas de admin (usuarios)
            console.log('\n9. 👥 Probando rutas de admin (usuarios)...');
            
            // Listar usuarios
            const usersRes = await request(app)
                .get('/api/users')
                .set('Authorization', `Bearer ${adminToken}`);
            console.log(`   ✅ GET /api/users: ${usersRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
            // Estadísticas de usuarios
            const userStatsRes = await request(app)
                .get('/api/users/stats')
                .set('Authorization', `Bearer ${adminToken}`);
            console.log(`   ✅ GET /api/users/stats: ${userStatsRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
            // 10. Probar rutas de órdenes
            console.log('\n10. 🛒 Probando rutas de órdenes...');
            
            // Crear orden (compra) como usuario regular
            if (testGameId && authToken) {
                const orderRes = await request(app)
                    .post('/api/orders')
                    .set('Authorization', `Bearer ${authToken}`)
                    .send({
                        game_id: testGameId
                    });
                
                if (orderRes.status === 201) {
                    testOrderId = orderRes.body.data.orderId;
                    console.log(`   ✅ POST /api/orders: PASS (Orden ID: ${testOrderId})`);
                    
                    // Ver órdenes del usuario
                    const myOrdersRes = await request(app)
                        .get('/api/orders')
                        .set('Authorization', `Bearer ${authToken}`);
                    console.log(`   ✅ GET /api/orders: ${myOrdersRes.status === 200 ? 'PASS' : 'FAIL'}`);
                    
                    // Ver orden específica
                    const orderDetailRes = await request(app)
                        .get(`/api/orders/${testOrderId}`)
                        .set('Authorization', `Bearer ${authToken}`);
                    console.log(`   ✅ GET /api/orders/:id: ${orderDetailRes.status === 200 ? 'PASS' : 'FAIL'}`);
                }
            }
            
            // Rutas de admin para órdenes
            const allOrdersRes = await request(app)
                .get('/api/orders/all')
                .set('Authorization', `Bearer ${adminToken}`);
            console.log(`   ✅ GET /api/orders/all: ${allOrdersRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
            const salesStatsRes = await request(app)
                .get('/api/orders/stats/sales')
                .set('Authorization', `Bearer ${adminToken}`);
            console.log(`   ✅ GET /api/orders/stats/sales: ${salesStatsRes.status === 200 ? 'PASS' : 'FAIL'}`);
            
        } else {
            console.log(`   ⚠️  No se pudo hacer login como admin. Crea el usuario admin primero.`);
            console.log(`   📋 Email: admin@pixelkeys.com, Password: admin123`);
        }
        
        // 11. Limpieza de pruebas
        console.log('\n11. 🧹 Limpiando datos de prueba...');
        
        if (adminToken) {
            // Eliminar orden de prueba
            if (testOrderId) {
                const deleteOrderRes = await request(app)
                    .delete(`/api/orders/${testOrderId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                console.log(`   ✅ DELETE /api/orders/:id: ${deleteOrderRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
            
            // Eliminar juego de prueba
            if (testGameId) {
                const deleteGameRes = await request(app)
                    .delete(`/api/games/${testGameId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                console.log(`   ✅ DELETE /api/games/:id: ${deleteGameRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
            
            // Eliminar usuario de prueba (si no es admin)
            if (testUserId && userEmail !== 'admin@pixelkeys.com') {
                const deleteUserRes = await request(app)
                    .delete(`/api/users/${testUserId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                console.log(`   ✅ DELETE /api/users/:id: ${deleteUserRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('🎉 PRUEBAS DE RUTAS COMPLETADAS');
        console.log('='.repeat(60));
        console.log('\n📊 Resumen:');
        console.log(`   Usuario de prueba: ${userEmail}`);
        console.log(`   Token de usuario: ${authToken ? 'GENERADO' : 'NO GENERADO'}`);
        console.log(`   Token de admin: ${adminToken ? 'GENERADO' : 'NO GENERADO'}`);
        console.log(`   Juego creado: ${testGameId || 'NO CREADO'}`);
        console.log(`   Orden creada: ${testOrderId || 'NO CREADA'}`);
        console.log('='.repeat(60));
        
    } catch (error) {
        console.error('\n❌ Error en pruebas de rutas:', error.message);
        console.error(error.stack);
    }
}

// Si se ejecuta directamente
if (require.main === module) {
    testRoutes();
}

module.exports = testRoutes;