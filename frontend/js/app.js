// Configuración de la API - Detecta automáticamente el entorno
const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000/api'
  : '/api'; // En producción, usa rutas relativas
let currentPage = 1;
let currentFilter = 'all';
let currentSort = 'newest';

// Elementos del DOM
const gamesGrid = document.getElementById('gamesGrid');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const filterButtons = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const cartCount = document.getElementById('cartCount');
const cartBtn = document.getElementById('cartBtn');
const cartModal = document.getElementById('cartModal');
const closeCartModal = document.getElementById('closeCartModal');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const closeLoginModal = document.getElementById('closeLoginModal');
const closeRegisterModal = document.getElementById('closeRegisterModal');
const openRegisterModal = document.getElementById('openRegisterModal');
const openLoginModalFromRegister = document.getElementById('openLoginModalFromRegister');
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

// Inicializar la aplicación
function initApp() {
    // Cargar juegos iniciales
    loadGames();
    
    // Configurar event listeners
    setupEventListeners();
    
    // Actualizar contador del carrito
    updateCartCount();
    
    // Verificar autenticación
    checkAuth();
}

// Configurar event listeners
function setupEventListeners() {
    // Filtros de juegos
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const filter = button.dataset.filter;
            setActiveFilter(button);
            filterGames(filter);
        });
    });
    
    // Ordenamiento
    sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        loadGames();
    });
    
    // Buscar
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    // Cargar más juegos
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', loadMoreGames);
    }
    
    // Modal del carrito
    if (cartBtn) cartBtn.addEventListener('click', openCartModal);
    if (closeCartModal) closeCartModal.addEventListener('click', closeCart);
    
    // Modales de autenticación
    if (loginBtn) loginBtn.addEventListener('click', openLoginModal);
    if (registerBtn) registerBtn.addEventListener('click', openRegisterModal);
    if (closeLoginModal) closeLoginModal.addEventListener('click', closeLoginModalFunc);
    if (closeRegisterModal) closeRegisterModal.addEventListener('click', closeRegisterModalFunc);
    if (openRegisterModal) openRegisterModal.addEventListener('click', openRegisterModalFromLogin);
    if (openLoginModalFromRegister) openLoginModalFromRegister.addEventListener('click', openLoginModalFromRegisterFunc);
    
    // Menú móvil
    if (menuToggle) menuToggle.addEventListener('click', toggleMobileMenu);
    
    // Cerrar modales al hacer clic fuera
    window.addEventListener('click', (e) => {
        if (e.target === cartModal) closeCart();
        if (e.target === loginModal) closeLoginModalFunc();
        if (e.target === registerModal) closeRegisterModalFunc();
    });
    
    // Categorías
    const categoryCards = document.querySelectorAll('.category-card');
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            const category = card.dataset.category;
            filterGames(category);
            
            // Activar el botón correspondiente
            filterButtons.forEach(btn => {
                if (btn.dataset.filter === category) {
                    setActiveFilter(btn);
                }
            });
            
            // Desplazar a la sección de juegos
            document.getElementById('games').scrollIntoView({ behavior: 'smooth' });
        });
    });
}

// Cargar juegos desde la API
async function loadGames() {
    try {
        showLoading();
        
        const response = await fetch(`${API_BASE_URL}/games?page=${currentPage}&limit=12`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            displayGames(data.data);
            updateGameStats(data.data.length);
        } else {
            throw new Error(data.message || 'Error al cargar juegos');
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Error al cargar juegos. Por favor, intenta nuevamente.');
    } finally {
        hideLoading();
    }
}

// Filtrar juegos
function filterGames(filter) {
    currentFilter = filter;
    currentPage = 1;
    
    // Aquí implementarías la lógica de filtrado
    // Por ahora, recargamos todos los juegos
    loadGames();
}

// Ordenar juegos
function sortGames(games, sortBy) {
    switch(sortBy) {
        case 'price-low':
            return games.sort((a, b) => a.price - b.price);
        case 'price-high':
            return games.sort((a, b) => b.price - a.price);
        case 'popular':
            return games.sort((a, b) => b.stock - a.stock);
        case 'newest':
        default:
            return games.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
}

// Mostrar juegos en la grid
function displayGames(games) {
    if (currentPage === 1) {
        gamesGrid.innerHTML = '';
    }
    
    if (games.length === 0) {
        gamesGrid.innerHTML = `
            <div class="no-games">
                <i class="fas fa-gamepad"></i>
                <h3>No se encontraron juegos</h3>
                <p>Intenta con otros filtros o vuelve más tarde.</p>
            </div>
        `;
        return;
    }
    
    // Ordenar juegos
    const sortedGames = sortGames([...games], currentSort);
    
    // Crear tarjetas de juegos
    sortedGames.forEach(game => {
        const gameCard = createGameCard(game);
        gamesGrid.appendChild(gameCard);
    });
    
    // Actualizar estadísticas
    updateGameStats(games.length);
}

// Crear tarjeta de juego
function createGameCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card';
    card.dataset.id = game.id;
    card.dataset.category = game.category?.toLowerCase() || 'other';
    
    // Formatear precio
    const price = new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(game.price);
    
    card.innerHTML = `
        <img src="${game.image_url || 'https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg'}" 
             alt="${game.name}" 
             onerror="this.src='https://via.placeholder.com/300x200?text=PixelKeys'">
        
        <div class="game-content">
            <span class="game-category">${game.category || 'Sin categoría'}</span>
            <h4>${game.name}</h4>
            <p class="game-description">${game.description || 'Sin descripción disponible.'}</p>
            
            <div class="game-footer">
                <div class="game-price">${price}</div>
                <div class="game-actions">
                    <button class="btn btn-small btn-primary add-to-cart" data-id="${game.id}">
                        <i class="fas fa-cart-plus"></i> Comprar
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Añadir event listener para el botón de compra
    const addToCartBtn = card.querySelector('.add-to-cart');
    addToCartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToCart(game);
    });
    
    // Añadir event listener para ver detalles
    card.addEventListener('click', () => {
        window.location.href = `game-details.html?id=${game.id}`;
    });
    
    return card;
}

// Cargar más juegos
function loadMoreGames() {
    currentPage++;
    loadGames();
}

// Buscar juegos
function handleSearch() {
    const searchTerm = searchInput.value.trim();
    
    if (searchTerm) {
        // Aquí implementarías la búsqueda
        // Por ahora, filtramos localmente
        filterGamesBySearch(searchTerm);
    } else {
        loadGames();
    }
}

function filterGamesBySearch(term) {
    const games = document.querySelectorAll('.game-card');
    const searchTerm = term.toLowerCase();
    
    games.forEach(game => {
        const title = game.querySelector('h4').textContent.toLowerCase();
        const description = game.querySelector('.game-description').textContent.toLowerCase();
        
        if (title.includes(searchTerm) || description.includes(searchTerm)) {
            game.style.display = 'block';
        } else {
            game.style.display = 'none';
        }
    });
}

// Manejo del carrito
function addToCart(game) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Verificar si el juego ya está en el carrito
    const existingItem = cart.find(item => item.id === game.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: game.id,
            name: game.name,
            price: game.price,
            image: game.image_url,
            quantity: 1
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showNotification(`${game.name} añadido al carrito`, 'success');
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    if (cartCount) {
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }
}

function openCartModal() {
    if (cartModal) {
        cartModal.classList.add('active');
        renderCartItems();
    }
}

function closeCart() {
    if (cartModal) {
        cartModal.classList.remove('active');
    }
}

function renderCartItems() {
    const cartItems = document.getElementById('cartItems');
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Tu carrito está vacío</p>
                <a href="#games" class="btn btn-outline">Ver Juegos</a>
            </div>
        `;
        updateCartSummary(0);
        return;
    }
    
    let itemsHTML = '';
    let subtotal = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        
        itemsHTML += `
            <div class="cart-item" data-id="${item.id}">
                <img src="${item.image || 'https://via.placeholder.com/60x60?text=Game'}" 
                     alt="${item.name}"
                     onerror="this.src='https://via.placeholder.com/60x60?text=Game'">
                
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">$${item.price.toFixed(2)} x ${item.quantity}</div>
                </div>
                
                <div class="cart-item-total">$${itemTotal.toFixed(2)}</div>
                
                <button class="cart-item-remove" data-id="${item.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    });
    
    cartItems.innerHTML = itemsHTML;
    updateCartSummary(subtotal);
    
    // Añadir event listeners para eliminar items
    document.querySelectorAll('.cart-item-remove').forEach(button => {
        button.addEventListener('click', (e) => {
            e.stopPropagation();
            const itemId = button.dataset.id;
            removeFromCart(itemId);
        });
    });
}

function updateCartSummary(subtotal) {
    const tax = subtotal * 0.16; // 16% IVA
    const total = subtotal + tax;
    
    const cartSubtotal = document.getElementById('cartSubtotal');
    const cartTax = document.getElementById('cartTax');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    if (cartSubtotal) cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    if (cartTax) cartTax.textContent = `$${tax.toFixed(2)}`;
    if (cartTotal) cartTotal.textContent = `$${total.toFixed(2)}`;
    
    if (checkoutBtn) {
        checkoutBtn.disabled = subtotal === 0;
        checkoutBtn.addEventListener('click', proceedToCheckout);
    }
}

function removeFromCart(itemId) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart = cart.filter(item => item.id !== parseInt(itemId));
    localStorage.setItem('cart', JSON.stringify(cart));
    
    updateCartCount();
    renderCartItems();
    showNotification('Item eliminado del carrito', 'info');
}

function proceedToCheckout() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        showNotification('Por favor, inicia sesión para continuar', 'warning');
        openLoginModal();
        return;
    }
    
    window.location.href = 'checkout.html';
}

// Autenticación
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        updateUserUI(JSON.parse(user));
    }
}

function updateUserUI(user) {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const userActions = document.querySelector('.user-actions');
    
    if (loginBtn && registerBtn && userActions) {
        loginBtn.style.display = 'none';
        registerBtn.style.display = 'none';
        
        userActions.innerHTML = `
            <div class="user-dropdown">
                <button class="btn btn-outline" id="userMenuBtn">
                    <i class="fas fa-user"></i> ${user.email.split('@')[0]}
                </button>
                <div class="dropdown-content" id="userDropdown">
                    <a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>
                    <a href="#" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a>
                </div>
            </div>
        `;
        
        // Configurar dropdown
        const userMenuBtn = document.getElementById('userMenuBtn');
        const userDropdown = document.getElementById('userDropdown');
        const logoutBtn = document.getElementById('logoutBtn');
        
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });
        
        logoutBtn.addEventListener('click', logout);
        
        // Cerrar dropdown al hacer clic fuera
        window.addEventListener('click', () => {
            userDropdown.classList.remove('show');
        });
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
}

// Modales
function openLoginModal() {
    if (loginModal) loginModal.classList.add('active');
}

function closeLoginModalFunc() {
    if (loginModal) loginModal.classList.remove('active');
}

function openRegisterModal() {
    if (registerModal) registerModal.classList.add('active');
}

function closeRegisterModalFunc() {
    if (registerModal) registerModal.classList.remove('active');
}

function openRegisterModalFromLogin() {
    closeLoginModalFunc();
    openRegisterModal();
}

function openLoginModalFromRegisterFunc() {
    closeRegisterModalFunc();
    openLoginModal();
}

// Menú móvil
function toggleMobileMenu() {
    if (navLinks) navLinks.classList.toggle('active');
}

// UI Helpers
function showLoading() {
    if (gamesGrid) {
        gamesGrid.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Cargando juegos...</p>
            </div>
        `;
    }
}

function hideLoading() {
    // El contenido se reemplaza cuando se cargan los juegos
}

function showError(message) {
    if (gamesGrid) {
        gamesGrid.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error</h3>
                <p>${message}</p>
                <button class="btn btn-outline" onclick="loadGames()">Reintentar</button>
            </div>
        `;
    }
}

function showNotification(message, type = 'info') {
    // Crear notificación
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;
    
    // Añadir al DOM
    document.body.appendChild(notification);
    
    // Mostrar con animación
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Configurar botón de cerrar
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    });
    
    // Auto-remover después de 3 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }
    }, 3000);
}

function setActiveFilter(activeButton) {
    filterButtons.forEach(btn => btn.classList.remove('active'));
    activeButton.classList.add('active');
}

function updateGameStats(count) {
    const totalGamesElement = document.getElementById('totalGames');
    if (totalGamesElement) {
        // En una app real, esto vendría de la API
        totalGamesElement.textContent = `${count}+`;
    }
}

// Estilos para notificaciones
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: var(--border-radius);
        background: white;
        box-shadow: var(--shadow-lg);
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 3000;
        transform: translateX(150%);
        transition: transform 0.3s ease;
        max-width: 350px;
    }
    
    .notification.show {
        transform: translateX(0);
    }
    
    .notification-success {
        border-left: 4px solid #00b894;
    }
    
    .notification-error {
        border-left: 4px solid #d63031;
    }
    
    .notification-warning {
        border-left: 4px solid #fdcb6e;
    }
    
    .notification-info {
        border-left: 4px solid #6c5ce7;
    }
    
    .notification i {
        font-size: 1.2rem;
    }
    
    .notification-success i { color: #00b894; }
    .notification-error i { color: #d63031; }
    .notification-warning i { color: #fdcb6e; }
    .notification-info i { color: #6c5ce7; }
    
    .notification span {
        flex: 1;
    }
    
    .notification-close {
        background: none;
        border: none;
        font-size: 1.5rem;
        color: var(--gray-color);
        cursor: pointer;
        padding: 0;
        line-height: 1;
    }
    
    .user-dropdown {
        position: relative;
        display: inline-block;
    }
    
    .dropdown-content {
        display: none;
        position: absolute;
        right: 0;
        top: 100%;
        background: white;
        min-width: 200px;
        box-shadow: var(--shadow-lg);
        border-radius: var(--border-radius);
        z-index: 1000;
        margin-top: 5px;
    }
    
    .dropdown-content.show {
        display: block;
    }
    
    .dropdown-content a {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        text-decoration: none;
        color: var(--dark-color);
        transition: var(--transition);
    }
    
    .dropdown-content a:hover {
        background: var(--light-gray);
    }
    
    .no-games {
        grid-column: 1 / -1;
        text-align: center;
        padding: 3rem;
        color: var(--gray-color);
    }
    
    .no-games i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: var(--light-gray);
    }
    
    .error-message {
        grid-column: 1 / -1;
        text-align: center;
        padding: 3rem;
    }
    
    .error-message i {
        font-size: 3rem;
        color: #d63031;
        margin-bottom: 1rem;
    }
`;

document.head.appendChild(notificationStyles);

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initApp);