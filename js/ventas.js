document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    cargarSelectProductos();
    cargarHistorialVentas();
    // Auto-calcular total cuando cambia producto o cantidad
    document.getElementById('v-producto').addEventListener('change', recalcularMonto);
    document.getElementById('v-cantidad').addEventListener('input', recalcularMonto);
});

function checkSession() {
    if (!localStorage.getItem('admin_token')) {
        window.location.href = '/admin/index.html'; 
    }
}

// Map: nombre producto -> precio (para calcular total)
let productosPrecios = {};

// 1. Llenar el desplegable con los productos
async function cargarSelectProductos() {
    const select = document.getElementById('v-producto');

    // Modo demo: usar productos hardcodeados
    if (typeof esModoDemo === 'function' && esModoDemo()) {
        select.innerHTML = '<option value="">Seleccionar producto...</option>';
        productosPrecios = {};
        PRODUCTOS_ADMIN_DEMO.forEach(p => {
            const option = document.createElement('option');
            option.value = p.nombre;
            option.text = `${p.nombre} ($${Number(p.precio).toLocaleString('es-AR')})`;
            select.appendChild(option);
            productosPrecios[p.nombre] = p.precio;
        });
        return;
    }

    try {
        const res = await fetch(`${API_URL}?action=getAllProductos`);
        const json = await res.json();

        if (json.status === 'success') {
            select.innerHTML = '<option value="">Seleccionar producto...</option>';
            productosPrecios = {};
            json.data.forEach(p => {
                const option = document.createElement('option');
                option.value = p.nombre;
                option.text = `${p.nombre} ($${p.precio})`;
                select.appendChild(option);
                productosPrecios[p.nombre] = parseFloat(p.precio) || 0;
            });
        }
    } catch (e) {
        console.error("Error cargando productos", e);
    }
}

// Actualizar lista de clientes (desde historial de ventas)
function actualizarListaClientes(ventas) {
    const clientes = ['Mostrador', ...new Set(ventas.map(v => v.cliente).filter(c => c && c !== 'Mostrador'))].sort();
    const datalist = document.getElementById('clientes-list');
    datalist.innerHTML = '';
    clientes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        datalist.appendChild(opt);
    });
}

// Calcular Total a Cobrar = precio × cantidad
function recalcularMonto() {
    const producto = document.getElementById('v-producto').value;
    const cantidad = parseInt(document.getElementById('v-cantidad').value) || 1;
    const precio = productosPrecios[producto];
    const montoInput = document.getElementById('v-monto');
    if (producto && precio !== undefined) {
        montoInput.value = (precio * cantidad);
    } else {
        montoInput.value = '';
    }
}

// 2. Registrar la venta (Exponemos la función al objeto window para el onclick del HTML)
window.registrarVenta = async function() {
    if (typeof esModoDemo === 'function' && esModoDemo()) { mostrarModalDemo(); return; }

    const btn = document.querySelector('.btn-primary');
    
    const formaPago = document.querySelector('input[name="v-forma-pago"]:checked')?.value || 'Efectivo';
    
    const saldoFavor = document.getElementById('v-saldo-favor').value || 0;
    
    const data = {
        action: 'addVenta',
        cliente: document.getElementById('v-cliente').value || 'Mostrador',
        producto: document.getElementById('v-producto').value,
        cantidad: document.getElementById('v-cantidad').value,
        monto_cobrado: document.getElementById('v-monto').value,
        estado: 'Debe',
        forma_pago: formaPago,
        saldo_a_favor: saldoFavor
    };

    if (!data.producto || !data.monto_cobrado) {
        return alert("Por favor completá qué producto vendiste y cuánto cobraste.");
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
            alert("Venta registrada con éxito 💰");
            document.getElementById('v-cliente').value = '';
            document.getElementById('v-monto').value = '';
            document.getElementById('v-saldo-favor').value = '';
            cargarHistorialVentas(); 
        } else {
            alert("Error: " + json.message);
        }
    } catch (e) {
        console.error("Error registro venta:", e);
        alert("Error de conexión con Apps Script. Revisá la consola.");
    } finally {
        btn.disabled = false;
        btn.innerText = "💾 Registrar Venta";
    }
}

// Actualizar forma de pago (Efectivo/Transferencia)
window.cambiarFormaPago = async function(id, formaPago) {
    if (typeof esModoDemo === 'function' && esModoDemo()) { mostrarModalDemo(); return; }
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'updateFormaPago', id: id, forma_pago: formaPago })
        });
        const json = await res.json();
        if (json.status === 'success') cargarHistorialVentas();
        else alert('Error: ' + json.message);
    } catch (e) {
        console.error('Error:', e);
        alert('Error de conexión');
    }
};

// Actualizar saldo a favor
window.guardarSaldoAFavor = async function(id, input) {
    if (typeof esModoDemo === 'function' && esModoDemo()) { mostrarModalDemo(); return; }
    const valor = parseFloat(input.value) || 0;
    input.value = valor; // Normalizar display
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'updateSaldoAFavor', id: id, saldo_a_favor: valor })
        });
        const json = await res.json();
        if (json.status === 'success') cargarHistorialVentas();
        else alert('Error: ' + json.message);
    } catch (e) {
        console.error('Error:', e);
        alert('Error de conexión');
    }
};

// Toggle estado de pago (Pagado/Debe)
window.toggleEstadoPago = async function(id, pagado) {
    if (typeof esModoDemo === 'function' && esModoDemo()) { mostrarModalDemo(); return; }
    const nuevoEstado = pagado ? 'Pagado' : 'Debe';
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'updateEstadoVenta',
                id: id,
                estado: nuevoEstado
            })
        });
        const json = await res.json();
        
        if (json.status === 'success') {
            cargarHistorialVentas();
        } else {
            alert('Error al actualizar: ' + json.message);
        }
    } catch (e) {
        console.error('Error:', e);
        alert('Error de conexión');
    }
};

// 3. Ver historial en tarjetas por fecha (con opción ocultar/ver)
async function cargarHistorialVentas() {
    const container = document.getElementById('ventas-historial');

    // Modo demo: mostrar placeholder visual
    if (typeof esModoDemo === 'function' && esModoDemo()) {
        container.innerHTML = `
            <div style="padding:32px 24px;text-align:center;background:#fff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
                <div style="font-size:2.4em;margin-bottom:12px;">📊</div>
                <p style="margin:0 0 8px;font-weight:700;color:#333;font-size:1.05em;">Historial de ventas</p>
                <p style="margin:0;font-size:0.92em;color:#777;line-height:1.6;">
                    En el sistema real, aquí verás el historial completo de ventas<br>
                    con totales por día, estado de cobro y forma de pago.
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
        const res = await fetch(`${API_URL}?action=getVentas`);
        const json = await res.json();

        if (json.status === 'success') {
            const ventas = json.data;
            let totalVendido = 0, totalDeuda = 0, totalPagado = 0;
            let totalEfectivo = 0, totalTransferencia = 0, totalSaldoFavor = 0;

            // Agrupar por fecha (formato dd/mm/yyyy)
            const porFecha = {};
            ventas.forEach(v => {
                const monto = parseFloat(v.monto) || 0;
                totalVendido += monto;
                if (v.estado === 'Debe') totalDeuda += monto;
                else totalPagado += monto;
                if ((v.forma_pago || 'Efectivo') === 'Transferencia') totalTransferencia += monto;
                else totalEfectivo += monto;
                totalSaldoFavor += parseFloat(v.saldo_a_favor) || 0;

                const fechaKey = new Date(v.fecha).toLocaleDateString('es-AR');
                if (!porFecha[fechaKey]) porFecha[fechaKey] = [];
                porFecha[fechaKey].push(v);
            });

            container.innerHTML = '';
            const fechasOrdenadas = Object.keys(porFecha).sort((a, b) => {
                const p1 = a.split('/').map(Number), p2 = b.split('/').map(Number);
                const d1 = new Date(p1[2], p1[1] - 1, p1[0]);
                const d2 = new Date(p2[2], p2[1] - 1, p2[0]);
                return d2 - d1; // Más reciente primero
            });

            fechasOrdenadas.forEach((fechaStr, idx) => {
                const ventasDelDia = porFecha[fechaStr];
                const totalDia = ventasDelDia.reduce((s, v) => s + (parseFloat(v.monto) || 0), 0);
                const cardId = 'card-' + idx;

                const card = document.createElement('div');
                card.className = 'venta-fecha-card';
                card.innerHTML = `
                    <div class="venta-fecha-header" onclick="toggleCard('${cardId}')">
                        <span class="fecha-titulo">📅 ${fechaStr}</span>
                        <span class="fecha-total">$${totalDia.toFixed(0)} (${ventasDelDia.length} venta${ventasDelDia.length > 1 ? 's' : ''})</span>
                        <button class="fecha-toggle" onclick="event.stopPropagation(); toggleCard('${cardId}')">Ocultar</button>
                    </div>
                    <div id="${cardId}" class="venta-fecha-body">
                        ${ventasDelDia.map(v => renderVentaItem(v)).join('')}
                    </div>
                `;
                container.appendChild(card);
            });

            if (fechasOrdenadas.length === 0) {
                container.innerHTML = '<div style="padding:30px; text-align:center; color:#666;">No hay ventas registradas</div>';
            }

            document.getElementById('total-ventas').innerText = `$${totalVendido}`;
            document.getElementById('total-deuda').innerText = `$${totalDeuda}`;
            document.getElementById('total-pagado').innerText = `$${totalPagado}`;
            document.getElementById('total-efectivo').innerText = `$${totalEfectivo}`;
            document.getElementById('total-transferencia').innerText = `$${totalTransferencia}`;
            document.getElementById('total-saldo-favor').innerText = `$${totalSaldoFavor}`;

            actualizarListaClientes(ventas);
        }
    } catch (e) {
        const msg = e.message || String(e);
        const esCors = msg.includes('fetch') || msg.includes('Failed') || msg.includes('NetworkError');
        container.innerHTML = `
            <div style="padding:20px; text-align:center; background:#fff3f3; border-radius:8px;">
                <p style="color:#c62828; margin:0 0 10px 0;">Error cargando historial</p>
                ${esCors ? '<p style="font-size:0.9em; color:#666;">Probá abrir desde un servidor local (npx serve .)</p>' : '<p style="font-size:0.85em; color:#666;">' + msg + '</p>'}
                <button onclick="cargarHistorialVentas()" style="margin-top:10px; padding:8px 16px; cursor:pointer;">Reintentar</button>
            </div>
        `;
        console.error("Error cargando historial:", e);
    }
}

function renderVentaItem(v) {
    const estaPagado = v.estado === 'Pagado';
    const badgeClass = estaPagado ? 'badge-pagado' : 'badge-debe';
    const estadoTexto = estaPagado ? 'Pagado' : 'Debe';
    const formaPago = v.forma_pago || 'Efectivo';
    const saldoFavor = parseFloat(v.saldo_a_favor) || 0;
    return `
        <div class="venta-item" data-id="${v.id}">
            <span class="venta-cliente"><strong>${v.cliente}</strong></span>
            <span class="venta-detalle">${v.cantidad}x ${v.producto}</span>
            <span class="venta-monto">$${v.monto}</span>
            <span class="venta-pago">
                <select onchange="cambiarFormaPago('${v.id}', this.value)" style="padding:4px 8px; border-radius:4px; cursor:pointer; font-size:0.85em;">
                    <option value="Efectivo" ${formaPago === 'Efectivo' ? 'selected' : ''}>💵 Efectivo</option>
                    <option value="Transferencia" ${formaPago === 'Transferencia' ? 'selected' : ''}>📱 Transferencia</option>
                </select>
            </span>
            <span class="venta-estado">
                <label class="estado-toggle" title="Tildar = Pagado">
                    <input type="checkbox" ${estaPagado ? 'checked' : ''} onchange="toggleEstadoPago('${v.id}', this.checked)">
                    <span class="badge ${badgeClass}">${estadoTexto}</span>
                </label>
            </span>
            <span class="venta-saldo">
                <input type="number" value="${saldoFavor}" min="0" step="0.01" style="width:65px; padding:4px; font-size:0.85em;" 
                    onchange="guardarSaldoAFavor('${v.id}', this)" title="Crédito próxima compra">
            </span>
        </div>
    `;
}

window.toggleCard = function(cardId) {
    const body = document.getElementById(cardId);
    const btn = body.previousElementSibling?.querySelector('.fecha-toggle');
    if (body.classList.toggle('oculto')) {
        if (btn) btn.textContent = 'Ver';
    } else {
        if (btn) btn.textContent = 'Ocultar';
    }
};