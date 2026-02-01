// backend/models/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// Configuración del pool de conexiones
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pixelkeys_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true, // Importante para manejar precios decimales
    supportBigNumbers: true
});

/**
 * Función para ejecutar queries SQL
 * @param {string} sql - Consulta SQL
 * @param {Array} params - Parámetros para la consulta
 * @returns {Promise<Array>} Resultados de la consulta
 */
const query = async (sql, params = []) => {
    const connection = await pool.getConnection();
    try {
        // Asegurar que params sea un array
        const safeParams = Array.isArray(params) ? params : [params];
        
        // Debug detallado
        console.log('🔍 SQL DEBUG:');
        console.log('   SQL:', sql);
        console.log('   Params:', safeParams);
        console.log('   Params length:', safeParams.length);
        console.log('   Params types:', safeParams.map(p => `${p} (${typeof p})`));
        
        // Asegurar que todos los parámetros sean primitivos válidos
        const validatedParams = safeParams.map(param => {
            if (param === undefined) return null;
            if (param === null) return null;
            if (typeof param === 'number') return param;
            if (typeof param === 'string') return param;
            if (typeof param === 'boolean') return param ? 1 : 0;
            return String(param);
        });
        
        console.log('   Validated params:', validatedParams);
        
        const [results] = await connection.execute(sql, validatedParams);
        console.log('   ✅ Query exitosa, resultados:', results.length);
        return results;
    } catch (error) {
        console.error('❌ Error en query MySQL:');
        console.error('   SQL:', sql);
        console.error('   Params originales:', params);
        console.error('   Params como array:', Array.isArray(params) ? params : [params]);
        console.error('   Error message:', error.message);
        console.error('   Error code:', error.code);
        console.error('   Error errno:', error.errno);
        console.error('   Error sqlState:', error.sqlState);
        console.error('   Error sqlMessage:', error.sqlMessage);
        throw error;
    } finally {
        connection.release();
    }
};

/**
 * Función para ejecutar transacciones
 * @param {Function} operations - Función con operaciones a ejecutar en transacción
 * @returns {Promise<any>} Resultado de las operaciones
 */
const transaction = async (operations) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await operations(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        console.error('❌ Error en transacción:', error.message);
        throw error;
    } finally {
        connection.release();
    }
};

/**
 * Función para probar la conexión
 * @returns {Promise<boolean>} True si la conexión es exitosa
 */
const testConnection = async () => {
    try {
        await query('SELECT 1');
        console.log('✅ Conexión a MySQL establecida correctamente');
        return true;
    } catch (error) {
        console.error('❌ Error de conexión a MySQL:', error.message);
        return false;
    }
};

module.exports = {
    query,
    transaction,
    pool,
    testConnection
};