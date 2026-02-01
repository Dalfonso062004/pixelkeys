-- Crear base de datos (si no la creaste en el paso anterior)
CREATE DATABASE IF NOT EXISTS pixelkeys_db;
USE pixelkeys_db;

-- Tabla de usuarios
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla de juegos
CREATE TABLE games (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    key_code VARCHAR(50) UNIQUE NOT NULL,
    stock INT DEFAULT 1,
    image_url VARCHAR(255),
    category VARCHAR(50),
    platform ENUM('Steam', 'Epic Games', 'Origin', 'Battle.net', 'Nintendo', 'Otro') DEFAULT 'Steam',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabla de órdenes/ventas
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    key_code VARCHAR(50) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
    purchase_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- Insertar usuario administrador por defecto (contraseña: admin123)
INSERT INTO users (email, password, role) VALUES 
('admin@pixelkeys.com', '$2a$10$N9qo8uLOickgx2ZMRZoMy.MH.FB6C4pQqH7CkF6Qd8CJQq1pYzZbW', 'admin');

-- Insertar algunos juegos de ejemplo
INSERT INTO games (name, description, price, key_code, stock, category, platform) VALUES
('Cyberpunk 2077', 'Juego de rol de acción en mundo abierto', 39.99, 'CP2077-STEAM-001', 10, 'RPG', 'Steam'),
('Elden Ring', 'Juego de acción y fantasía', 49.99, 'ELDEN-EPIC-002', 8, 'Action', 'Epic Games'),
('The Witcher 3', 'Juego de rol de fantasía', 29.99, 'WITCHER-STEAM-003', 15, 'RPG', 'Steam'),
('Call of Duty: Warzone', 'Battle Royale gratuito', 0.00, 'WARZONE-BNET-004', 20, 'FPS', 'Battle.net'),
('FIFA 23', 'Simulador de fútbol', 59.99, 'FIFA23-ORIGIN-005', 5, 'Sports', 'Origin');

-- Verificar las tablas creadas
SHOW TABLES;

-- Ver datos de usuarios
SELECT id, email, role, created_at FROM users;

-- Ver datos de juegos
SELECT id, name, price, stock, platform FROM games;