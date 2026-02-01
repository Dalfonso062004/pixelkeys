// backend/controllers/index.js
const authController = require('./authController');
const gameController = require('./gameController');
const orderController = require('./orderController');
const userController = require('./userController');

module.exports = {
    authController,
    gameController,
    orderController,
    userController
};