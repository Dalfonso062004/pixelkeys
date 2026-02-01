// backend/routes/index.js
const authRoutes = require('./authRoutes');
const gameRoutes = require('./gameRoutes');
const orderRoutes = require('./orderRoutes');
const userRoutes = require('./userRoutes');

module.exports = {
    authRoutes,
    gameRoutes,
    orderRoutes,
    userRoutes
};