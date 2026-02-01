// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const { UserModel } = require('../models');

/**
 * Middleware para verificar token JWT
 */
const authenticateJWT = async (req, res, next) => {
    try {
        // Obtener token del header
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Acceso no autorizado. Token requerido.'
            });
        }

        const token = authHeader.split(' ')[1];

        // Verificar y decodificar token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'pixelkeys_secret_key');
        
        // Buscar usuario en la base de datos
        const user = await UserModel.findById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Usuario no encontrado. Token inválido.'
            });
        }

        // Adjuntar usuario al request
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role
        };
        
        next();
        
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Token inválido'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expirado'
            });
        }
        
        console.error('Error en autenticación JWT:', error);
        res.status(500).json({
            success: false,
            message: 'Error en autenticación'
        });
    }
};

/**
 * Middleware para verificar si es administrador
 */
const isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Acceso denegado. Se requieren permisos de administrador.'
        });
    }
    next();
};

/**
 * Middleware para verificar si es usuario regular o admin
 */
const isUserOrAdmin = (req, res, next) => {
    if (req.user.role !== 'user' && req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Acceso denegado. Se requieren permisos de usuario.'
        });
    }
    next();
};

/**
 * Generar token JWT
 */
const generateToken = (userId, email, role) => {
    return jwt.sign(
        { 
            userId, 
            email, 
            role 
        },
        process.env.JWT_SECRET || 'pixelkeys_secret_key',
        { expiresIn: '24h' }
    );
};

module.exports = {
    authenticateJWT,
    isAdmin,
    isUserOrAdmin,
    generateToken
};