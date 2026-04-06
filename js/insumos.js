document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('admin_token')) {
        window.location.href = '/admin/index.html';
    }
    cargarHistorialInsumos();
});

function actualizarListaInsumos(insumos) {
    const nombres = [...new Set(
        insumos
            .map(i => (i.nombre || i.insumo || '').trim())
            .filter(n => n && n !== 'Sin especificar')
    )].sort();
    const datalist = document.getElementById('insumos-list');
    if (datalist) {
        datalist.innerHTML = '';
        nombres.forEach(n => {
            const opt = document.createElement('option');
            opt.value = n;
            datalist.appendChild(opt);
        });
    }
}

function actualizarListaProveedores(insumos) {
    const proveedores = [...new Set(
        insumos
            .map(i => (i.proveedor || '').trim())
            .filter(p => p && p !== '-' && p !== 'Sin especificar')
    )].sort();
    const datalist = document.getElementById('proveedores-list');
    datalist.innerHTML = '';
    proveedores.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        datalist.appendChild(opt);
    });
}

window.registrarInsumo = async function() {
    if (typeof esModoDemo === 'function' && esModoDemo()) { mostrarModalDemo(); return; }

    const btn = document.querySelector('.btn-primary');
    const inputNombre = document.getElementById('i-nombre').value;
    
    const data = {
        action: 'addInsumo',
        nombre: inputNombre,
        insumo: inputNombre, // Mandamos los dos por las dudas
        cantidad: document.getElementById('i-cantidad').value,
        unidad: document.getElementById('i-unidad').value,
        monto: document.getElementById('i-monto').value,
        proveedor: document.getElementById('i-proveedor').value || '-'
    };

    if (!data.nombre || !data.cantidad || !data.monto) {
        return alert("Insumo, cantidad y precio pagado son obligatorios.");
    }

    btn.disabled = true;
    btn.innerText = "Guardando...";

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(data)
        });
        const json = await res.json();

        if (json.status === 'success') {
            alert("Gasto registrado correctamente 🛒");
            document.getElementById('i-nombre').value = '';
            document.getElementById('i-cantidad').value = '';
            document.getElementById('i-monto').value = '';
            document.getElementById('i-proveedor').value = '';
            cargarHistorialInsumos();
        } else {
            alert("Error al guardar: " + json.message);
        }
    } catch (e) {
        console.error("Error al registrar insumo:", e);
        alert("Error de conexión. Revisá la consola.");
    } finally {
        btn.disabled = false;
        btn.innerText = "💾 Guardar Gasto";
    }
}

async function cargarHistorialInsumos() {
    const container = document.getElementById('insumos-historial');

    // Modo demo: mostrar placeholder visual
    if (typeof esModoDemo === 'function' && esModoDemo()) {
        container.innerHTML = `
            <div style="padding:32px 24px;text-align:center;background:#fff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
                <div style="font-size:2.4em;margin-bottom:12px;">🛒</div>
                <p style="margin:0 0 8px;font-weight:700;color:#333;font-size:1.05em;">Historial de insumos</p>
                <p style="margin:0;font-size:0.92em;color:#777;line-height:1.6;">
                    En el sistema real, aquí verás el historial de compras de mercadería<br>
                    con totales por día, proveedor y unidad de medida.
                </p>
                <a href="https://wa.me/5493804561541" target="_blank" rel="noopener"
                    style="display:inline-block;margin-top:20px;background:linear-gradient(135deg,#25D366,#128C7E);color:#fff;padding:12px 24px;border-radius:25px;text-decoration:none;font-weight:700;font-size:0.95em;box-shadow:0 3px 14px rgba(37,211,102,0.38);">
                    📲 Quiero este sistema para mi local
                </a>
            </div>`;
        return;
    }

    container.innerHTML = '<div style="padding:30px; text-align:center; color:#666;">Cargando...</div>';

    try {
        const res = await fetch(`${API_URL}?action=getInsumos`);
        const json = await res.json();

        if (json.status === 'success') {
            const insumos = json.data;

            // Actualizar listas para autocompletar
            actualizarListaInsumos(insumos);
            actualizarListaProveedores(insumos);

            // Agrupar por fecha
            const porFecha = {};
            insumos.forEach(i => {
                const fechaKey = new Date(i.fecha).toLocaleDateString('es-AR');
                if (!porFecha[fechaKey]) porFecha[fechaKey] = [];
                porFecha[fechaKey].push(i);
            });

            container.innerHTML = '';
            const fechasOrdenadas = Object.keys(porFecha).sort((a, b) => {
                const p1 = a.split('/').map(Number), p2 = b.split('/').map(Number);
                const d1 = new Date(p1[2], p1[1] - 1, p1[0]);
                const d2 = new Date(p2[2], p2[1] - 1, p2[0]);
                return d2 - d1;
            });

            fechasOrdenadas.forEach((fechaStr, idx) => {
                const insumosDelDia = porFecha[fechaStr];
                const totalDia = insumosDelDia.reduce((s, i) => s + (parseFloat(i.monto) || 0), 0);
                const cardId = 'insumo-card-' + idx;

                const card = document.createElement('div');
                card.className = 'insumo-fecha-card';
                card.innerHTML = `
                    <div class="insumo-fecha-header" onclick="toggleInsumoCard('${cardId}')">
                        <span class="fecha-titulo">📅 ${fechaStr}</span>
                        <span class="fecha-total">$${totalDia.toFixed(0)} (${insumosDelDia.length} compra${insumosDelDia.length > 1 ? 's' : ''})</span>
                        <button class="fecha-toggle" onclick="event.stopPropagation(); toggleInsumoCard('${cardId}')">Ocultar</button>
                    </div>
                    <div id="${cardId}" class="insumo-fecha-body">
                        ${insumosDelDia.map(i => renderInsumoItem(i)).join('')}
                    </div>
                `;
                container.appendChild(card);
            });

            if (fechasOrdenadas.length === 0) {
                container.innerHTML = '<div style="padding:30px; text-align:center; color:#666;">No hay compras registradas</div>';
            }
        }
    } catch (e) {
        console.error("Error al cargar historial:", e);
        const msg = e.message || String(e);
        const esCors = msg.includes('fetch') || msg.includes('Failed') || msg.includes('NetworkError');
        container.innerHTML = `
            <div style="padding:20px; text-align:center; background:#fff3f3; border-radius:8px;">
                <p style="color:#c62828; margin:0 0 10px 0;">Error cargando historial</p>
                ${esCors ? '<p style="font-size:0.9em; color:#666; margin:10px 0;">Probá abrir la página desde un servidor local.</p>' : '<p style="font-size:0.85em; color:#666;">' + msg + '</p>'}
                <button onclick="cargarHistorialInsumos()" style="margin-top:10px; padding:8px 16px; cursor:pointer;">Reintentar</button>
            </div>
        `;
    }
}

function renderInsumoItem(i) {
    const nombreMostrar = i.nombre || i.insumo || 'Sin especificar';
    const proveedor = i.proveedor || '-';
    return `
        <div class="insumo-item">
            <span><strong>${nombreMostrar}</strong></span>
            <span>${i.cantidad} ${i.unidad}</span>
            <span>$${i.monto}</span>
            <span style="color:#666;">${proveedor}</span>
        </div>
    `;
}

window.toggleInsumoCard = function(cardId) {
    const body = document.getElementById(cardId);
    const btn = body.previousElementSibling?.querySelector('.fecha-toggle');
    if (body.classList.toggle('oculto')) {
        if (btn) btn.textContent = 'Ver';
    } else {
        if (btn) btn.textContent = 'Ocultar';
    }
};