// ================================================================
//  DEMO STORE · FOOD  —  Catálogo de Productos
//  Versión demo: datos hardcodeados, sin llamada a API externa
// ================================================================

const PRODUCTOS_DEMO = [
    {
        id: '1',
        nombre: 'Doble Smash Burger',
        categoria: 'Burgers',
        descripcion: 'Doble carne aplastada, cheddar x4, panceta crocante, cebolla caramelizada y salsa especial de la casa. 200g de pura potencia.',
        url_foto: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
        precio: 9500,
        disponible: true,
        badge: '🔥 Más pedido'
    },
    {
        id: '2',
        nombre: 'Pizza Napolitana',
        categoria: 'Pizzas',
        descripcion: 'Base de tomate artesanal, mozzarella fresca, albahaca, aceite de oliva extra virgen y tomates cherry. Masa madre 48hs.',
        url_foto: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
        precio: 12000,
        disponible: true,
        badge: '⭐ Favorito',
        badgeColor: 'badge-green'
    },
    {
        id: '3',
        nombre: 'Papas con Cheddar y Bacon',
        categoria: 'Acompañamientos',
        descripcion: 'Papas fritas crocantes bañadas en salsa cheddar caliente, bacon dorado y cebollín fresco. El combo perfecto.',
        url_foto: 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?auto=format&fit=crop&w=600&q=80',
        precio: 4500,
        disponible: true,
        badge: '💥 Combo ideal',
        badgeColor: 'badge-blue'
    },
    {
        id: '4',
        nombre: 'Cerveza Artesanal IPA',
        categoria: 'Bebidas',
        descripcion: 'India Pale Ale de producción local. Notas cítricas y frutales, lúpulo pronunciado y final amargo equilibrado. 500ml bien fría.',
        url_foto: 'https://images.unsplash.com/photo-1566633806827-5c5f26b3867f?auto=format&fit=crop&w=600&q=80',
        precio: 3000,
        disponible: true
    }
];

// Estado del carrito: { id: cantidad }
let carrito = {};

// ── INICIALIZACIÓN ───────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    renderizarProductos(PRODUCTOS_DEMO);
    generarFiltros(PRODUCTOS_DEMO);

    document.getElementById('cart-btn').addEventListener('click', () => abrirCarrito());
    document.getElementById('close-cart').addEventListener('click', () => cerrarCarrito());
    document.getElementById('overlay').addEventListener('click', () => cerrarCarrito());
    document.getElementById('btn-whatsapp').addEventListener('click', enviarPedido);
});

// ── RENDERIZAR PRODUCTOS ─────────────────────────────────────

function renderizarProductos(lista) {
    const grid = document.getElementById('grid-productos');
    grid.innerHTML = '';

    if (!lista || lista.length === 0) {
        grid.innerHTML = '<p class="empty-msg">No hay productos disponibles en esta categoría.</p>';
        return;
    }

    lista.forEach((p, index) => {
        const fallbackUrl = `https://placehold.co/600x400/1E1E1E/FF4500?text=${encodeURIComponent(p.nombre)}`;
        const card = document.createElement('div');
        card.className = 'card';
        card.style.animationDelay = `${index * 70}ms`;
        card.innerHTML = `
            <div class="card-img-wrap">
                ${p.badge ? `<span class="card-badge ${p.badgeColor || ''}">${p.badge}</span>` : ''}
                <img
                    src="${p.url_foto}"
                    alt="${p.nombre}"
                    class="card-img"
                    loading="lazy"
                    onerror="this.onerror=null;this.src='${fallbackUrl}'"
                >
            </div>
            <div class="card-body">
                <span class="card-cat">${p.categoria}</span>
                <h3 class="card-title">${p.nombre}</h3>
                <p class="card-desc">${p.descripcion}</p>
                <div class="card-footer" id="cf-${p.id}">
                    <span class="price">${formatPrecio(p.precio)}</span>
                    <button class="btn-add" onclick="agregarAlCarrito('${p.id}')">+ Agregar</button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// ── FILTROS DE CATEGORÍA ─────────────────────────────────────

function generarFiltros(lista) {
    const categorias = [...new Set(lista.map(p => p.categoria).filter(Boolean))];
    const scroll = document.querySelector('.filters-scroll');

    scroll.innerHTML = '<button class="btn-filter active" data-cat="todos">Todos</button>';

    const catEmojis = { 'Burgers': '🍔', 'Pizzas': '🍕', 'Acompañamientos': '🍟', 'Bebidas': '🍺' };
    categorias.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'btn-filter';
        btn.dataset.cat = cat;
        btn.textContent = (catEmojis[cat] ? catEmojis[cat] + ' ' : '') + cat;
        scroll.appendChild(btn);
    });

    // Delegación de eventos para los filtros
    scroll.addEventListener('click', e => {
        const btn = e.target.closest('.btn-filter');
        if (!btn) return;
        document.querySelectorAll('.btn-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.dataset.cat;
        const filtrados = cat === 'todos'
            ? PRODUCTOS_DEMO
            : PRODUCTOS_DEMO.filter(p => p.categoria === cat);
        renderizarProductos(filtrados);
    });
}

// ── LÓGICA DEL CARRITO ───────────────────────────────────────

window.agregarAlCarrito = function(id) {
    carrito[id] = (carrito[id] || 0) + 1;
    actualizarCarritoUI();
    animarBotonFlotante();
};

window.cambiarCantidad = function(id, delta) {
    carrito[id] = (carrito[id] || 0) + delta;
    if (carrito[id] <= 0) delete carrito[id];
    actualizarCarritoUI();
};

function actualizarCarritoUI() {
    const container = document.getElementById('cart-items');
    const totalEl   = document.getElementById('cart-total');
    const cartBtn   = document.getElementById('cart-btn');
    const floatText = document.getElementById('cart-float-text');

    container.innerHTML = '';
    let total      = 0;
    let itemsCount = 0;
    const ids = Object.keys(carrito);

    if (ids.length === 0) {
        container.innerHTML = `
            <div class="empty-cart-msg">
                <div class="empty-cart-icon">🛒</div>
                <p>Tu carrito está vacío</p>
                <small>Agregá productos del menú</small>
            </div>
        `;
    } else {
        ids.forEach(id => {
            const p = PRODUCTOS_DEMO.find(item => item.id === id);
            if (!p) return;

            const q        = carrito[id];
            const subtotal = p.precio * q;
            total      += subtotal;
            itemsCount += q;

            const item = document.createElement('div');
            item.className = 'cart-item';
            item.innerHTML = `
                <div class="cart-item-info">
                    <div class="cart-item-name">${p.nombre}</div>
                    <div class="cart-item-price">
                        ${formatPrecio(p.precio)} c/u &nbsp;·&nbsp;
                        <strong style="color:#F1F1F1">Sub: ${formatPrecio(subtotal)}</strong>
                    </div>
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn minus"
                        onclick="cambiarCantidad('${id}', -1)"
                        aria-label="Quitar uno">−</button>
                    <span class="qty-num">${q}</span>
                    <button class="qty-btn plus"
                        onclick="cambiarCantidad('${id}', 1)"
                        aria-label="Agregar uno">+</button>
                </div>
            `;
            container.appendChild(item);
        });
    }

    // Actualizar total en el drawer
    totalEl.textContent = formatPrecio(total);

    // Sincronizar steppers de cantidad en las tarjetas del grid
    actualizarBotonesTarjetas();

    // Actualizar botón flotante
    if (itemsCount === 0) {
        cartBtn.classList.add('cart-empty');
        floatText.textContent = 'Carrito vacío';
    } else {
        cartBtn.classList.remove('cart-empty');
        const label = itemsCount === 1 ? '1 ítem' : `${itemsCount} ítems`;
        floatText.textContent = `${label}  ·  ${formatPrecio(total)}`;
    }
}

// Transforma el botón "Agregar" en stepper +/- cuando el producto ya está en el carrito
function actualizarBotonesTarjetas() {
    PRODUCTOS_DEMO.forEach(p => {
        const cf = document.getElementById('cf-' + p.id);
        if (!cf) return;
        const qty = carrito[p.id] || 0;
        const tieneCtrl = !!cf.querySelector('.card-qty-ctrl');

        if (qty === 0 && tieneCtrl) {
            cf.innerHTML = `
                <span class="price">${formatPrecio(p.precio)}</span>
                <button class="btn-add" onclick="agregarAlCarrito('${p.id}')">+ Agregar</button>
            `;
        } else if (qty > 0 && !tieneCtrl) {
            cf.innerHTML = `
                <span class="price">${formatPrecio(p.precio)}</span>
                <div class="card-qty-ctrl">
                    <button class="card-qty-btn" onclick="cambiarCantidad('${p.id}', -1)">−</button>
                    <span class="card-qty-num">${qty}</span>
                    <button class="card-qty-btn" onclick="cambiarCantidad('${p.id}', 1)">+</button>
                </div>
            `;
        } else if (qty > 0 && tieneCtrl) {
            const numEl = cf.querySelector('.card-qty-num');
            if (numEl) numEl.textContent = qty;
        }
    });
}

// Animación de rebote al agregar al carrito
function animarBotonFlotante() {
    const btn = document.getElementById('cart-btn');
    btn.classList.remove('bump');
    // Reflow forzado para reiniciar la animación CSS
    void btn.offsetWidth;
    btn.classList.add('bump');
    btn.addEventListener('animationend', () => btn.classList.remove('bump'), { once: true });
}

// ── ABRIR / CERRAR CARRITO ───────────────────────────────────

function abrirCarrito() {
    document.getElementById('cart-drawer').classList.add('open');
    document.getElementById('overlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function cerrarCarrito() {
    document.getElementById('cart-drawer').classList.remove('open');
    document.getElementById('overlay').classList.remove('active');
    document.body.style.overflow = '';
}

// ── ENVIAR PEDIDO POR WHATSAPP ───────────────────────────────

function enviarPedido() {
    const ids = Object.keys(carrito);

    if (ids.length === 0) {
        alert('¡Agregá al menos un producto antes de enviar tu pedido! 🍔');
        return;
    }

    let total = 0;
    const lineas = ids.map(id => {
        const p = PRODUCTOS_DEMO.find(item => item.id === id);
        if (!p) return '';
        const q = carrito[id];
        const subtotal = p.precio * q;
        total += subtotal;
        return `  • ${p.nombre} ×${q}   →   ${formatPrecio(subtotal)}`;
    }).filter(Boolean);

    const mensaje = [
        '🛒 *Nuevo pedido — Demo Store*',
        '',
        ...lineas,
        '',
        `💰 *Total: ${formatPrecio(total)}*`,
        '',
        '──────────────────────',
        '💡 _Este pedido fue generado por la demo de CR Digital._',
        '¿Querés este sistema para tu negocio? ¡Escribime!'
    ].join('\n');

    const url = `https://wa.me/5493804561541?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
}
