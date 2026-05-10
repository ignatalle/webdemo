/**
 * BACKEND CR DIGITAL — Sistema de Catálogo + Admin
 * Maneja Productos, Ventas, Login y AI
 * Configurar nombre del negocio en la hoja "Config" (clave: nombre_negocio)
 */

const SHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();

// --- RUTAS PRINCIPALES ---

function doGet(e) {
  e = e || {};
  var params = e.parameter || {};
  var action = params.action;
  
  if (action === 'getProductos') return getProductos(true);
  if (action === 'getAllProductos') return getProductos(false);
  if (action === 'getVentas') return getVentas();
  if (action === 'getInsumos') return getInsumos();
  if (action === 'updateEstadoVenta') return updateEstadoVenta(params);
  if (action === 'ping') return responseJSON({ status: 'ok', msg: 'Backend actualizado correctamente' });
  
  return responseJSON({ status: 'error', message: 'Acción GET no válida' });
}

function doPost(e) {
  var data;
  var action;
  
  // Parseo robusto para recibir los datos
  try {
    data = JSON.parse(e.postData.contents);
    action = data.action;
  } catch(err) {
    data = e.parameter;
    action = e.parameter.action;
  }
  
  if (action === 'login') return login(data);
  if (action === 'addProducto') return addProducto(data);
  if (action === 'updateProducto') return updateProducto(data);
  if (action === 'deleteProducto') return deleteProducto(data);
  if (action === 'addVenta') return addVenta(data);
  if (action === 'mejorarDescripcion') return mejorarDescripcionConGemini(data);
  if (action === 'addInsumo') return addInsumo(data);
  
  if (action === 'updateEstadoVenta') return updateEstadoVenta(data);
  if (action === 'updateFormaPago') return updateFormaPago(data);
  if (action === 'updateSaldoAFavor') return updateSaldoAFavor(data);

  return responseJSON({ status: 'error', message: 'Acción POST no válida' });
}

// --- CONTROLADORES ---

function getProductos(soloDisponibles) {
  const cache = CacheService.getScriptCache();
  const cacheKey = soloDisponibles ? 'productos_disp' : 'productos_todos';
  const cachedData = cache.get(cacheKey);
  
  // Si los datos están en caché, los devolvemos instantáneamente
  if (cachedData) {
    return responseJSON({ status: 'success', data: JSON.parse(cachedData), source: 'cache' });
  }

  const sheet = getSheet('Productos');
  const data = sheet.getDataRange().getValues();
  const headers = data.shift(); // Quitamos encabezados
  
  let productos = data.map(row => {
    return {
      id: row[0], nombre: row[1], categoria: row[2],
      descripcion: row[3], url_foto: row[4], precio: row[5],
      mostrar_precio: row[6], disponible: row[7], fecha: row[8]
    };
  });

  if (soloDisponibles) {
    productos = productos.filter(p => p.disponible === true);
  }

  // Guardamos en caché por 5 minutos (300 segundos)
  cache.put(cacheKey, JSON.stringify(productos), 300);

  return responseJSON({ status: 'success', data: productos, source: 'sheet' });
}

function addProducto(data) {
  const sheet = getSheet('Productos');
  const id = Utilities.getUuid();
  const fecha = new Date();
  
  // Si viene una imagen desde el celular, la subimos a Drive primero
  let urlFotoFinal = data.url_foto || '';
  if (data.imagen_base64) {
    urlFotoFinal = subirImagenADrive(data.imagen_base64, data.nombre_archivo) || urlFotoFinal;
  }
  
  sheet.appendRow([
    id, 
    data.nombre, 
    data.categoria, 
    data.descripcion, 
    urlFotoFinal, // Guardamos la URL de Drive
    data.precio, 
    data.mostrar_precio, 
    data.disponible, 
    fecha
  ]);
  
  return responseJSON({ status: 'success', message: 'Producto agregado', id: id });
}

function updateProducto(data) {
  const sheet = getSheet('Productos');
  const rows = sheet.getDataRange().getValues();
  
  let urlFotoFinal = data.url_foto || '';
  // Si al editar subió una foto nueva, la subimos a Drive
  if (data.imagen_base64) {
    urlFotoFinal = subirImagenADrive(data.imagen_base64, data.nombre_archivo) || urlFotoFinal;
  }
  
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] == data.id) {
      const range = sheet.getRange(i + 1, 1, 1, 9);
      range.setValues([[
        data.id,
        data.nombre,
        data.categoria,
        data.descripcion,
        urlFotoFinal, // URL actualizada
        data.precio,
        data.mostrar_precio,
        data.disponible,
        rows[i][8] 
      ]]);
      return responseJSON({ status: 'success', message: 'Producto actualizado' });
    }
  }
  return responseJSON({ status: 'error', message: 'Producto no encontrado' });
}

function deleteProducto(data) {
  const sheet = getSheet('Productos');
  const rows = sheet.getDataRange().getValues();
  
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] == data.id) {
      sheet.deleteRow(i + 1);
      return responseJSON({ status: 'success', message: 'Producto eliminado' });
    }
  }
  return responseJSON({ status: 'error', message: 'Producto no encontrado' });
}

function addVenta(data) {
  const sheet = getSheet('Ventas');
  const id = Utilities.getUuid();
  const fecha = new Date(); 
  
  const estado = data.estado || 'Debe';
  
  const formaPago = data.forma_pago || 'Efectivo';
  const saldoAFavor = parseFloat(data.saldo_a_favor) || 0;
  
  sheet.appendRow([
    id,                 // Columna A - ID
    fecha,              // Columna B - Fecha
    data.cliente,       // Columna C - Cliente
    data.producto,      // Columna D - Producto
    data.cantidad,      // Columna E - Cantidad
    data.monto_cobrado, // Columna F - Monto_Cobrado
    estado,             // Columna G - Estado
    formaPago,          // Columna H - Forma de Pago
    saldoAFavor         // Columna I - Saldo a favor (crédito próxima compra)
  ]);

  return responseJSON({ status: 'success', message: 'Venta registrada' });
}

function updateEstadoVenta(data) {
  const sheet = getSheet('Ventas');
  const rows = sheet.getDataRange().getValues();
  
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] == data.id) {
      sheet.getRange(i + 1, 7).setValue(data.estado);
      return responseJSON({ status: 'success', message: 'Estado actualizado' });
    }
  }
  return responseJSON({ status: 'error', message: 'Venta no encontrada' });
}

function updateFormaPago(data) {
  const sheet = getSheet('Ventas');
  const rows = sheet.getDataRange().getValues();
  
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] == data.id) {
      sheet.getRange(i + 1, 8).setValue(data.forma_pago || 'Efectivo');
      return responseJSON({ status: 'success', message: 'Forma de pago actualizada' });
    }
  }
  return responseJSON({ status: 'error', message: 'Venta no encontrada' });
}

function updateSaldoAFavor(data) {
  const sheet = getSheet('Ventas');
  const rows = sheet.getDataRange().getValues();
  
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] == data.id) {
      const valor = parseFloat(data.saldo_a_favor) || 0;
      sheet.getRange(i + 1, 9).setValue(valor);
      return responseJSON({ status: 'success', message: 'Saldo a favor actualizado' });
    }
  }
  return responseJSON({ status: 'error', message: 'Venta no encontrada' });
}

function getVentas() {
  const sheet = getSheet('Ventas');
  const data = sheet.getDataRange().getValues();
  data.shift(); 
  
  const ventas = data.map(row => ({
    id: row[0],
    fecha: row[1],
    cliente: row[2],
    producto: row[3],
    cantidad: row[4],
    monto: row[5],
    estado: row[6],
    forma_pago: row[7] || 'Efectivo',   // Columna H: Forma de Pago
    saldo_a_favor: parseFloat(row[8]) || 0  // Columna I: Saldo a favor
  }));
  
  ventas.reverse();

  return responseJSON({ status: 'success', data: ventas });
}

function login(data) {
  const config = getConfig();
  if (data.usuario === config.usuario_admin && data.password === config.password_admin) {
    return responseJSON({ status: 'success', token: Utilities.getUuid() });
  }
  return responseJSON({ status: 'error', message: 'Credenciales inválidas' });
}

function addInsumo(data) {
  const sheet = getSheet('Insumos');
  const id = Utilities.getUuid();
  const fecha = new Date();
  
  const nombreInsumo = data.nombre || data.insumo || 'Sin especificar';
  
  sheet.appendRow([
    id,
    fecha,
    nombreInsumo,
    data.cantidad,
    data.unidad,
    data.monto,
    data.proveedor
  ]);
  
  return responseJSON({ status: 'success', message: 'Insumo registrado' });
}

function getInsumos() {
  const sheet = getSheet('Insumos');
  const data = sheet.getDataRange().getValues();
  data.shift(); 
  
  const insumos = data.map(row => ({
    id: row[0],
    fecha: row[1],
    nombre: row[2], 
    insumo: row[2],
    cantidad: row[3],
    unidad: row[4],
    monto: row[5],
    proveedor: row[6]
  }));
  
  insumos.reverse(); 
  return responseJSON({ status: 'success', data: insumos });
}

// --- UTILIDADES ---

function getSheet(name) {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(name);
}

function getConfig() {
  const sheet = getSheet('Config');
  const data = sheet.getDataRange().getValues();
  let config = {};
  data.forEach(row => {
    config[row[0]] = row[1];
  });
  return config;
}

function responseJSON(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// --- MANEJO DE IMÁGENES EN DRIVE ---
// URL correcta para mostrar imágenes en <img>: thumbnail (Google actualizó las políticas en 2024)
function subirImagenADrive(base64Data, fileName) {
  try {
    const folderName = "Fotos " + (getConfig().nombre_negocio || "CR Digital");
    const folders = DriveApp.getFoldersByName(folderName);
    let folder;
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(folderName);
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    }
    
    const contentType = base64Data.substring(5, base64Data.indexOf(';'));
    const bytes = Utilities.base64Decode(base64Data.split(',')[1]);
    const blob = Utilities.newBlob(bytes, contentType, fileName || 'foto.jpg');
    
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Formato que SÍ funciona para <img> (Google cambió en 2024)
    return "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w800";
  } catch(e) {
    return "ERROR DRIVE: " + e.toString(); 
  }
}
