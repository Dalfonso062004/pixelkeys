// backend/config/database.js
const mysql = require('mysql2');
require('dotenv').config();

// Crear pool de conexiones (más eficiente)
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Convertir a promises para usar async/await
const promisePool = pool.promise();

module.exports = promisePool;