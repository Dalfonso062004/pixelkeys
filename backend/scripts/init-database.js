// backend/scripts/init-database.js
require('dotenv').config();
const { db, UserModel, GameModel } = require('../models');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
    console.log('🔄 Inicializando base de datos PixelKeys...\n');
    
    try {
        // 1. Probar conexión
        console.log('1. 🔌 Probando conexión a MySQL...');
        await db.testConnection();
        console.log('   ✅ Conexión exitosa');
        
        // 2. Crear usuario admin si no existe
        console.log('\n2. 👑 Creando usuario administrador...');
        const adminEmail = 'admin@pixelkeys.com';
        const adminPassword = 'admin123';
        
        const existingAdmin = await UserModel.findByEmail(adminEmail);
        
        if (!existingAdmin) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(adminPassword, salt);
            
            await db.query(
                'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
                [adminEmail, hashedPassword, 'admin']
            );
            console.log(`   ✅ Admin creado: ${adminEmail} / ${adminPassword}`);
        } else {
            console.log(`   ✅ Admin ya existe: ${adminEmail}`);
        }
        
        // 3. Crear juegos de ejemplo si no existen
        console.log('\n3. 🎮 Creando juegos de ejemplo...');
        const exampleGames = [
            {
                name: 'Cyberpunk 2077',
                description: 'Juego de rol de acción en mundo abierto futurista',
                price: 39.99,
                key_code: 'CP2077-001',
                stock: 25,
                category: 'RPG',
                platform: 'Steam',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2xpx.jpg'
            },
            {
                name: 'The Witcher 3: Wild Hunt',
                description: 'Juego de rol de fantasía épica',
                price: 29.99,
                key_code: 'WITCHER3-002',
                stock: 30,
                category: 'RPG',
                platform: 'GOG',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1r76.jpg'
            },
            {
                name: 'Red Dead Redemption 2',
                description: 'Aventura del viejo oeste en mundo abierto',
                price: 49.99,
                key_code: 'RDR2-003',
                stock: 15,
                category: 'Action',
                platform: 'Rockstar',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2jxl.jpg'
            },
            {
                name: 'Elden Ring',
                description: 'Juego de acción y fantasía de mundo abierto',
                price: 59.99,
                key_code: 'ELDEN-004',
                stock: 20,
                category: 'Action',
                platform: 'Steam',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg'
            },
            {
                name: 'Minecraft',
                description: 'Juego de construcción y aventura sandbox',
                price: 26.95,
                key_code: 'MC-005',
                stock: 50,
                category: 'Sandbox',
                platform: 'Mojang',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2ek6.jpg'
            },
            {
                name: 'Grand Theft Auto V',
                description: 'Juego de acción y aventura en mundo abierto',
                price: 29.99,
                key_code: 'GTA5-006',
                stock: 40,
                category: 'Action',
                platform: 'Rockstar',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co2eha.jpg'
            },
            {
                name: 'Counter-Strike 2',
                description: 'Juego de disparos táctico en primera persona',
                price: 0.00,
                key_code: 'CS2-007',
                stock: 100,
                category: 'FPS',
                platform: 'Steam',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co6bxd.jpg'
            },
            {
                name: 'The Legend of Zelda: Breath of the Wild',
                description: 'Aventura de acción en mundo abierto',
                price: 59.99,
                key_code: 'ZELDA-008',
                stock: 10,
                category: 'Adventure',
                platform: 'Nintendo',
                image_url: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1r6q.jpg'
            }
        ];
        
        let gamesCreated = 0;
        for (const game of exampleGames) {
            try {
                // Verificar si el juego ya existe
                const existingGame = await GameModel.findByKeyCode(game.key_code);
                if (!existingGame) {
                    await GameModel.create(game);
                    gamesCreated++;
                }
            } catch (error) {
                // Ignorar errores de duplicados
                if (!error.message.includes('código de llave ya existe')) {
                    console.log(`   ⚠️  Error creando juego ${game.name}: ${error.message}`);
                }
            }
        }
        
        console.log(`   ✅ ${gamesCreated} juegos de ejemplo creados/verificados`);
        
        // 4. Verificar estado final
        console.log('\n4. 📊 Estado final de la base de datos:');
        
        // Destructure properly
        const [userCount] = await db.query('SELECT COUNT(*) as total FROM users');
        const [gameCount] = await db.query('SELECT COUNT(*) as total FROM games');
        const [orderCount] = await db.query('SELECT COUNT(*) as total FROM orders');

        console.log(`Usuarios: ${userCount.total}`);
        console.log(`Juegos: ${gameCount.total}`);
        console.log(`Órdenes: ${orderCount.total}`);
        
        console.log('\n' + '='.repeat(60));
        console.log('🎉 BASE DE DATOS INICIALIZADA EXITOSAMENTE');
        console.log('='.repeat(60));
        console.log('\n🔑 Credenciales para probar:');
        console.log('   Admin: admin@pixelkeys.com / admin123');
        console.log('\n🌐 Endpoints principales:');
        console.log('   • GET  http://localhost:3000/api/health');
        console.log('   • GET  http://localhost:3000/api/games');
        console.log('   • POST http://localhost:3000/api/auth/login');
        console.log('='.repeat(60));
        
    } catch (error) {
        console.error('\n❌ Error inicializando base de datos:', error.message);
        console.error('Stack:', error.stack);
        console.log('\n🔧 Solución:');
        console.log('1. Asegúrate de que MySQL esté corriendo');
        console.log('2. Crea la base de datos: CREATE DATABASE pixelkeys_db;');
        console.log('3. Verifica las credenciales en .env');
        process.exit(1);
    }
}

// Ejecutar si se llama directamente
if (require.main === module) {
    initializeDatabase();
}

module.exports = initializeDatabase;