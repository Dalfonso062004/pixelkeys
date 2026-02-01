// backend/models/userModel.js
const { query, transaction } = require('./db');
const bcrypt = require('bcryptjs');

const UserModel = {
    /**
     * Crear un nuevo usuario
     */
    async create(userData) {
        try {
            const { email, password, role = 'user' } = userData;
            
            // Validar campos requeridos
            if (!email || !password) {
                throw new Error('Email y contraseña son requeridos');
            }
            
            // Validar formato de email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                throw new Error('Formato de email inválido');
            }
            
            // Verificar si el email ya existe
            const existingUser = await this.findByEmail(email);
            if (existingUser) {
                throw new Error('El email ya está registrado');
            }
            
            // Encriptar contraseña
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            
            // Insertar usuario
            const sql = `
                INSERT INTO users (email, password, role) 
                VALUES (?, ?, ?)
            `;
            
            const result = await query(sql, [email, hashedPassword, role]);
            
            return {
                id: result.insertId,
                email,
                role,
                message: 'Usuario registrado exitosamente'
            };
            
        } catch (error) {
            console.error('Error en UserModel.create:', error.message);
            throw error;
        }
    },

    /**
     * Buscar usuario por ID
     */
    async findById(id) {
        try {
            const sql = `
                SELECT id, email, role, created_at 
                FROM users 
                WHERE id = ?
            `;
            
            const users = await query(sql, [id]);
            return users[0] || null;
            
        } catch (error) {
            console.error('Error en UserModel.findById:', error.message);
            throw error;
        }
    },

    /**
     * Buscar usuario por email (incluye password para login)
     */
    async findByEmail(email) {
        try {
            const sql = 'SELECT * FROM users WHERE email = ?';
            const users = await query(sql, [email]);
            return users[0] || null;
        } catch (error) {
            console.error('Error en UserModel.findByEmail:', error.message);
            throw error;
        }
    },

    /**
     * Obtener todos los usuarios (con paginación)
     */
    async findAll(page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            
            // Consulta para usuarios
            const sql = `
                SELECT id, email, role, created_at 
                FROM users 
                ORDER BY created_at DESC 
                LIMIT ? OFFSET ?
            `;
            
            // Consulta para contar total
            const countSql = 'SELECT COUNT(*) as total FROM users';
            
            const [users, countResult] = await Promise.all([
                query(sql, [parseInt(limit), parseInt(offset)]),
                query(countSql)
            ]);
            
            const total = countResult[0]?.total || 0;
            
            return {
                users,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: total,
                    totalPages: Math.ceil(total / limit)
                }
            };
            
        } catch (error) {
            console.error('Error en UserModel.findAll:', error.message);
            throw error;
        }
    },

    /**
     * Actualizar usuario
     */
    async update(id, userData) {
        try {
            const { email, password, role } = userData;
            const updates = [];
            const params = [];
            
            // Validar que el usuario exista
            const existingUser = await this.findById(id);
            if (!existingUser) {
                throw new Error('Usuario no encontrado');
            }
            
            if (email) {
                // Verificar que el nuevo email no exista en otro usuario
                const userWithEmail = await this.findByEmail(email);
                if (userWithEmail && userWithEmail.id !== parseInt(id)) {
                    throw new Error('El email ya está en uso por otro usuario');
                }
                updates.push('email = ?');
                params.push(email);
            }
            
            if (password) {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(password, salt);
                updates.push('password = ?');
                params.push(hashedPassword);
            }
            
            if (role) {
                const validRoles = ['user', 'admin'];
                if (!validRoles.includes(role)) {
                    throw new Error('Rol inválido. Debe ser "user" o "admin"');
                }
                updates.push('role = ?');
                params.push(role);
            }
            
            if (updates.length === 0) {
                throw new Error('No hay datos para actualizar');
            }
            
            params.push(id);
            
            const sql = `
                UPDATE users 
                SET ${updates.join(', ')} 
                WHERE id = ?
            `;
            
            await query(sql, params);
            
            // Obtener usuario actualizado
            return await this.findById(id);
            
        } catch (error) {
            console.error('Error en UserModel.update:', error.message);
            throw error;
        }
    },

    /**
     * Eliminar usuario
     */
    async delete(id) {
        try {
            // Verificar que el usuario exista
            const user = await this.findById(id);
            if (!user) {
                throw new Error('Usuario no encontrado');
            }
            
            const sql = 'DELETE FROM users WHERE id = ?';
            await query(sql, [id]);
            
            return {
                success: true,
                message: 'Usuario eliminado correctamente',
                deletedUser: user
            };
            
        } catch (error) {
            console.error('Error en UserModel.delete:', error.message);
            throw error;
        }
    },

    /**
     * Autenticar usuario (login)
     */
    async login(email, password) {
        try {
            // Buscar usuario
            const user = await this.findByEmail(email);
            if (!user) {
                throw new Error('Credenciales inválidas');
            }
            
            // Verificar contraseña
            const isValidPassword = await bcrypt.compare(password, user.password);
            if (!isValidPassword) {
                throw new Error('Credenciales inválidas');
            }
            
            // Retornar usuario sin password
            const { password: _, ...userWithoutPassword } = user;
            return {
                success: true,
                user: userWithoutPassword,
                message: 'Login exitoso'
            };
            
        } catch (error) {
            console.error('Error en UserModel.login:', error.message);
            throw error;
        }
    },

    /**
     * Verificar si usuario es administrador
     */
    async isAdmin(userId) {
        try {
            const user = await this.findById(userId);
            return user && user.role === 'admin';
        } catch (error) {
            console.error('Error en UserModel.isAdmin:', error.message);
            return false;
        }
    },

    /**
     * Cambiar rol de usuario
     */
    async changeRole(userId, newRole) {
        try {
            const validRoles = ['user', 'admin'];
            if (!validRoles.includes(newRole)) {
                throw new Error('Rol inválido. Debe ser "user" o "admin"');
            }
            
            const sql = 'UPDATE users SET role = ? WHERE id = ?';
            await query(sql, [newRole, userId]);
            
            return await this.findById(userId);
            
        } catch (error) {
            console.error('Error en UserModel.changeRole:', error.message);
            throw error;
        }
    },

    /**
     * Buscar usuarios por rol
     */
    async findByRole(role, page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            
            const sql = `
                SELECT id, email, role, created_at 
                FROM users 
                WHERE role = ? 
                ORDER BY created_at DESC 
                LIMIT ? OFFSET ?
            `;
            
            const countSql = 'SELECT COUNT(*) as total FROM users WHERE role = ?';
            
            const [users, countResult] = await Promise.all([
                query(sql, [role, parseInt(limit), parseInt(offset)]),
                query(countSql, [role])
            ]);
            
            const total = countResult[0]?.total || 0;
            
            return {
                users,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: total,
                    totalPages: Math.ceil(total / limit),
                    role: role
                }
            };
            
        } catch (error) {
            console.error('Error en UserModel.findByRole:', error.message);
            throw error;
        }
    }
};

module.exports = UserModel;