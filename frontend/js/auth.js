// Manejo de autenticación
document.addEventListener('DOMContentLoaded', function() {
    // Formulario de login (modal)
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Formulario de registro (modal)
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Formulario de contacto
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContact);
    }
});

// Manejar login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('modalEmail').value;
    const password = document.getElementById('modalPassword').value;
    
    if (!email || !password) {
        showNotification('Por favor, completa todos los campos', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${window.location.origin}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Guardar token y datos del usuario
            localStorage.setItem('token', data.data.token);
            localStorage.setItem('user', JSON.stringify(data.data));
            
            // Cerrar modal y actualizar UI
            closeLoginModalFunc();
            showNotification('¡Inicio de sesión exitoso!', 'success');
            
            // Recargar la página para actualizar la UI
            setTimeout(() => window.location.reload(), 1500);
        } else {
            throw new Error(data.message || 'Error en el inicio de sesión');
        }
    } catch (error) {
        console.error('Error en login:', error);
        showNotification(error.message || 'Error en el inicio de sesión', 'error');
    }
}

// Manejar registro
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    // Validaciones
    if (!name || !email || !password || !confirmPassword) {
        showNotification('Por favor, completa todos los campos', 'warning');
        return;
    }
    
    if (password.length < 6) {
        showNotification('La contraseña debe tener al menos 6 caracteres', 'warning');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Las contraseñas no coinciden', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('¡Registro exitoso! Por favor, inicia sesión.', 'success');
            
            // Cerrar modal de registro y abrir login
            closeRegisterModalFunc();
            setTimeout(() => openLoginModal(), 1000);
            
            // Limpiar formulario
            document.getElementById('registerForm').reset();
        } else {
            throw new Error(data.message || 'Error en el registro');
        }
    } catch (error) {
        console.error('Error en registro:', error);
        showNotification(error.message || 'Error en el registro', 'error');
    }
}

// Manejar contacto
async function handleContact(e) {
    e.preventDefault();
    
    const name = document.getElementById('contactName').value;
    const email = document.getElementById('contactEmail').value;
    const message = document.getElementById('contactMessage').value;
    
    if (!name || !email || !message) {
        showNotification('Por favor, completa todos los campos', 'warning');
        return;
    }
    
    // Aquí normalmente enviarías el formulario a un servidor
    // Por ahora, simulamos el envío
    
    showNotification('Mensaje enviado correctamente. Te contactaremos pronto.', 'success');
    
    // Limpiar formulario
    document.getElementById('contactForm').reset();
}

// Verificar token
async function verifyToken() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        return false;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        return data.success;
    } catch (error) {
        console.error('Error verificando token:', error);
        return false;
    }
}

// Obtener usuario actual
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Verificar si es admin
function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

// Interceptor para fetch con autenticación
async function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    // Si el token expiró, cerrar sesión
    if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.reload();
    }
    
    return response;
}