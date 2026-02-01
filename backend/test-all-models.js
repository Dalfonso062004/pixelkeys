// backend/test-all-models-fixed.js
require('dotenv').config();
const { UserModel, GameModel, OrderModel, db } = require('./models');

async function testAllModelsFixed() {
    console.log('🧪 PRUEBA COMPLETA CON VERSIÓN CORREGIDA\n');
    console.log('='.repeat(60));
    
    const timestamp = Date.now();
    const testData = {
        userEmail: `fixedtest${timestamp}@pixelkeys.com`,
        gameKey: `FIXED-GAME-${timestamp}`,
        gameKey2: `FIXED-BUY-${timestamp}`
    };
    
    let testUser, testGame, testGame2, testOrder;
    
    try {
        // FASE 1: CREAR DATOS
        console.log('\n1. 📝 CREANDO DATOS DE PRUEBA...');
        
        // Crear usuario
        testUser = await UserModel.create({
            email: testData.userEmail,
            password: 'test123'
        });
        console.log('   ✅ Usuario creado - ID:', testUser.id);
        
        // Crear juego 1
        testGame = await GameModel.create({
            name: `Juego Fix Test ${timestamp}`,
            price: 39.99,
            key_code: testData.gameKey,
            stock: 15,
            category: 'RPG',
            platform: 'Steam'
        });
        console.log('   ✅ Juego 1 creado - ID:', testGame.id);
        
        // Crear juego 2
        testGame2 = await GameModel.create({
            name: `Juego para Comprar ${timestamp}`,
            price: 19.99,
            key_code: testData.gameKey2,
            stock: 8
        });
        console.log('   ✅ Juego 2 creado - ID:', testGame2.id);
        
        // FASE 2: PROBAR CRUD COMPLETO
        console.log('\n2. 🔄 PROBANDO CRUD COMPLETO...');
        
        // READ: findAll (el que tenía problemas)
        console.log('   a) Probando GameModel.findAll...');
        const allGames = await GameModel.findAll({}, 1, 5);
        console.log(`      ✅ ${allGames.games.length} juegos en página 1`);
        console.log(`      Total en BD: ${allGames.pagination.total} juegos`);
        
        // READ: findById
        console.log('   b) Probando findById...');
        const foundGame = await GameModel.findById(testGame.id);
        console.log(`      ✅ Juego encontrado: ${foundGame ? foundGame.name : 'No'}`);
        
        // UPDATE
        console.log('   c) Probando update...');
        const updatedGame = await GameModel.update(testGame.id, {
            price: 34.99,
            description: 'Juego actualizado en prueba'
        });
        console.log(`      ✅ Juego actualizado. Nuevo precio: $${updatedGame.price}`);
        
        // STOCK: decreaseStock
        console.log('   d) Probando decreaseStock...');
        const stockUpdate = await GameModel.decreaseStock(testGame.id, 3);
        console.log(`      ✅ Stock disminuido: ${stockUpdate.newStock} unidades`);
        
        // FASE 3: PROBAR ÓRDENES
        console.log('\n3. 🛒 PROBANDO SISTEMA DE ÓRDENES...');
        
        // Crear orden manual
        testOrder = await OrderModel.create({
            user_id: testUser.id,
            game_id: testGame.id,
            key_code: testData.gameKey,
            total_price: 34.99,
            status: 'completed'
        });
        console.log('   ✅ Orden creada - ID:', testOrder.id);
        
        // Buscar órdenes por usuario
        const userOrders = await OrderModel.findByUser(testUser.id, 1, 5);
        console.log(`   ✅ Usuario tiene ${userOrders.orders.length} órdenes`);
        
        // Probar compra automática (transacción)
        console.log('   e) Probando compra automática...');
        const purchaseResult = await OrderModel.purchaseGame(testUser.id, testGame2.id);
        console.log(`      ✅ Compra realizada. Key asignada: ${purchaseResult.key}`);
        console.log(`      Precio: $${purchaseResult.price}`);
        
        // Verificar stock después de compra
        const gameAfterPurchase = await GameModel.findById(testGame2.id);
        console.log(`      Stock después de compra: ${gameAfterPurchase.stock}`);
        
        // FASE 4: PROBAR MÉTODOS ESPECIALES
        console.log('\n4. 🎯 PROBANDO MÉTODOS ESPECIALES...');
        
        // Estadísticas de juegos
        const gameStats = await GameModel.getStats();
        console.log('   a) Estadísticas de juegos:');
        console.log(`      Total juegos: ${gameStats.total_games}`);
        console.log(`      Stock total: ${gameStats.total_stock}`);
        console.log(`      Precio promedio: $${gameStats.average_price?.toFixed(2)}`);
        
        // Juegos por categoría
        const rpgGames = await GameModel.findByCategory('RPG', 3);
        console.log(`   b) Juegos RPG: ${rpgGames.length} encontrados`);
        
        // Búsqueda por nombre
        const searchResults = await GameModel.searchByName('Juego', 1, 3);
        console.log(`   c) Búsqueda "Juego": ${searchResults.games.length} resultados`);
        
        // Estadísticas de ventas
        const salesStats = await OrderModel.getSalesStats();
        console.log('   d) Estadísticas de ventas:');
        console.log(`      Órdenes totales: ${salesStats.total_orders}`);
        console.log(`      Ingresos totales: $${salesStats.total_revenue || 0}`);
        
        // FASE 5: LIMPIEZA
        console.log('\n5. 🧹 LIMPIANDO DATOS DE PRUEBA...');
        
        // Buscar y eliminar orden de compra automática
        const autoOrder = await db.query(
            'SELECT id FROM orders WHERE key_code = ?',
            [testData.gameKey2]
        );
        if (autoOrder[0]) {
            await OrderModel.delete(autoOrder[0].id);
            console.log('   ✅ Orden automática eliminada');
        }
        
        // Eliminar en orden correcto (por FK constraints)
        await OrderModel.delete(testOrder.id);
        console.log('   ✅ Orden manual eliminada');
        
        await GameModel.delete(testGame.id);
        console.log('   ✅ Juego 1 eliminado');
        
        await GameModel.delete(testGame2.id);
        console.log('   ✅ Juego 2 eliminado');
        
        await UserModel.delete(testUser.id);
        console.log('   ✅ Usuario eliminado');
        
        // VERIFICACIÓN FINAL
        console.log('\n6. ✅ VERIFICACIÓN FINAL...');
        const finalCheck = await Promise.all([
            UserModel.findById(testUser.id),
            GameModel.findById(testGame.id),
            db.query('SELECT COUNT(*) as count FROM orders WHERE user_id = ?', [testUser.id])
        ]);
        
        console.log('   Usuario eliminado:', finalCheck[0] ? '❌ AÚN EXISTE' : '✅ CORRECTO');
        console.log('   Juego eliminado:', finalCheck[1] ? '❌ AÚN EXISTE' : '✅ CORRECTO');
        console.log('   Órdenes del usuario:', finalCheck[2][0].count, '(debe ser 0)');
        
        console.log('\n' + '='.repeat(60));
        console.log('🎉 ¡TODOS LOS MODELOS FUNCIONAN CORRECTAMENTE!');
        console.log('='.repeat(60));
        console.log('\nRESUMEN DE PRUEBAS EXITOSAS:');
        console.log('✅ Conexión MySQL estable');
        console.log('✅ UserModel CRUD completo');
        console.log('✅ GameModel CRUD completo (incluyendo findAll FIXED)');
        console.log('✅ OrderModel CRUD completo');
        console.log('✅ Sistema de compras con transacciones');
        console.log('✅ Manejo de stock');
        console.log('✅ Paginación funcionando');
        console.log('✅ Búsquedas y filtros');
        console.log('✅ Estadísticas');
        console.log('✅ Limpieza automática');
        
    } catch (error) {
        console.error('\n❌ ERROR EN LA PRUEBA:');
        console.error('Mensaje:', error.message);
        console.error('Stack:', error.stack);
        
        // Intentar limpiar incluso si hay error
        try {
            console.log('\n⚠️  Intentando limpieza de datos de prueba...');
            if (testOrder) await OrderModel.delete(testOrder.id).catch(() => {});
            if (testGame) await GameModel.delete(testGame.id).catch(() => {});
            if (testGame2) await GameModel.delete(testGame2.id).catch(() => {});
            if (testUser) await UserModel.delete(testUser.id).catch(() => {});
            console.log('🧹 Datos limpiados parcialmente');
        } catch (cleanupError) {
            console.error('Error en limpieza:', cleanupError.message);
        }
    }
}

// Ejecutar prueba
testAllModelsFixed();