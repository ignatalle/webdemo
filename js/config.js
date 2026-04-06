// ================================================================
//  DEMO STORE · FOOD  —  Configuración global
//  ⚠️  Reemplazá el número de WhatsApp con el del cliente real
// ================================================================

const NEGOCIO = {
    nombre:    "Demo Store · Food",
    whatsapp:  "5491100000000",   // Sin el +, con código de país (ej: 5491112345678)
    instagram: "#",
    moneda:    "$"
};

/**
 * Formatea un número como precio en pesos argentinos.
 * Ejemplo: 9500 → "$9.500"
 */
function formatPrecio(valor) {
    return '$' + Number(valor).toLocaleString('es-AR');
}
