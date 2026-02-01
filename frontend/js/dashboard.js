// Dashboard para usuarios
document.addEventListener('DOMContentLoaded', function() {
    checkAuthAndLoadDashboard();
});

async function checkAuthAndLoadDashboard() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        window.location.href = 'login.html';
        return;
    }
    
    const userData = JSON.parse(user);
    loadDashboard(userData);
}

function loadDashboard(user) {
    const app = document.getElementById('dashboardApp');
    
    app.innerHTML = `
        <header class="header">
            <div class="container">
                <nav class="navbar">
                    <div class="logo">
                        <a href="index.html">
                            <i class="fas fa-key"></i>
                            <span class="logo-text">Pixel<span class="logo-highlight">Keys</span></span>
                        </a>
                    </div>
                    
                    <div class="nav-actions">
                        <a href="index.html" class="btn btn-outline">
                            <i class="fas fa-home"></i> Volver al Inicio
                        </a>
                        <button class="btn btn-primary" id="logoutBtn">
                            <i class="fas fa-sign-out-alt"></i> Cerrar Sesión
                        </button>
                    </div>
                </nav>
            </div>
        </header>
        
        <main class="dashboard-main">
            <div class="container">
                <div class="dashboard-header">
                    <div class="user-welcome">
                        <h1>Bienvenido, ${user.email.split('@')[0]}</h1>
                        <p>Gestiona tu cuenta, órdenes y juegos</p>
                    </div>
                    
                    <div class="user-stats">
                        <div class="stat-card">
                            <i class="fas fa-shopping-bag"></i>
                            <div>
                                <h3 id="totalOrders">0</h3>
                                <p>Órdenes</p>
                            </div>
                        </div>
                        
                        <div class="stat-card">
                            <i class="fas fa-gamepad"></i>
                            <div>
                                <h3 id="totalGamesOwned">0</h3>
                                <p>Juegos</p>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="dashboard-tabs">
                    <button class="tab-btn active" data-tab="orders">
                        <i class="fas fa-shopping-bag"></i> Mis Órdenes
                    </button>
                    
                    <button class="tab-btn" data-tab="profile">
                        <i class="fas fa-user"></i> Mi Perfil
                    </button>
                    
                    ${user.role === 'admin' ? `
                        <button class="tab-btn" data-tab="admin">
                            <i class="fas fa-cog"></i> Administración
                        </button>
                    ` : ''}
                </div>
                
                <div class="dashboard-content">
                    <div class="tab-content active" id="ordersTab">
                        <!-- Las órdenes se cargarán aquí -->
                        <div class="loading">
                            <i class="fas fa-spinner fa-spin"></i>
                            <p>Cargando órdenes...</p>
                        </div>
                    </div>
                    
                    <div class="tab-content" id="profileTab">
                        <div class="profile-form">
                            <h3>Información Personal</h3>
                            <form id="profileForm">
                                <div class="form-group">
                                    <label for="profileEmail">Email</label>
                                    <input type="email" id="profileEmail" value="${user.email}" disabled>
                                </div>
                                
                                <div class="form-group">
                                    <label for="profileRole">Rol</label>
                                    <input type="text" id="profileRole" value="${user.role === 'admin' ? 'Administrador' : 'Usuario'}" disabled>
                                </div>
                                
                                <h4>Cambiar Contraseña</h4>
                                
                                <div class="form-group">
                                    <label for="currentPassword">Contraseña Actual</label>
                                    <input type="password" id="currentPassword">
                                </div>
                                
                                <div class="form-group">
                                    <label for="newPassword">Nueva Contraseña</label>
                                    <input type="password" id="newPassword">
                                </div>
                                
                                <div class="form-group">
                                    <label for="confirmNewPassword">Confirmar Nueva Contraseña</label>
                                    <input type="password" id="confirmNewPassword">
                                </div>
                                
                                <button type="submit" class="btn btn-primary">
                                    <i class="fas fa-save"></i> Guardar Cambios
                                </button>
                            </form>
                        </div>
                    </div>
                    
                    ${user.role === 'admin' ? `
                        <div class="tab-content" id="adminTab">
                            <div class="admin-panel">
                                <h3>Panel de Administración</h3>
                                
                                <div class="admin-actions">
                                    <button class="btn btn-primary" id="manageGamesBtn">
                                        <i class="fas fa-gamepad"></i> Gestionar Juegos
                                    </button>
                                    
                                    <button class="btn btn-primary" id="manageUsersBtn">
                                        <i class="fas fa-users"></i> Gestionar Usuarios
                                    </button>
                                    
                                    <button class="btn btn-primary" id="viewAllOrdersBtn">
                                        <i class="fas fa-shopping-bag"></i> Ver Todas las Órdenes
                                    </button>
                                    
                                    <button class="btn btn-primary" id="viewStatsBtn">
                                        <i class="fas fa-chart-bar"></i> Ver Estadísticas
                                    </button>
                                </div>
                                
                                <div class="admin-content" id="adminContent">
                                    <!-- El contenido administrativo se cargará aquí -->
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </main>
    `;
    
    // Configurar event listeners
    setupDashboardEvents(user);
}

function setupDashboardEvents(user) {
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'index.html';
        });
    }
    
    // Tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.dataset.tab;
            
            // Actualizar tabs activos
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(`${tabId}Tab`).classList.add('active');
            
            // Cargar contenido según la pestaña
            if (tabId === 'orders') {
                loadUserOrders();
            }
        });
    });
    
    // Cargar órdenes inicialmente
    loadUserOrders();
}

async function loadUserOrders() {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_BASE_URL}/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayOrders(data.data);
            updateOrderStats(data.data.length);
        }
    } catch (error) {
        console.error('Error cargando órdenes:', error);
        showNotification('Error al cargar órdenes', 'error');
    }
}

function displayOrders(orders) {
    const ordersTab = document.getElementById('ordersTab');
    
    if (orders.length === 0) {
        ordersTab.innerHTML = `
            <div class="empty-orders">
                <i class="fas fa-shopping-bag"></i>
                <h3>No tienes órdenes aún</h3>
                <p>¡Explora nuestro catálogo y realiza tu primera compra!</p>
                <a href="index.html#games" class="btn btn-primary">
                    <i class="fas fa-gamepad"></i> Ver Juegos
                </a>
            </div>
        `;
        return;
    }
    
    ordersTab.innerHTML = `
        <div class="orders-list">
            ${orders.map(order => `
                <div class="order-card">
                    <div class="order-header">
                        <div>
                            <h4>Orden #${order.id}</h4>
                            <p class="order-date">${new Date(order.purchase_date).toLocaleDateString()}</p>
                        </div>
                        <span class="order-status status-${order.status}">${order.status}</span>
                    </div>
                    
                    <div class="order-body">
                        <div class="order-game">
                            <div class="game-info">
                                <h5>${order.game_name || 'Juego'}</h5>
                                <p>Llave: <code>${order.key_code}</code></p>
                            </div>
                            <div class="game-price">$${order.total_price}</div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function updateOrderStats(count) {
    const totalOrders = document.getElementById('totalOrders');
    if (totalOrders) {
        totalOrders.textContent = count;
    }
}

// Estilos para dashboard
const dashboardStyles = document.createElement('style');
dashboardStyles.textContent = `
    .dashboard-main {
        padding: 2rem 0;
    }
    
    .dashboard-header {
        background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
        color: white;
        padding: 2rem;
        border-radius: var(--border-radius);
        margin-bottom: 2rem;
    }
    
    .user-welcome h1 {
        color: white;
        margin-bottom: 0.5rem;
    }
    
    .user-welcome p {
        opacity: 0.9;
        margin: 0;
    }
    
    .user-stats {
        display: flex;
        gap: 2rem;
        margin-top: 2rem;
    }
    
    .stat-card {
        display: flex;
        align-items: center;
        gap: 1rem;
        background: rgba(255, 255, 255, 0.2);
        padding: 1rem 1.5rem;
        border-radius: var(--border-radius);
    }
    
    .stat-card i {
        font-size: 2rem;
    }
    
    .stat-card h3 {
        margin: 0;
        color: white;
        font-size: 1.5rem;
    }
    
    .stat-card p {
        margin: 0;
        opacity: 0.9;
    }
    
    .dashboard-tabs {
        display: flex;
        gap: 1rem;
        margin-bottom: 2rem;
        border-bottom: 2px solid var(--light-gray);
        padding-bottom: 1rem;
    }
    
    .tab-btn {
        background: none;
        border: none;
        padding: 1rem 1.5rem;
        font-family: var(--font-primary);
        font-size: 1rem;
        color: var(--gray-color);
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        border-radius: var(--border-radius) var(--border-radius) 0 0;
        transition: var(--transition);
    }
    
    .tab-btn:hover,
    .tab-btn.active {
        color: var(--primary-color);
        background: var(--light-gray);
    }
    
    .tab-content {
        display: none;
    }
    
    .tab-content.active {
        display: block;
        animation: fadeIn 0.3s ease;
    }
    
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    .orders-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    
    .order-card {
        background: white;
        border-radius: var(--border-radius);
        padding: 1.5rem;
        box-shadow: var(--shadow-sm);
    }
    
    .order-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
    }
    
    .order-date {
        color: var(--gray-color);
        font-size: 0.9rem;
        margin: 0;
    }
    
    .order-status {
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 0.875rem;
        font-weight: 500;
    }
    
    .status-pending {
        background: #fdcb6e;
        color: #2d3436;
    }
    
    .status-completed {
        background: #00b894;
        color: white;
    }
    
    .status-cancelled {
        background: #d63031;
        color: white;
    }
    
    .order-body {
        padding-top: 1rem;
        border-top: 1px solid var(--light-gray);
    }
    
    .order-game {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .game-price {
        font-weight: 600;
        color: var(--primary-color);
        font-size: 1.25rem;
    }
    
    .empty-orders {
        text-align: center;
        padding: 3rem;
        color: var(--gray-color);
    }
    
    .empty-orders i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: var(--light-gray);
    }
    
    .profile-form {
        max-width: 500px;
    }
    
    .admin-panel {
        max-width: 800px;
    }
    
    .admin-actions {
        display: flex;
        gap: 1rem;
        flex-wrap: wrap;
        margin-bottom: 2rem;
    }
    
    .loading {
        text-align: center;
        padding: 3rem;
        color: var(--gray-color);
    }
    
    .loading i {
        font-size: 2rem;
        margin-bottom: 1rem;
        color: var(--primary-color);
    }
`;

document.head.appendChild(dashboardStyles);