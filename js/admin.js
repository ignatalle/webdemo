document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    cargarProductosAdmin();
});

// --- AUTENTICACIÓN ---
function checkSession() {
    const token = localStorage.getItem('admin_token');
    if (token) {
        document.getElementById('login-modal').style.display = 'none';
        document.getElementById('admin-content').style.display = 'block';
    }
}

window.login = async function() {
    const user = document.getElementById('user').value;
    const pass = document.getElementById('pass').value;
    const errorMsg = document.getElementById('login-error');
    const btn = document.querySelector('#login-modal button');

    btn.disabled = true;
    btn.innerText = "Verificando...";

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            // Usamos text/plain para evitar el bloqueo de CORS
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'login', usuario: user, password: pass })
        });
        const json = await res.json();

        if (json.status === 'success') {
            localStorage.setItem('admin_token', json.token);
            location.reload();
        } else {
            errorMsg.style.display = 'block';
            errorMsg.innerText = 'Usuario o contraseña incorrectos';
        }
    } catch (e) {
        console.error("Error en login:", e);
        alert('Error de conexión. Revisá que la API_URL sea correcta.');
    } finally {
        btn.disabled = false;
        btn.innerText = "Entrar";
    }
}

window.logout = function() {
    localStorage.removeItem('admin_token');
    location.reload();
}

// --- GESTIÓN DE PRODUCTOS ---
let productosAdmin = [];

async function cargarProductosAdmin() {
    const loading = document.getElementById('loading-msg');

    if (!localStorage.getItem('admin_token')) return;

    // En modo demo usamos los productos hardcodeados directamente
    if (esModoDemo()) {
        loading.style.display = 'none';
        productosAdmin = PRODUCTOS_ADMIN_DEMO;
        renderTabla(productosAdmin);
        return;
    }

    try {
        const response = await fetch(`${API_URL}?action=getAllProductos`);
        const json = await response.json();

        loading.style.display = 'none';

        if (json.status === 'success') {
            productosAdmin = json.data;
            renderTabla(productosAdmin);
        } else {
            loading.style.display = 'block';
            loading.innerText = 'Error del servidor: ' + json.message;
        }
    } catch (error) {
        console.error("Error cargando productos:", error);
        loading.style.display = 'block';
        loading.innerText = 'Error de conexión cargando datos.';
    }
}

function renderTabla(lista) {
    const tbody = document.querySelector('#products-table tbody');
    tbody.innerHTML = '';

    if(lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No hay productos cargados todavía.</td></tr>';
        return;
    }

    lista.forEach(p => {
        const tr = document.createElement('tr');
        const img = urlFotoDrive(p.url_foto) || 'https://placehold.co/50?text=Foto';
        tr.innerHTML = `
            <td><img src="${img}" class="img-thumb" alt="Foto" loading="lazy"></td>
            <td>
                <strong>${p.nombre}</strong><br>
                <small>${p.categoria}</small>
            </td>
            <td>$${p.precio}</td>
            <td>${p.disponible ? '✅ Disponible' : '❌ Oculto'}</td>
            <td>
                <button onclick="editarProducto('${p.id}')" style="cursor:pointer; padding:5px; margin-right:5px;">✏️</button>
                <button onclick="eliminarProducto('${p.id}')" style="color:red; cursor:pointer; padding:5px;">🗑️</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// --- HELPER PARA IMÁGENES ---
const convertirABase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
});

// --- FORMULARIO Y CRUD ---
window.mostrarFormulario = function(limpiar = true) {
    document.getElementById('product-form').classList.add('active');
    if (limpiar) {
        document.getElementById('prod-id').value = '';
        document.getElementById('prod-nombre').value = '';
        document.getElementById('prod-desc').value = '';
        document.getElementById('prod-precio').value = '';
        document.getElementById('prod-foto').value = ''; // Input oculto
        document.getElementById('prod-foto-file').value = ''; // Limpiar selector de archivo
        document.getElementById('prod-mostrar-precio').checked = true;
        document.getElementById('prod-disponible').checked = true;
        document.getElementById('form-title').innerText = 'Nuevo Producto';
    }
}

window.ocultarFormulario = function() {
    document.getElementById('product-form').classList.remove('active');
}

window.editarProducto = function(id) {
    const p = productosAdmin.find(item => item.id == id);
    if (!p) return;

    window.mostrarFormulario(false);
    document.getElementById('form-title').innerText = 'Editar Producto';
    document.getElementById('prod-id').value = p.id;
    document.getElementById('prod-nombre').value = p.nombre;
    document.getElementById('prod-categoria').value = p.categoria;
    document.getElementById('prod-desc').value = p.descripcion;
    document.getElementById('prod-precio').value = p.precio;
    document.getElementById('prod-foto').value = p.url_foto; // Guardamos la URL vieja
    document.getElementById('prod-foto-file').value = ''; // Limpiar selector
    document.getElementById('prod-mostrar-precio').checked = p.mostrar_precio;
    document.getElementById('prod-disponible').checked = p.disponible;
}

window.guardarProducto = async function() {
    // Bloqueo en modo demo
    if (esModoDemo()) { mostrarModalDemo(); return; }

    const id = document.getElementById('prod-id').value;
    const action = id ? 'updateProducto' : 'addProducto';

    if (!document.getElementById('prod-nombre').value || !document.getElementById('prod-precio').value) {
        return alert("Por favor completá el Nombre y el Precio del producto.");
    }

    const btn = document.querySelector('#product-form .btn-primary');
    btn.disabled = true;
    btn.innerText = "Subiendo foto y guardando... ⏳";

    // 1. Buscamos la foto
    const fileInput = document.getElementById('prod-foto-file');
    let imagenBase64 = null;
    let nombreArchivo = null;

    if (fileInput && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        nombreArchivo = file.name;
        imagenBase64 = await convertirABase64(file);
        alert("✅ Foto detectada correctamente. Tamaño: " + Math.round(imagenBase64.length / 1024) + " KB. Enviando a Google...");
    } else {
        alert("⚠️ No se seleccionó ninguna foto o la web no la detectó.");
    }
    
    // 2. Armamos el paquete de datos
    const data = {
        action: action,
        id: id,
        nombre: document.getElementById('prod-nombre').value,
        categoria: document.getElementById('prod-categoria').value,
        descripcion: document.getElementById('prod-desc').value,
        precio: document.getElementById('prod-precio').value,
        url_foto: document.getElementById('prod-foto').value, 
        imagen_base64: imagenBase64, 
        nombre_archivo: nombreArchivo,
        mostrar_precio: document.getElementById('prod-mostrar-precio').checked,
        disponible: document.getElementById('prod-disponible').checked
    };

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(data)
        });
        const json = await res.json();

        if (json.status === 'success') {
            alert('¡Producto guardado con éxito! 🥖');
            window.ocultarFormulario();
            cargarProductosAdmin(); 
        } else {
            alert('Error al guardar: ' + json.message);
        }
    } catch (e) {
        console.error("Error al guardar producto:", e);
        alert('Error de conexión al guardar.');
    } finally {
        btn.disabled = false;
        btn.innerText = "💾 Guardar Producto";
    }
}

window.eliminarProducto = async function(id) {
    // Bloqueo en modo demo
    if (esModoDemo()) { mostrarModalDemo(); return; }

    if (!confirm('¿Seguro que querés eliminar este producto definitivamente?')) return;

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'deleteProducto', id: id })
        });
        const json = await res.json();

        if (json.status === 'success') {
            cargarProductosAdmin(); // Refrescar la tabla
        } else {
            alert('Error al eliminar: ' + json.message);
        }
    } catch (e) {
        console.error("Error al eliminar:", e);
        alert('Error de conexión al eliminar.');
    }
}
