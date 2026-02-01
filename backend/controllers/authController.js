// backend/controllers/authController.js
const { UserModel } = require('../models');
const { generateToken } = require('../middleware/authMiddleware');
const bcrypt = require('bcryptjs');

const authController = {
    /**
     * Registrar nuevo usuario
     */
    async register(req, res) {
        try {
            const { email, password, role = 'user' } = req.body;
            
            // Validaciones básicas
            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email y contraseña son requeridos'
                });
            }
            
            if (password.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: 'La contraseña debe tener al menos 6 caracteres'
                });
            }
            
            // Crear usuario
            const user = await UserModel.create({ email, password, role });
            
            // Generar token
            const token = generateToken(user.id, user.email, user.role);
            
            res.status(201).json({
                success: true,
                message: 'Usuario registrado exitosamente',
                data: {
                    userId: user.id,
                    email: user.email,
                    role: user.role,
                    token
                }
            });
            
        } catch (error) {
            console.error('Error en registro:', error.message);
            
            if (error.message.includes('email ya está registrado')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error en el registro',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Iniciar sesión
     */
    async login(req, res) {
        try {
            const { email, password } = req.body;
            
            // Validaciones básicas
            if (!email || !password) {
                return res.status(400).json({
                    success: false,
                    message: 'Email y contraseña son requeridos'
                });
            }
            
            // Buscar usuario
            const user = await UserModel.findByEmail(email);
            
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }
            
            // Verificar contraseña
            const isValidPassword = await bcrypt.compare(password, user.password);
            
            if (!isValidPassword) {
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }
            
            // Generar token
            const token = generateToken(user.id, user.email, user.role);
            
            res.json({
                success: true,
                message: 'Login exitoso',
                data: {
                    userId: user.id,
                    email: user.email,
                    role: user.role,
                    token
                }
            });
            
        } catch (error) {
            console.error('Error en login:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error en el inicio de sesión',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener perfil del usuario actual
     */
    async getProfile(req, res) {
        try {
            const user = await UserModel.findById(req.user.id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }
            
            // No enviar la contraseña
            const { password, ...userData } = user;
            
            res.json({
                success: true,
                data: userData
            });
            
        } catch (error) {
            console.error('Error obteniendo perfil:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo perfil',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Actualizar perfil del usuario
     */
    async updateProfile(req, res) {
        try {
            const { email, password } = req.body;
            const userId = req.user.id;
            
            // No permitir cambiar role desde aquí
            const updateData = {};
            if (email) updateData.email = email;
            if (password) updateData.password = password;
            
            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No hay datos para actualizar'
                });
            }
            
            const updatedUser = await UserModel.update(userId, updateData);
            
            res.json({
                success: true,
                message: 'Perfil actualizado exitosamente',
                data: {
                    id: updatedUser.id,
                    email: updatedUser.email,
                    role: updatedUser.role
                }
            });
            
        } catch (error) {
            console.error('Error actualizando perfil:', error.message);
            
            if (error.message.includes('email ya está en uso')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error actualizando perfil',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Verificar token (para mantener sesión activa)
     */
    async verifyToken(req, res) {
        try {
            // Si el middleware de autenticación pasó, el token es válido
            const user = await UserModel.findById(req.user.id);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }
            
            res.json({
                success: true,
                message: 'Token válido',
                data: {
                    userId: user.id,
                    email: user.email,
                    role: user.role
                }
            });
            
        } catch (error) {
            console.error('Error verificando token:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error verificando token'
            });
        }
    }
};

module.exports = authController;