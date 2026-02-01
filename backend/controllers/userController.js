// backend/controllers/userController.js
const { UserModel } = require('../models');

const userController = {
    /**
     * Obtener todos los usuarios (solo admin)
     */
    async getAllUsers(req, res) {
        try {
            const { page = 1, limit = 10, role } = req.query;
            
            let result;
            
            if (role) {
                result = await UserModel.findByRole(role, page, limit);
            } else {
                result = await UserModel.findAll(page, limit);
            }
            
            res.json({
                success: true,
                data: result.users,
                pagination: result.pagination,
                message: 'Usuarios obtenidos exitosamente'
            });
            
        } catch (error) {
            console.error('Error obteniendo usuarios:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo usuarios',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Obtener usuario por ID (solo admin)
     */
    async getUserById(req, res) {
        try {
            const userId = req.params.id;
            
            const user = await UserModel.findById(userId);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'Usuario no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: user,
                message: 'Usuario encontrado'
            });
            
        } catch (error) {
            console.error('Error obteniendo usuario:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo usuario'
            });
        }
    },

    /**
     * Actualizar usuario (solo admin o el propio usuario)
     */
    async updateUser(req, res) {
        try {
            const userId = req.params.id;
            const updateData = req.body;
            
            // Verificar permisos
            if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
                return res.status(403).json({
                    success: false,
                    message: 'No tienes permiso para actualizar este usuario'
                });
            }
            
            // Si no es admin, no puede cambiar el rol
            if (req.user.role !== 'admin' && updateData.role) {
                delete updateData.role;
            }
            
            const updatedUser = await UserModel.update(userId, updateData);
            
            res.json({
                success: true,
                message: 'Usuario actualizado exitosamente',
                data: {
                    id: updatedUser.id,
                    email: updatedUser.email,
                    role: updatedUser.role
                }
            });
            
        } catch (error) {
            console.error('Error actualizando usuario:', error.message);
            
            if (error.message.includes('email ya está en uso')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error actualizando usuario',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    },

    /**
     * Eliminar usuario (solo admin)
     */
    async deleteUser(req, res) {
        try {
            const userId = req.params.id;
            
            // No permitir eliminarse a sí mismo
            if (req.user.id === parseInt(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'No puedes eliminar tu propia cuenta'
                });
            }
            
            const result = await UserModel.delete(userId);
            
            res.json({
                success: true,
                message: result.message,
                data: result.deletedUser
            });
            
        } catch (error) {
            console.error('Error eliminando usuario:', error.message);
            
            if (error.message.includes('Usuario no encontrado')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error eliminando usuario'
            });
        }
    },

    /**
     * Cambiar rol de usuario (solo admin)
     */
    async changeUserRole(req, res) {
        try {
            const userId = req.params.id;
            const { role } = req.body;
            
            if (!role) {
                return res.status(400).json({
                    success: false,
                    message: 'Nuevo rol es requerido'
                });
            }
            
            const validRoles = ['user', 'admin'];
            if (!validRoles.includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: 'Rol inválido. Debe ser "user" o "admin"'
                });
            }
            
            const updatedUser = await UserModel.changeRole(userId, role);
            
            res.json({
                success: true,
                message: `Rol actualizado a ${role}`,
                data: updatedUser
            });
            
        } catch (error) {
            console.error('Error cambiando rol:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error cambiando rol'
            });
        }
    },

    /**
     * Obtener estadísticas de usuarios (solo admin)
     */
    async getUserStats(req, res) {
        try {
            const { db } = require('../models');
            
            const [totalUsers] = await db.query('SELECT COUNT(*) as total FROM users');
            const [usersByRole] = await db.query('SELECT role, COUNT(*) as count FROM users GROUP BY role');
            const [recentUsers] = await db.query('SELECT COUNT(*) as recent FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)');
            
            const stats = {
                total: totalUsers[0].total,
                byRole: usersByRole,
                recent: recentUsers[0].recent,
                lastUpdated: new Date().toISOString()
            };
            
            res.json({
                success: true,
                data: stats,
                message: 'Estadísticas de usuarios obtenidas'
            });
            
        } catch (error) {
            console.error('Error obteniendo estadísticas de usuarios:', error.message);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo estadísticas de usuarios'
            });
        }
    }
};

module.exports = userController;