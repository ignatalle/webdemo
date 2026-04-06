// ================================================================
//  DEMO STORE — Modo Demostración / Captura de Leads
//  CR Digital · https://wa.me/5493804561541
//  Incluir ANTES de config.js y los scripts del panel admin.
// ================================================================

const DEMO_WA_URL = 'https://wa.me/5493804561541?text=Hola%20CR%20Digital!%20Estuve%20probando%20el%20panel%20de%20administraci%C3%B3n%20y%20me%20encant%C3%B3.%20Quiero%20contratar%20el%20sistema%20para%20mi%20local.';

// Productos de muestra para mostrar en el panel admin
const PRODUCTOS_ADMIN_DEMO = [
    {
        id: '1',
        nombre: 'Doble Smash Burger',
        categoria: 'Burgers',
        descripcion: 'Doble carne aplastada, cheddar x4, panceta crocante y salsa especial.',
        url_foto: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=80&q=70',
        precio: 9500,
        mostrar_precio: true,
        disponible: true
    },
    {
        id: '2',
        nombre: 'Pizza Napolitana',
        categoria: 'Pizzas',
        descripcion: 'Base de tomate artesanal, mozzarella fresca, albahaca y aceite de oliva.',
        url_foto: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=80&q=70',
        precio: 12000,
        mostrar_precio: true,
        disponible: true
    },
    {
        id: '3',
        nombre: 'Papas con Cheddar y Bacon',
        categoria: 'Acompañamientos',
        descripcion: 'Papas fritas bañadas en cheddar caliente y bacon dorado.',
        url_foto: 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=80&q=70',
        precio: 4500,
        mostrar_precio: true,
        disponible: true
    },
    {
        id: '4',
        nombre: 'Cerveza Artesanal IPA',
        categoria: 'Bebidas',
        descripcion: 'India Pale Ale local, notas cítricas y final amargo. 500ml.',
        url_foto: 'https://images.unsplash.com/photo-1566633806827-5c5f26b3867f?w=80&q=70',
        precio: 3000,
        mostrar_precio: true,
        disponible: true
    }
];

/** Devuelve true si la sesión actual es una demo (no un admin real) */
function esModoDemo() {
    return localStorage.getItem('admin_token') === 'DEMO_MODE';
}

// ── ESTILOS DEL MODAL (se inyectan una sola vez) ─────────────

function _inyectarEstilosModal() {
    if (document.getElementById('_demo-styles')) return;
    const s = document.createElement('style');
    s.id = '_demo-styles';
    s.textContent = `
        #_demo-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.72);
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            backdrop-filter: blur(5px);
            -webkit-backdrop-filter: blur(5px);
        }
        ._demo-card {
            background: #1C1C1E;
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: 22px;
            padding: 38px 32px 28px;
            max-width: 430px;
            width: 100%;
            text-align: center;
            box-shadow: 0 24px 70px rgba(0,0,0,0.75);
            animation: _demoIn 0.32s cubic-bezier(0.34,1.56,0.64,1);
        }
        @keyframes _demoIn {
            from { transform: scale(0.82); opacity: 0; }
            to   { transform: scale(1);    opacity: 1; }
        }
        ._demo-lock  { font-size: 3.2em; line-height: 1; margin-bottom: 14px; }
        ._demo-title {
            font-size: 1.18em;
            font-weight: 800;
            color: #F1F1F1;
            margin: 0 0 10px;
            line-height: 1.3;
            font-family: -apple-system, 'Inter', sans-serif;
        }
        ._demo-desc {
            font-size: 0.95em;
            color: #999;
            line-height: 1.65;
            margin: 0 0 26px;
            font-family: -apple-system, 'Inter', sans-serif;
        }
        ._demo-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            background: linear-gradient(135deg, #25D366, #128C7E);
            color: #fff;
            border: none;
            width: 100%;
            padding: 17px 20px;
            border-radius: 14px;
            font-size: 1.05em;
            font-weight: 800;
            cursor: pointer;
            text-decoration: none;
            box-shadow: 0 4px 22px rgba(37,211,102,0.42);
            transition: transform 0.15s, box-shadow 0.15s;
            font-family: -apple-system, 'Inter', sans-serif;
        }
        ._demo-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 7px 30px rgba(37,211,102,0.55);
        }
        ._demo-btn:active { transform: scale(0.97); }
        ._demo-close {
            margin-top: 14px;
            background: none;
            border: none;
            color: #555;
            font-size: 0.83em;
            cursor: pointer;
            padding: 6px;
            font-family: -apple-system, 'Inter', sans-serif;
            transition: color 0.2s;
        }
        ._demo-close:hover { color: #888; }
    `;
    document.head.appendChild(s);
}

// ── MODAL DE CONVERSIÓN ───────────────────────────────────────

window.mostrarModalDemo = function () {
    _inyectarEstilosModal();

    const existing = document.getElementById('_demo-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = '_demo-overlay';
    overlay.innerHTML = `
        <div class="_demo-card" role="dialog" aria-modal="true">
            <div class="_demo-lock">🔒</div>
            <p class="_demo-title">Función bloqueada en Demo</p>
            <p class="_demo-desc">
                ¡Adquirí el sistema completo para tu negocio
                y gestioná tus propios productos, precios y ventas al instante!
            </p>
            <a href="${DEMO_WA_URL}" target="_blank" rel="noopener" class="_demo-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                📲 Quiero mi sistema
            </a>
            <button class="_demo-close"
                onclick="document.getElementById('_demo-overlay').remove()">
                Cerrar y seguir explorando
            </button>
        </div>
    `;

    overlay.addEventListener('click', e => {
        if (e.target === overlay) overlay.remove();
    });

    document.body.appendChild(overlay);
};
