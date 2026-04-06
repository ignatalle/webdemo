/**
 * Dashboard de Resumen - CG-PANIFICACIONES
 * Métricas: ventas, por cobrar, insumos, ganancia real
 */

document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('admin_token')) {
        document.getElementById('login-redirect').style.display = 'block';
        return;
    }
    document.getElementById('dashboard-content').style.display = 'block';
    cargarDashboard();
});

window.cargarDashboard = cargarDashboard;

function formatearPesos(num) {
    return '$' + (num || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

async function cargarDashboard() {
    try {
        const [resVentas, resInsumos] = await Promise.all([
            fetch(`${API_URL}?action=getVentas`),
            fetch(`${API_URL}?action=getInsumos`)
        ]);

        const jsonVentas = await resVentas.json();
        const jsonInsumos = await resInsumos.json();

        const ventas = jsonVentas.status === 'success' ? jsonVentas.data : [];
        const insumos = jsonInsumos.status === 'success' ? jsonInsumos.data : [];

        calcularYMostrar(ventas, insumos);
    } catch (e) {
        console.error('Error cargando dashboard:', e);
        document.getElementById('kpi-vendido').textContent = 'Error';
        document.getElementById('kpi-ganancia').textContent = 'Error';
    }
}

function calcularYMostrar(ventas, insumos) {
    let totalVendido = 0;
    let totalCobrado = 0;
    let totalDebe = 0;

    let totalEfectivo = 0, totalTransferencia = 0;
    ventas.forEach(v => {
        const monto = parseFloat(v.monto) || 0;
        totalVendido += monto;
        if (v.estado === 'Pagado') {
            totalCobrado += monto;
        } else {
            totalDebe += monto;
        }
        if ((v.forma_pago || 'Efectivo') === 'Transferencia') {
            totalTransferencia += monto;
        } else {
            totalEfectivo += monto;
        }
    });

    let totalInsumos = 0;
    insumos.forEach(i => {
        totalInsumos += parseFloat(i.monto) || 0;
    });

    // Ganancia real = Total vendido - Insumos
    const gananciaReal = totalVendido - totalInsumos;
    const margenPorcentaje = totalVendido > 0
        ? ((gananciaReal / totalVendido) * 100).toFixed(1)
        : 0;

    // Actualizar KPIs
    document.getElementById('kpi-vendido').textContent = formatearPesos(totalVendido);
    document.getElementById('kpi-debe').textContent = formatearPesos(totalDebe);
    document.getElementById('kpi-cobrado').textContent = formatearPesos(totalCobrado);
    document.getElementById('kpi-insumos').textContent = formatearPesos(totalInsumos);
    document.getElementById('kpi-ganancia').textContent = formatearPesos(gananciaReal);
    document.getElementById('kpi-margen').textContent = margenPorcentaje + '%';

    const gananciaCard = document.getElementById('kpi-ganancia-card');
    gananciaCard.classList.remove('negativa');
    if (gananciaReal < 0) gananciaCard.classList.add('negativa');

    // Caja en mano = Cobrado - Insumos (flujo de efectivo real)
    const cajaEnMano = totalCobrado - totalInsumos;
    document.getElementById('kpi-caja').textContent = formatearPesos(cajaEnMano);
    const cajaCard = document.getElementById('kpi-caja-card');
    cajaCard.classList.remove('negativa');
    if (cajaEnMano < 0) cajaCard.classList.add('negativa');

    // Ganancia hoy = ventas de hoy - insumos de hoy
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    let ventasHoy = 0, insumosHoy = 0;
    ventas.forEach(v => {
        const f = new Date(v.fecha);
        f.setHours(0, 0, 0, 0);
        if (f.getTime() === hoy.getTime()) ventasHoy += parseFloat(v.monto) || 0;
    });
    insumos.forEach(i => {
        const f = new Date(i.fecha);
        f.setHours(0, 0, 0, 0);
        if (f.getTime() === hoy.getTime()) insumosHoy += parseFloat(i.monto) || 0;
    });
    const gananciaHoy = ventasHoy - insumosHoy;
    document.getElementById('kpi-ganancia-dia').textContent = formatearPesos(gananciaHoy);
    document.getElementById('kpi-gastos-dia').textContent = formatearPesos(insumosHoy);
    const gananciaDiaCard = document.getElementById('kpi-ganancia-dia-card');
    gananciaDiaCard.classList.remove('negativa');
    if (gananciaHoy < 0) gananciaDiaCard.classList.add('negativa');

    // Promedio por día = Ganancia total / días con actividad
    const fechasUnicas = new Set();
    ventas.forEach(v => {
        const f = new Date(v.fecha);
        f.setHours(0, 0, 0, 0);
        fechasUnicas.add(f.getTime());
    });
    const diasActividad = Math.max(fechasUnicas.size, 1);
    const promedioPorDia = gananciaReal / diasActividad;
    document.getElementById('kpi-promedio-dia').textContent = formatearPesos(promedioPorDia);

    // Barra de progreso cobrado vs por cobrar
    const pctCobrado = totalVendido > 0 ? (totalCobrado / totalVendido) * 100 : 0;
    const pctDebe = totalVendido > 0 ? (totalDebe / totalVendido) * 100 : 0;
    document.getElementById('bar-cobrado').style.width = pctCobrado + '%';
    document.getElementById('pct-cobrado').textContent = pctCobrado.toFixed(0) + '%';
    document.getElementById('pct-debe').textContent = pctDebe.toFixed(0) + '%';

    // Por forma de pago
    const dashEfectivo = document.getElementById('dash-efectivo');
    const dashTransferencia = document.getElementById('dash-transferencia');
    if (dashEfectivo) dashEfectivo.textContent = formatearPesos(totalEfectivo);
    if (dashTransferencia) dashTransferencia.textContent = formatearPesos(totalTransferencia);
}
