// backend/test-controllers.js
require('dotenv').config();
const request = require('supertest');
const app = require('./server');

async function testControllers() {
    console.log('🧪 Probando controladores con supertest\n');
    
    let authToken = '';
    let adminToken = '';
    let testUserId = '';
    let testGameId = '';
    let testOrderId = '';
    
    try {
        // 1. Probar rutas públicas
        console.log('1. 🔓 Probando rutas públicas...');
        
        const healthRes = await request(app).get('/api/health');
        console.log(`   ✅ Health check: ${healthRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        const gamesRes = await request(app).get('/api/games?limit=3');
        console.log(`   ✅ GET /api/games: ${gamesRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // 2. Registrar usuario
        console.log('\n2. 📝 Registrando usuario de prueba...');
        const timestamp = Date.now();
        const userEmail = `test${timestamp}@pixelkeys.com`;
        
        const registerRes = await request(app)
            .post('/api/auth/register')
            .send({
                email: userEmail,
                password: 'test123'
            });
        
        if (registerRes.status === 201) {
            console.log(`   ✅ Usuario registrado: ${userEmail}`);
            authToken = registerRes.body.data.token;
            testUserId = registerRes.body.data.userId;
        } else {
            console.log(`   ❌ Error en registro: ${registerRes.body.message}`);
        }
        
        // 3. Login
        console.log('\n3. 🔐 Probando login...');
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: userEmail,
                password: 'test123'
            });
        
        if (loginRes.status === 200) {
            console.log(`   ✅ Login exitoso`);
            authToken = loginRes.body.data.token;
        } else {
            console.log(`   ❌ Error en login: ${loginRes.body.message}`);
        }
        
        // 4. Probar rutas protegidas
        console.log('\n4. 🔐 Probando rutas protegidas...');
        
        // Perfil de usuario
        const profileRes = await request(app)
            .get('/api/auth/profile')
            .set('Authorization', `Bearer ${authToken}`);
        
        console.log(`   ✅ GET /api/auth/profile: ${profileRes.status === 200 ? 'PASS' : 'FAIL'}`);
        
        // 5. Login como admin (si existe)
        console.log('\n5. ⚡ Probando como admin...');
        
        // Intentar login con admin por defecto
        const adminLoginRes = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'admin@pixelkeys.com',
                password: 'admin123'
            });
        
        if (adminLoginRes.status === 200 && adminLoginRes.body.data.role === 'admin') {
            adminToken = adminLoginRes.body.data.token;
            console.log(`   ✅ Login como admin exitoso`);
            
            // Crear juego como admin
            const createGameRes = await request(app)
                .post('/api/games')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    name: `Juego Test ${timestamp}`,
                    price: 29.99,
                    key_code: `TEST-${timestamp}`,
                    stock: 10,
                    category: 'Test',
                    platform: 'Steam'
                });
            
            if (createGameRes.status === 201) {
                testGameId = createGameRes.body.gameId;
                console.log(`   ✅ Juego creado: ID ${testGameId}`);
                
                // Listar usuarios (solo admin)
                const usersRes = await request(app)
                    .get('/api/users')
                    .set('Authorization', `Bearer ${adminToken}`);
                
                console.log(`   ✅ GET /api/users (admin): ${usersRes.status === 200 ? 'PASS' : 'FAIL'}`);
                
            } else {
                console.log(`   ❌ Error creando juego: ${createGameRes.body.message}`);
            }
        } else {
            console.log(`   ⚠️  No se pudo hacer login como admin (crea usuario admin primero)`);
        }
        
        // 6. Probar compra (si hay juego y usuario)
        if (authToken && testGameId) {
            console.log('\n6. 🛒 Probando compra...');
            
            const purchaseRes = await request(app)
                .post('/api/orders')
                .set('Authorization', `Bearer ${authToken}`)
                .send({
                    game_id: testGameId
                });
            
            if (purchaseRes.status === 201) {
                testOrderId = purchaseRes.body.data.orderId;
                console.log(`   ✅ Compra realizada: Orden ID ${testOrderId}`);
                console.log(`   Key asignada: ${purchaseRes.body.data.key}`);
            } else {
                console.log(`   ❌ Error en compra: ${purchaseRes.body.message}`);
            }
        }
        
        // 7. Limpieza (si hay admin token)
        if (adminToken) {
            console.log('\n7. 🧹 Limpiando datos de prueba...');
            
            if (testOrderId) {
                const deleteOrderRes = await request(app)
                    .delete(`/api/orders/${testOrderId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                
                console.log(`   ✅ Orden eliminada: ${deleteOrderRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
            
            if (testGameId) {
                const deleteGameRes = await request(app)
                    .delete(`/api/games/${testGameId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                
                console.log(`   ✅ Juego eliminado: ${deleteGameRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
            
            // Eliminar usuario de prueba (excepto si es el único admin)
            if (testUserId && userEmail !== 'admin@pixelkeys.com') {
                const deleteUserRes = await request(app)
                    .delete(`/api/users/${testUserId}`)
                    .set('Authorization', `Bearer ${adminToken}`);
                
                console.log(`   ✅ Usuario eliminado: ${deleteUserRes.status === 200 ? 'PASS' : 'FAIL'}`);
            }
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('🎉 PRUEBAS COMPLETADAS');
        console.log('='.repeat(60));
        
    } catch (error) {
        console.error('\n❌ Error en pruebas:', error.message);
        console.error(error.stack);
    }
}

// Si se ejecuta directamente
if (require.main === module) {
    testControllers();
}

module.exports = testControllers;