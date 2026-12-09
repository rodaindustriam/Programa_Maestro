// Imágenes privadas de referencia de PAM. No se comparten archivos públicamente.
var PAM_IMAGENES_HOJA_ = 'PAM_Imagenes';
var PAM_IMAGENES_MAX_BYTES_ = 800 * 1024;

function pamPerfilImagen_(token, escritura) {
  var perfil = pamPerfilDemo_(token);
  if (!perfil.real) throw new Error('PAM_IMAGEN: Las imágenes requieren el acceso real de PAM.');
  if (escritura && perfil.rol === 'supervision') throw new Error('ACCESO_DENEGADO: Tu perfil es de consulta.');
  return perfil;
}

function pamHojaImagenes_(crear) {
  var libro = pamLibro_(), hoja = libro.getSheetByName(PAM_IMAGENES_HOJA_);
  if (!hoja && crear) {
    hoja = libro.insertSheet(PAM_IMAGENES_HOJA_);
    hoja.getRange(1, 1, 1, 3).setValues([['ID_IMAGEN', 'OPERACION', 'METADATOS_JSON']]);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

function pamMetaImagen_(id, contexto) {
  if (!/^[a-f0-9]{32,64}$/i.test(String(id || ''))) throw new Error('PAM_IMAGEN: Referencia no válida.');
  var cache = contexto && (contexto.imagenes || (contexto.imagenes = {}));
  if (cache && cache[id]) return cache[id];
  var hoja = pamHojaImagenes_(false);
  var fila = hoja && pamCoincidencias_(hoja, 1, id, 3)[0];
  if (!fila) throw new Error('PAM_IMAGEN: La imagen no está registrada.');
  var meta = JSON.parse(fila.valores[2]);
  if (cache) cache[id] = meta;
  return meta;
}

function pamImagenReferencia_(meta) {
  return {id: meta.id, nombre: meta.nombre, mime: meta.mime, bytes: meta.bytes};
}

function pamAutorizarImagenLead_(datos, perfil) {
  var cliente = pamClienteLocal_(pamKommoId_(datos.lead_id), perfil);
  if (datos.id) {
    var hoja = pamLibro_().getSheetByName(PAM_HOJAS_.solicitudes[0]);
    var actual = hoja && pamBuscar_(hoja, pamTexto_(datos.id, 100));
    if (!actual) throw new Error('PAM_IMAGEN: Solicitud no encontrada.');
    pamAutorizarObjeto_(actual.objeto, perfil);
    if (String(actual.objeto.ID_LEAD_KOMMO) !== cliente.lead_id || actual.objeto.ETAPA_PAM !== 'POR_UBICAR') throw new Error('PAM_IMAGEN: Esta solicitud ya no admite cambios de referencia.');
  } else if (cliente.drd_etapa === 'YA_DISPONIBLE') {
    throw new Error('PAM_IMAGEN: El lead ya está disponible.');
  }
  return cliente;
}

function pamValidarImagenesSolicitud_(ids, objeto, perfil, contexto) {
  if (!Array.isArray(ids) || ids.length > 3) throw new Error('PAM_IMAGEN: Máximo tres imágenes por producto.');
  var anteriores = pamImagenesPublicas_(objeto.IMAGENES_JSON).map(function(i) { return i.id; });
  var vistos = {};
  return ids.map(function(valor) {
    var id = typeof valor === 'string' ? valor : valor && valor.id;
    if (vistos[id]) throw new Error('PAM_IMAGEN: Imagen repetida en el mismo producto.');
    vistos[id] = true;
    var meta = pamMetaImagen_(id, contexto);
    if (meta.lead_id !== String(objeto.ID_LEAD_KOMMO) || meta.pipeline_id !== String(objeto.PIPELINE_ID)) throw new Error('ACCESO_DENEGADO: Imagen de otro cliente.');
    if (meta.autor !== perfil.email && anteriores.indexOf(id) < 0) throw new Error('ACCESO_DENEGADO: No puedes adjuntar la carga de otra cuenta.');
    return pamImagenReferencia_(meta);
  });
}

function subirImagenSolicitudPAM(datos, token) {
  var perfil = pamPerfilImagen_(token, true);
  datos = datos || {};
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(String(datos.operacion || ''))) throw new Error('PAM_IMAGEN: Falta el identificador del envío.');
  var cliente = pamAutorizarImagenLead_(datos, perfil);
  var mime = String(datos.mime || '');
  if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) < 0) throw new Error('PAM_IMAGEN: Usa JPG, PNG o WebP.');
  var base64 = String(datos.base64 || '');
  if (!base64 || base64.length > Math.ceil(PAM_IMAGENES_MAX_BYTES_ / 3) * 4 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new Error('PAM_IMAGEN: Imagen inválida o demasiado grande.');
  var bytes;
  try { bytes = Utilities.base64Decode(base64); } catch (e) { throw new Error('PAM_IMAGEN: No se pudo leer la imagen.'); }
  if (!bytes.length || bytes.length > PAM_IMAGENES_MAX_BYTES_) throw new Error('PAM_IMAGEN: Máximo 800 KB después de optimizar.');
  var b = function(i) { return (bytes[i] + 256) % 256; };
  var valido = mime === 'image/jpeg' ? b(0) === 255 && b(1) === 216 && b(2) === 255 : mime === 'image/png' ? [137,80,78,71,13,10,26,10].every(function(v,i) { return b(i) === v; }) : [82,73,70,70].every(function(v,i) { return b(i) === v; }) && [87,69,66,80].every(function(v,i) { return b(i+8) === v; });
  if (!valido) throw new Error('PAM_IMAGEN: El contenido no corresponde a una imagen admitida.');
  var huella = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
  var clave = perfil.email + ':' + datos.operacion;
  return pamConBloqueo_(function() {
    var hoja = pamHojaImagenes_(true), previa = pamCoincidencias_(hoja, 2, clave, 3)[0];
    if (previa) {
      var guardada = JSON.parse(previa.valores[2]);
      if (guardada.huella !== huella || guardada.lead_id !== cliente.lead_id || guardada.mime !== mime) throw new Error('PAM_IMAGEN: El identificador ya corresponde a otra imagen.');
      return {exito: true, imagen: pamImagenReferencia_(guardada)};
    }
    var propiedades = PropertiesService.getScriptProperties(), carpetaId = propiedades.getProperty('PAM_IMAGENES_CARPETA_ID'), carpeta;
    if (carpetaId) carpeta = DriveApp.getFolderById(carpetaId);
    else {
      carpeta = DriveApp.createFolder('RIM - Referencias privadas PAM');
      propiedades.setProperty('PAM_IMAGENES_CARPETA_ID', carpeta.getId());
    }
    var id = Utilities.getUuid().replace(/-/g, '');
    var nombre = String(datos.nombre || 'Referencia').replace(/[\x00-\x1f\\/<>]/g, '').slice(0,100) || 'Referencia';
    var archivo = carpeta.createFile(Utilities.newBlob(bytes, mime, id + (mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg')));
    var meta = {id:id, archivo:archivo.getId(), nombre:nombre, mime:mime, bytes:bytes.length, lead_id:cliente.lead_id, pipeline_id:cliente.pipeline_id, autor:perfil.email, huella:huella, fecha:new Date().toISOString()};
    try {
      hoja.getRange(hoja.getLastRow()+1,1,1,3).setValues([[id,clave,JSON.stringify(meta)]]);
      SpreadsheetApp.flush();
    } catch (error) {
      try { archivo.setTrashed(true); } catch (ignorado) {}
      throw error;
    }
    return {exito:true, imagen:pamImagenReferencia_(meta)};
  });
}

function obtenerImagenSolicitudPAM(datos, token) {
  var perfil = pamPerfilImagen_(token, false);
  datos = datos || {};
  var hoja = pamLibro_().getSheetByName(PAM_HOJAS_.solicitudes[0]);
  var actual = hoja && pamBuscar_(hoja, pamTexto_(datos.id, 100));
  if (!actual) throw new Error('PAM_IMAGEN: Solicitud no encontrada.');
  pamAutorizarObjeto_(actual.objeto, perfil);
  var imagenes = pamImagenesPublicas_(actual.objeto.IMAGENES_JSON);
  if (!imagenes.some(function(i) { return i.id === datos.imagen; })) throw new Error('ACCESO_DENEGADO: Imagen no asociada a esta solicitud.');
  var meta = pamMetaImagen_(datos.imagen);
  if (meta.lead_id !== String(actual.objeto.ID_LEAD_KOMMO) || meta.pipeline_id !== String(actual.objeto.PIPELINE_ID)) throw new Error('ACCESO_DENEGADO: Imagen de otro cliente.');
  var archivo = DriveApp.getFileById(meta.archivo);
  if (archivo.isTrashed()) throw new Error('PAM_IMAGEN: La imagen fue retirada de Drive.');
  var blob = archivo.getBlob(), bytes = blob.getBytes();
  if (blob.getContentType() !== meta.mime || bytes.length !== meta.bytes || bytes.length > PAM_IMAGENES_MAX_BYTES_ || Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)) !== meta.huella) throw new Error('PAM_IMAGEN: El archivo cambió en Drive.');
  return {exito:true, imagen:pamImagenReferencia_(meta), base64:Utilities.base64Encode(bytes)};
}

// Ejecutar una vez desde el editor como propietario para autorizar Drive.
function prepararImagenesPAM() {
  pamKommoExigirPropietario_();
  return pamConBloqueo_(function() {
    var p = PropertiesService.getScriptProperties();
    var id = p.getProperty('PAM_IMAGENES_CARPETA_ID');
    var carpeta = id ? DriveApp.getFolderById(id) : DriveApp.createFolder('RIM - Referencias privadas PAM');
    if (!id) p.setProperty('PAM_IMAGENES_CARPETA_ID', carpeta.getId());
    pamHojaImagenes_(true);
    return {exito:true, carpeta:carpeta.getId(), consulta:'MEDIANTE_PAM'};
  });
}
