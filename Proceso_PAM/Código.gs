// PROCESO PAM · Aplicación independiente, conectada al libro central.
// Data puede publicar en Productos con ubicación confirmada; se conserva la demo aislada.
var PAM_LIBRO_ID_ = '1qzuGTk_Jvof6OTY2_WPiBjdpITWfeCibv0HNihKGCTA';
var PAM_COLUMNAS_ = [
  'ID_PAM','ID_LEAD_KOMMO','FECHA_CREACION','ASESORA','CLIENTE','TELEFONO','ULTIMOS_4','PRIORIDAD',
  'ITEM_SOLICITADO','CANTIDAD','PROVEEDOR_COSTO','PRECIO_MAYOR_BCV','PRECIO_MAYOR_DIV','ETAPA_PAM',
  'CODIGO_MAESTRO','EMBUDO_ORIGEN','PIPELINE_ID','NOTA_PROCURA',
  'VERSION','FECHA_ACTUALIZACION','CLAVE_CREACION','ULTIMA_OPERACION','PROVEEDOR','COSTO_BASE',
  'PLAZO_ENTREGA','MARCA','CODIGO_PROVEEDOR','PRECIO_DETAL_BCV','PRECIO_DETAL_DIV','DESCRIPCION',
  'MEDIDA_INTERNA','MEDIDA_EXTERNA','ANCHO','OTRAS_REFERENCIAS','KOMMO_ESTADO','CONTACTO_ID',
  'RESPONSABLE_KOMMO_ID','ESTADO_KOMMO_ID','ORIGEN','PLAZO_MARACAY','PLAZO_EL_TIGRE','PLAZO_BARQUISIMETO','CONFIRMACION_VENTAS','FECHA_CONFIRMACION','FECHA_TOMA_PROCURA','IVA_COMPRA','IMAGENES_JSON'
];
var PAM_HOJAS_ = {
  solicitudes: ['PAM_Solicitudes', PAM_COLUMNAS_],
  catalogo: ['PAM_Catalogo_Prueba', [
    'ITEM','MARCA','MEDIDA_INTERNA','MEDIDA_EXTERNA','ANCHO','OTRAS_REFERENCIAS','DESCRIPCION',
    'ALMACEN_MARACAY','ALMACEN_EL_TIGRE','ALMACEN_BARQUISIMETO',
    'PRECIO_MAYOR_BCV','PRECIO_MAYOR_DIV','PRECIO_DETAL_BCV','PRECIO_DETAL_DIV',
    'CODIGO_PROVEEDOR','ORIGINAL','ID_PAM','OPERACION','FECHA_PUBLICACION'
  ]],
  eventos: ['PAM_Eventos', ['OPERACION','FECHA','ID_PAM','ACCION','ETAPA_ANTERIOR','ETAPA_NUEVA','AUTOR']],
  operaciones: ['PAM_Operaciones', ['OPERACION','TIPO','ID_PAM','FECHA','ESTADO','SOLICITUD_JSON','RESULTADO_JSON','AUTOR']]
};

function doGet(e) {
  if(e && e.parameter && e.parameter.rim_ticket)return rimPortalRender_('PAM',e);
 var entradaPortal=typeof rimPortalEntrada_==='function'?rimPortalEntrada_():null;if(entradaPortal)return entradaPortal;
  if(e && e.parameter && e.parameter.state)return pamAuthCallbackOAuth_(e);
  return HtmlService.createHtmlOutputFromFile('PAM')
    .setTitle('Proceso PAM · Rodaindustria Maracay')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function pamLibro_() {
  var id = PropertiesService.getScriptProperties().getProperty('PAM_SPREADSHEET_ID') || PAM_LIBRO_ID_;
  return SpreadsheetApp.openById(id);
}

function pamConBloqueo_(trabajo) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return trabajo(); } finally { lock.releaseLock(); }
}

function pamTexto_(valor, max) {
  return String(valor == null ? '' : valor).trim().slice(0, max || 500);
}

// Los apóstrofos protegen datos pegados contra su interpretación como fórmulas.
function pamCelda_(valor) {
  return typeof valor === 'string' && /^[=+@\-]/.test(valor) ? "'" + valor : valor;
}

function pamLeerCelda_(valor) {
  return typeof valor === 'string' && /^'[=+@\-]/.test(valor) ? valor.slice(1) : valor;
}

function pamFilas_(hoja, ancho) {
  return hoja.getLastRow() > 1 ? hoja.getRange(2, 1, hoja.getLastRow() - 1, ancho).getValues() : [];
}

function pamAsegurarHoja_(libro, tipo) {
  var esquema = PAM_HOJAS_[tipo];
  if (tipo === 'catalogo' && pamModoReal_()) esquema = ['PAM_Catalogo_Fichas', esquema[1]];
  if (!esquema || esquema[0].indexOf('PAM_') !== 0) throw new Error('Pestaña PAM no reconocida.');
  var hoja = libro.getSheetByName(esquema[0]);
  if (!hoja) hoja = libro.insertSheet(esquema[0]);
  var columnas = esquema[1];
  if (hoja.getMaxColumns() < columnas.length) {
    hoja.insertColumnsAfter(hoja.getMaxColumns(), columnas.length - hoja.getMaxColumns());
  }
  if (hoja.getLastRow() === 0) {
    hoja.getRange(1, 1, 1, columnas.length).setValues([columnas]);
    hoja.setFrozenRows(1);
    hoja.getRange(1, 1, 1, columnas.length).setFontWeight('bold').setBackground('#e8eff4');
  } else {
    var existentes = hoja.getRange(1, 1, 1, Math.max(hoja.getLastColumn(), columnas.length)).getValues()[0];
    var longitud = existentes.length;
    while (longitud && existentes[longitud - 1] === '') longitud--;
    // Reconocer el esquema inicial de 18 columnas sin mover sus datos.
    if (longitud > columnas.length || (tipo === 'solicitudes' && longitud < 18)) {
      throw new Error('Estructura distinta en ' + esquema[0] + '. Revisa los encabezados antes de continuar.');
    }
    for (var i = 0; i < longitud; i++) {
      if (existentes[i] !== columnas[i]) throw new Error('Encabezado incompatible en ' + esquema[0] + ', columna ' + (i + 1) + '.');
    }
    if (longitud < columnas.length) {
      hoja.getRange(1, longitud + 1, 1, columnas.length - longitud).setValues([columnas.slice(longitud)]);
    }
  }
  return hoja;
}

function pamPreparar_(libro) {
  var hojas = {};
  Object.keys(PAM_HOJAS_).forEach(function(tipo) { hojas[tipo] = pamAsegurarHoja_(libro, tipo); });
  return hojas;
}

// Ejecutar una vez desde el editor para autorizar y crear las cuatro pestañas PAM.
function inicializarProcesoPAM() {
  if(pamModoReal_() || (typeof pamEquipoActivo_==='function' && pamEquipoActivo_()))pamKommoExigirPropietario_();
  return pamConBloqueo_(function() {
    var libro = pamLibro_();
    pamPreparar_(libro);
    return { exito: true, modo: 'PRUEBA', pestañas: Object.keys(PAM_HOJAS_).map(function(k) { return PAM_HOJAS_[k][0]; }) };
  });
}

function pamObjeto_(fila) {
  var objeto = {};
  PAM_COLUMNAS_.forEach(function(c, i) { objeto[c] = pamLeerCelda_(fila[i] == null ? '' : fila[i]); });
  objeto.VERSION = Number(objeto.VERSION) || 0;
  // Compatibilidad con el formato proveedor | costo de la maqueta.
  var previo = String(objeto.PROVEEDOR_COSTO || '').split('|');
  if (!objeto.PROVEEDOR) objeto.PROVEEDOR = previo[0].trim();
  if (!objeto.COSTO_BASE && previo.length > 1) objeto.COSTO_BASE = Number(previo[1].trim()) || 0;
  return objeto;
}

function pamFilaObjeto_(objeto) {
  return PAM_COLUMNAS_.map(function(c) { return pamCelda_(objeto[c] == null ? '' : objeto[c]); });
}

function pamImagenesPublicas_(json) {
  try {
    var lista = JSON.parse(json || '[]');
    return Array.isArray(lista) ? lista.slice(0,3).filter(function(i) { return i && /^[a-f0-9]{32,64}$/i.test(i.id); }).map(function(i) { return {id:i.id,nombre:String(i.nombre||'Referencia'),mime:String(i.mime||''),bytes:Number(i.bytes)||0}; }) : [];
  } catch (e) { return []; }
}

function pamPublico_(o) {
  function fecha(valor) {
    if (!valor) return '';
    var d = valor instanceof Date ? valor : new Date(valor);
    return isFinite(d.getTime()) ? Utilities.formatDate(d, 'America/Caracas', 'dd/MM/yyyy HH:mm') : String(valor);
  }
  return {
    imagenes: pamImagenesPublicas_(o.IMAGENES_JSON),
    id: o.ID_PAM, origen: String(o.ORIGEN || ''), lead_id: String(o.ID_LEAD_KOMMO || ''), fecha: fecha(o.FECHA_CREACION),
    actualizado: fecha(o.FECHA_ACTUALIZACION), asesora: o.ASESORA, cliente: o.CLIENTE,
    telefono: String(o.TELEFONO || ''), ultimos_4: String(o.ULTIMOS_4 || ''),
    prioridad: o.PRIORIDAD || 'NORMAL', item: o.ITEM_SOLICITADO, cant: Number(o.CANTIDAD) || 1,
    iva: o.IVA_COMPRA === 'SI' ? 'SI' : o.IVA_COMPRA === 'NO' ? 'NO' : '', proveedor: o.PROVEEDOR, costo: Number(o.COSTO_BASE) || 0, plazo: o.PLAZO_ENTREGA,
    precio_bcv: Number(o.PRECIO_MAYOR_BCV) || 0, precio_div: Number(o.PRECIO_MAYOR_DIV) || 0,
    detal_bcv: Number(o.PRECIO_DETAL_BCV) || 0, detal_div: Number(o.PRECIO_DETAL_DIV) || 0,
    plazos: { maracay: o.PLAZO_MARACAY || '', el_tigre: o.PLAZO_EL_TIGRE || '', barquisimeto: o.PLAZO_BARQUISIMETO || '' },
    etapa: o.ETAPA_PAM || 'POR_UBICAR', codigo_maestro: o.CODIGO_MAESTRO, marca: o.MARCA,
    prv: o.CODIGO_PROVEEDOR, descripcion: o.DESCRIPCION, interna: o.MEDIDA_INTERNA,
    externa: o.MEDIDA_EXTERNA, ancho: o.ANCHO, referencias: o.OTRAS_REFERENCIAS,
    embudo_origen: o.EMBUDO_ORIGEN, pipeline_id: String(o.PIPELINE_ID || ''),
    contacto_id: String(o.CONTACTO_ID || ''), responsable_kommo_id: String(o.RESPONSABLE_KOMMO_ID || ''),
    estado_kommo_id: String(o.ESTADO_KOMMO_ID || ''), nota: o.NOTA_PROCURA,
    version: o.VERSION, kommo_estado: o.KOMMO_ESTADO || 'SIN_CONEXION',
    grupo: String(o.PIPELINE_ID || o.EMBUDO_ORIGEN || o.ASESORA || 'SIN_EMBUDO'),
    estado_cliente: o.KOMMO_ESTADO === 'KOMMO_DISPONIBLE' ? 'Ya disponible' : o.KOMMO_ESTADO === 'DEMO_DISPONIBLE' ? 'Ya disponible (simulado)' : 'PAM (simulado)',
    confirmado: !!o.CONFIRMACION_VENTAS, fecha_confirmacion: fecha(o.FECHA_CONFIRMACION),
    drd_etapa: ['DEMO_DISPONIBLE','KOMMO_DISPONIBLE'].indexOf(o.KOMMO_ESTADO)>=0 ? 'YA_DISPONIBLE' :
      (o.FECHA_TOMA_PROCURA || o.ETAPA_PAM === 'EN_DATA' || o.ETAPA_PAM === 'DISPONIBLE' ? 'PROCESANDO' : 'PAM')
  };
}

function obtenerDatosTableroPAM(rol, embudoDemo, pendienteLocal) {
  var perfil = pamPerfilDemo_(rol),lecturaRevision=pamRevisionPAM_();
  var snapshot=pamModoReal_()?pamSnapshotClientes_():null;
  var reales=snapshot?pamClientesPermitidos_(perfil,snapshot.lista):null;
  var recuperadas={registrados:{},errores:{},confirmados:[]},pedidas=Array.isArray(pendienteLocal)?pendienteLocal:pendienteLocal?[pendienteLocal]:[];
  // Reparar sólo los envíos que esta ventana pide confirmar; nunca barrer publicaciones al sondear.
  if(perfil.data&&pedidas.length){recuperadas=pamConBloqueo_(function(){var h=pamPreparar_(pamLibro_());return pamRecuperarRegistradas_(h,perfil,pamFilas_(h.operaciones,8),pedidas);});lecturaRevision=pamRevisionPAM_();}
  return (function() {
    var base=pamLecturaTableroLocal_(lecturaRevision);
    var operacionesTablero=base.operaciones;
    var lista = base.solicitudes.filter(function(f) { return f[0]; })
      .map(function(f) { return pamPublico_(pamObjeto_(f)); }).reverse();
    var publicados = base.catalogo;
    lista.forEach(function(p) {
      var fila = publicados.find(function(f) { return String(f[16]) === p.id; });
      if (fila && !pamModoReal_()) {
        p.detal_bcv = typeof fila[12] === 'number' && isFinite(fila[12]) ? fila[12] : null;
        p.detal_div = typeof fila[13] === 'number' && isFinite(fila[13]) ? fila[13] : null;
      }
    });
    var pendientes = operacionesTablero.filter(function(f) { return f[4] === 'PENDIENTE' && (!perfil.real || f[7]===perfil.email || (perfil.rol==='administrador' && f[1]==='PUBLICAR_PRUEBA')); })
      .map(function(f) { var plan=JSON.parse(f[5]);return { operacion: f[0], id: f[2], tipo: f[1], origen: plan.objeto && plan.objeto.ORIGEN || 'DEMO',producto_registrado:!!recuperadas.registrados[f[2]],error:recuperadas.errores[f[0]] || '' }; });
    if (!reales) lista = lista.filter(function(p){return p.origen !== 'KOMMO';});
    pendientes = pendientes.filter(function(p){return (p.origen === 'KOMMO') === !!reales;});
    if (reales) {
      lista = pamKommoCombinarTablero_(lista, reales,base.pases);
    }
    var publicaciones=new Set();
    if(reales)operacionesTablero.forEach(function(op){if(op[1]==='PUBLICAR_PRUEBA' && op[4]==='CONFIRMADO'){var respuesta=JSON.parse(op[6]||'{}');if(respuesta.publicado_productos)publicaciones.add(String(op[2]));}});
    lista.forEach(function(p){p.publicado_productos=publicaciones.has(p.id);p.producto_registrado=p.publicado_productos||!!recuperadas.registrados[p.id];});
    if (!perfil.interno) {
      if(reales){lista=lista.filter(function(p){return perfil.embudo_id && p.pipeline_id===perfil.embudo_id && !p.fuera_circuito && p.drd_etapa!=='PROCESANDO';}).map(pamComercial_);}
      else {var embudo=pamEmbudoDemo_(embudoDemo || PAM_EMBUDOS_DEMO_[0].id);lista=lista.filter(function(p){return String(p.embudo_origen || p.asesora).toUpperCase()===embudo.nombre;}).map(pamComercial_);}
      var ids = new Set(lista.map(function(p) { return p.id; }));
      pendientes = pendientes.filter(function(p) { return ids.has(p.id) && (p.tipo === 'SOLICITUD' || p.tipo === 'CONFIRMAR_DRD'); });
    }
    return {
      exito: true, modo: reales ? 'KOMMO_REAL' : 'PRUEBA', kommo_conectado: !!(snapshot&&snapshot.meta), sincronizacion:snapshot?pamEstadoSincronizacion_():null,revision:lecturaRevision, perfil: perfil,
      embudos: reales ? pamKommoMapa_().embudos.filter(function(e){return perfil.interno || e.pipeline_id===perfil.embudo_id;}).map(function(e){return {id:e.pipeline_id,nombre:e.nombre};}) : PAM_EMBUDOS_DEMO_, lista: lista, pendientes: pendientes,
      confirmadas:operacionesTablero.filter(function(op){return op[4]==='CONFIRMADO' && ((Array.isArray(pendienteLocal)?pendienteLocal.includes(op[0]):op[0]===pendienteLocal) || recuperadas.confirmados.some(function(c){return c.operacion===op[0];})) && (op[7]===perfil.email || perfil.rol==='administrador');}).map(function(op){return op[0];}),asesoras: Array.from(new Set(lista.map(function(p) { return p.asesora; }).filter(Boolean))).sort(),
      proveedores: perfil.interno ? base.proveedores : []
    };
  })();
}

function pamNumero_(valor, etiqueta, permitirCero, opcional) {
  if (opcional && (valor == null || String(valor).trim() === '')) return '';
  if (valor == null || String(valor).trim() === '') throw new Error('Completa ' + etiqueta + '.');
  var n = Number(valor);
  if (!isFinite(n) || n > 1000000000 || (permitirCero ? n < 0 : n <= 0)) {
    throw new Error('Valor inválido en ' + etiqueta + '.');
  }
  return n;
}

function pamRequerido_(valor, etiqueta, max) {
  var texto = pamTexto_(valor, max);
  if (!texto) throw new Error('Completa ' + etiqueta + '.');
  return texto;
}

function pamIdKommo_(valor) {
  var id = pamTexto_(valor, 30);
  if (id && !/^[1-9][0-9]{0,19}$/.test(id)) throw new Error('El ID de Kommo debe ser un número entero positivo.');
  return id;
}

function pamCoincidencias_(hoja,columna,valor,ancho){
 var total=hoja.getLastRow()-1;if(total<=0)return [];var rango=hoja.getRange(2,columna,total,1);
 if(typeof rango.createTextFinder==='function'){var halladas=rango.createTextFinder(String(valor)).matchEntireCell(true).matchCase(true).useRegularExpression(false).findAll();return halladas.map(function(r){return {fila:r.getRow(),valores:hoja.getRange(r.getRow(),1,1,ancho).getValues()[0]};});}
 return pamFilas_(hoja,ancho).map(function(f,i){return {fila:i+2,valores:f};}).filter(function(r){return String(r.valores[columna-1])===String(valor);});
}
function pamBuscar_(hoja,id){var r=pamCoincidencias_(hoja,1,id,PAM_COLUMNAS_.length)[0];return r?{fila:r.fila,objeto:pamObjeto_(r.valores)}:null;}
function pamOperacionesPara_(hoja,id,operacion){var mapa={};if(id)pamCoincidencias_(hoja,3,id,8).forEach(function(r){mapa[r.fila]=r;});if(operacion)pamCoincidencias_(hoja,1,operacion,8).forEach(function(r){mapa[r.fila]=r;});return Object.keys(mapa).map(Number).sort(function(a,b){return a-b;}).map(function(f){var r=mapa[f].valores;r.filaOperacion=f;return r;});}

function pamAplicarOperacion_(hojas,filaOperacion,operacion,contexto,productoConfirmado){
 var plan=JSON.parse(operacion[5]);
 try{
  if(!plan.productos)return pamAplicarOperacionAnterior_(hojas,filaOperacion,operacion);
  var objeto=plan.objeto,actual=pamBuscar_(hojas.solicitudes,objeto.ID_PAM);
  if(actual && actual.objeto.ULTIMA_OPERACION!==operacion[0] && actual.objeto.VERSION!==plan.versionAnterior)throw new Error('El registro cambió. Revisa el envío pendiente.');
  var publicado=productoConfirmado||pamPublicarProducto_(pamLibro_(),plan.productos,objeto,operacion[0],contexto);
  objeto.PRECIO_DETAL_BCV=publicado.detalle[0];objeto.PRECIO_DETAL_DIV=publicado.detalle[1];
  var avisos=[];if(publicado.advertencia)avisos.push(publicado.advertencia);
  // La ficha auxiliar no puede convertir una inserción correcta en un fallo.
  try{pamFichaProductoAuxiliar_(hojas,plan,operacion,publicado);}catch(error){avisos.push('El producto está registrado; la ficha auxiliar quedó pendiente: '+String(error.message||'').slice(0,250));}
  if(!actual || actual.objeto.ULTIMA_OPERACION!==operacion[0])hojas.solicitudes.getRange(actual?actual.fila:hojas.solicitudes.getLastRow()+1,1,1,PAM_COLUMNAS_.length).setValues([pamFilaObjeto_(objeto)]);
  var eventos=pamCoincidencias_(hojas.eventos,1,operacion[0],7).map(function(r){return r.valores;});
  try{if(!eventos.some(function(e){return e[0]===operacion[0];}))hojas.eventos.getRange(hojas.eventos.getLastRow()+1,1,1,7).setValues([[operacion[0],objeto.FECHA_ACTUALIZACION,objeto.ID_PAM,operacion[1],plan.etapaAnterior,objeto.ETAPA_PAM,pamCelda_(operacion[7])]]);}catch(error){avisos.push('El producto está registrado; la anotación de actividad quedó pendiente.');}
  var solicitud=pamPublico_(objeto);solicitud.publicado_productos=true;solicitud.producto_registrado=true;
  var res={exito:true,id:objeto.ID_PAM,modo:'KOMMO_REAL',publicado_productos:true,fila_productos:publicado.fila,solicitud:solicitud,advertencia:avisos.join(' '),operacion:operacion[0]};
  hojas.operaciones.getRange(filaOperacion,5,1,3).setValues([['CONFIRMADO',operacion[5],JSON.stringify(res)]]);SpreadsheetApp.flush();pamMarcarCambio_();return res;
 }catch(error){
  try{hojas.operaciones.getRange(filaOperacion,7).setValue(JSON.stringify({exito:false,etapa:plan.productos?'CONFIRMACION_PRODUCTO':'OPERACION_PAM',mensaje:String(error.message||'Error al confirmar el envío.').slice(0,600)}));SpreadsheetApp.flush();}catch(ignorado){}
  throw error;
 }
}
function pamFichaProductoAuxiliar_(hojas,plan,operacion,publicado){
 var filas=pamFilas_(hojas.catalogo,19),i=filas.findIndex(function(f){return String(f[16])===plan.objeto.ID_PAM;}),destino=i>=0?i+2:plan.filaCatalogo||hojas.catalogo.getLastRow()+1;
 var existente=filas[destino-2];if(existente && existente[16] && String(existente[16])!==plan.objeto.ID_PAM)throw new Error('La fila auxiliar está ocupada por otra ficha.');
 hojas.catalogo.getRange(destino,1,1,12).setValues([plan.catalogo.slice(0,12).map(pamCelda_)]);
 hojas.catalogo.getRange(destino,15,1,5).setValues([plan.catalogo.slice(14).map(pamCelda_)]);
 // M:N de la ficha antigua pueden contener matrices; no escribir sobre ellas.
}

function pamAplicarOperacionAnterior_(hojas, filaOperacion, operacion) {
  var plan = JSON.parse(operacion[5]), objeto = plan.objeto;
  var actual = pamBuscar_(hojas.solicitudes, objeto.ID_PAM);
  if (actual && actual.objeto.ULTIMA_OPERACION !== operacion[0] && actual.objeto.VERSION !== plan.versionAnterior) {
    throw new Error('El registro cambió. Revisa la operación pendiente antes de continuar.');
  }
  var publicadoProducto=plan.productos?pamPublicarProducto_(pamLibro_(),plan.productos,objeto,operacion[0]):null;
  if (plan.catalogo) {
    var catalogo = pamFilas_(hojas.catalogo, 19);
    var propio = catalogo.findIndex(function(f) { return String(f[16]) === objeto.ID_PAM; });
    // Compatibilidad con envíos pendientes de la primera prueba.
    var filaDestino = propio >= 0 ? propio + 2 : (plan.filaCatalogo || pamSiguienteFilaCatalogo_(hojas));
    var conflicto = catalogo.findIndex(function(f, i) {
      return String(pamLeerCelda_(f[0])).trim().toUpperCase() === objeto.CODIGO_MAESTRO &&
        String(f[16]) !== objeto.ID_PAM && i + 2 !== filaDestino;
    });
    if (conflicto >= 0 && !pamModoReal_()) throw new Error('Ese código ya existe en el catálogo PAM de prueba para otra solicitud.');
    var existente = catalogo[filaDestino - 2];
    if (existente && existente[17] && String(existente[17]) !== operacion[0] && (!plan.productos || String(existente[16])!==objeto.ID_PAM)) {
      throw new Error('La fila de catálogo corresponde a otra publicación.');
    }
    // M:N son columnas calculadas. No escribir ni valores ni vacíos sobre sus resultados.
    hojas.catalogo.getRange(filaDestino, 1, 1, 12).setValues([plan.catalogo.slice(0, 12).map(pamCelda_)]);
    hojas.catalogo.getRange(filaDestino, 15, 1, 5).setValues([plan.catalogo.slice(14).map(pamCelda_)]);
    SpreadsheetApp.flush();
    var detalle;
    if(publicadoProducto){
      // La ficha conserva el detalle real, calculado en Productos.
      detalle=publicadoProducto.detalle;
      [13,14].forEach(function(c){
        var existentes=hojas.catalogo.getRange(2,c,Math.max(1,hojas.catalogo.getLastRow()-1),1).getFormulasR1C1();
        if(!existentes.some(function(f){return /\b(?:ARRAYFORMULA|MAP|BYROW|SCAN)\s*\(/i.test(f[0]);}))hojas.catalogo.getRange(filaDestino,c).setFormulaR1C1("='Productos'!R"+publicadoProducto.fila+'C'+c);
      });
    }else{
      var formulas = pamFormulasDetal_(pamLibro_());
      pamAplicarDetal_(hojas.catalogo, filaDestino, formulas);
      SpreadsheetApp.flush();
      detalle = hojas.catalogo.getRange(filaDestino, 13, 1, 2).getValues()[0];
      if (detalle.some(function(n) { return typeof n !== 'number' || !isFinite(n) || n <= 0; }))throw new Error('La fórmula de detal no devolvió dos precios positivos. Revisa M:N del catálogo PAM y reintenta el envío.');
    }
    objeto.PRECIO_DETAL_BCV = detalle[0];
    objeto.PRECIO_DETAL_DIV = detalle[1];
  }
  if (!actual || actual.objeto.ULTIMA_OPERACION !== operacion[0]) {
    var fila = actual ? actual.fila : hojas.solicitudes.getLastRow() + 1;
    hojas.solicitudes.getRange(fila, 1, 1, PAM_COLUMNAS_.length).setValues([pamFilaObjeto_(objeto)]);
    if(plan.catalogo)SpreadsheetApp.flush();
  }
  var eventos = pamCoincidencias_(hojas.eventos,1,operacion[0],7).map(function(r){return r.valores;});
  if (!eventos.some(function(f) { return f[0] === operacion[0]; })) {
    hojas.eventos.getRange(hojas.eventos.getLastRow() + 1, 1, 1, 7).setValues([[
      operacion[0], objeto.FECHA_ACTUALIZACION, objeto.ID_PAM, operacion[1],
      plan.etapaAnterior, objeto.ETAPA_PAM, pamCelda_(operacion[7])
    ]]);
    if(plan.catalogo)SpreadsheetApp.flush();
  }
  var solicitud=pamPublico_(objeto);if(!pamPerfilDemoInternoRespuesta_(operacion))solicitud=pamComercial_(solicitud);
  var respuesta = { exito: true, solicitud:solicitud, operacion:operacion[0], id: objeto.ID_PAM, modo: objeto.ORIGEN === 'KOMMO' ? 'KOMMO_REAL' : 'PRUEBA',publicado_productos:!!publicadoProducto,fila_productos:publicadoProducto?publicadoProducto.fila:null };
  hojas.operaciones.getRange(filaOperacion, 5, 1, 3).setValues([['CONFIRMADO', operacion[5], JSON.stringify(respuesta)]]);
  SpreadsheetApp.flush();
  pamMarcarCambio_();
  return respuesta;
}

function pamRespuestaPerfil_(respuesta,perfil){if(perfil.interno)return respuesta;var r=Object.assign({},respuesta);if(r.solicitud)r.solicitud=pamComercial_(r.solicitud);if(r.solicitudes)r.solicitudes=r.solicitudes.map(pamComercial_);return r;}
function pamPerfilDemoInternoRespuesta_(operacion){return JSON.parse(operacion[5]).interno===true;}
function pamIVA_(valor){if(['','SI','NO'].indexOf(valor)<0)throw new Error('IVA: Selecciona Con IVA, Sin IVA o Por confirmar.');return valor;}

function pamGuardar_(tipo, datos, rol) {
  var perfil = pamExigirDemo_(rol, (tipo === 'PROCURA' || tipo === 'TOMAR_PAM') ? 'procura' : tipo === 'PUBLICAR_PRUEBA' ? 'data' : null);
  if(perfil.real && perfil.rol==='supervision')throw new Error('ACCESO_DENEGADO: Supervisión tiene acceso de consulta.');
  return pamConBloqueo_(function() { var base=pamRevisionPAM_(),libro=pamLibro_(),r=pamRespuestaPerfil_(pamGuardarDentro_(tipo,datos,perfil,{libro:libro,hojas:pamPreparar_(libro)}),perfil);r.revision_base=base;r.revision=pamRevisionPAM_();return r; });
}
function pamGuardarDentro_(tipo,datos,perfil,contexto){
    datos = datos || {};
    var opId = pamRequerido_(datos.operacion, 'identificador de operación', 100);
    if (!/^[a-zA-Z0-9_-]{20,100}$/.test(opId)) throw new Error('Identificador de operación inválido.');
    var hojas = contexto.hojas;
    var operaciones = contexto.operaciones || pamOperacionesPara_(hojas.operaciones,datos.id,opId);
    var indice = operaciones.findIndex(function(f) { return f[0] === opId; });
    if (indice >= 0) {
      var anterior = operaciones[indice], planAnterior = JSON.parse(anterior[5]);
      if (!planAnterior.objeto || ((planAnterior.objeto.ORIGEN === 'KOMMO') !== pamModoReal_())) throw new Error('KOMMO_SOLICITUD: Ese envío pertenece al modo demo.');
      if(perfil.real && anterior[7]!==perfil.email)throw new Error('ACCESO_DENEGADO: Ese envío pertenece a otra cuenta.');
      if (!perfil.interno && planAnterior.objeto) pamEsMiEmbudoDemo_(planAnterior.objeto, datos, perfil);
      if (anterior[1] !== tipo || JSON.stringify(planAnterior.entrada) !== JSON.stringify(datos)) {
        throw new Error('Ese identificador ya corresponde a otro envío.');
      }
      if (anterior[4] === 'CONFIRMADO') return JSON.parse(anterior[6] || JSON.stringify({ exito: true, id: anterior[2] }));
      if(contexto.validar)return {exito:true};
      return pamAplicarOperacion_(hojas, anterior.filaOperacion || indice + 2, anterior);
    }
    var existente = datos.id ? pamBuscar_(hojas.solicitudes, pamTexto_(datos.id, 100)) : null;
    if (datos.id && !existente) throw new Error('Solicitud PAM no encontrada.');
    if (existente && ((existente.objeto.ORIGEN === 'KOMMO') !== pamModoReal_())) throw new Error('KOMMO_SOLICITUD: Los registros demo no se modifican en el piloto real.');
    if (tipo !== 'SOLICITUD' && !existente) throw new Error('Selecciona una solicitud.');
    if (existente && Number(datos.version) !== existente.objeto.VERSION) {
      throw new Error('La solicitud cambió en otra ventana. Actualiza el tablero y vuelve a abrirla.');
    }
    if (existente && operaciones.some(function(f) { return f[2] === existente.objeto.ID_PAM && f[4] === 'PENDIENTE'; })) {
      throw new Error('Esta solicitud tiene un envío pendiente. Reinténtalo primero.');
    }
    if (existente && pamModoReal_() && tipo === 'SOLICITUD' && String(existente.objeto.ID_LEAD_KOMMO) !== String(datos.lead_id)) throw new Error('KOMMO_LEAD: No se puede cambiar el cliente de una solicitud existente.');
    if(existente && pamModoReal_())pamAutorizarObjeto_(existente.objeto,perfil);
    var o = existente ? existente.objeto : {};
    var etapaAnterior = o.ETAPA_PAM || '';
    if (tipo === 'SOLICITUD') {
      if (existente && etapaAnterior !== 'POR_UBICAR') throw new Error('Solo se puede editar la solicitud inicial antes de pasar a Data.');
      if (existente && perfil.rol === 'ventas') pamEsMiEmbudoDemo_(o, datos, perfil);
      pamAsignacionDemo_(o, datos);
      o.CONFIRMACION_VENTAS = '';
      o.FECHA_CONFIRMACION = '';
      o.CLIENTE = pamRequerido_(datos.cliente, 'cliente', 200);
      o.ITEM_SOLICITADO = pamRequerido_(datos.item, 'producto solicitado', 1000);
      o.CANTIDAD = pamNumero_(datos.cant, 'cantidad', false);
      if (!Number.isInteger(o.CANTIDAD)) throw new Error('La cantidad debe ser un número entero.');
      o.TELEFONO = pamTexto_(datos.telefono, 50);
      o.ULTIMOS_4 = o.TELEFONO.replace(/[^0-9]/g, '').slice(-4);
      o.PRIORIDAD = datos.prioridad === 'VIP' ? 'VIP' : 'NORMAL';
      o.ID_LEAD_KOMMO = pamIdKommo_(datos.lead_id);
      o.PIPELINE_ID = pamIdKommo_(datos.pipeline_id);
      o.CONTACTO_ID = pamIdKommo_(datos.contacto_id);
      o.RESPONSABLE_KOMMO_ID = pamIdKommo_(datos.responsable_kommo_id);
      o.ESTADO_KOMMO_ID = pamIdKommo_(datos.estado_kommo_id);
      // El nombre del embudo procede de la fuente de la demo, nunca de un texto libre.
      o.ETAPA_PAM = 'POR_UBICAR';
      o.ORIGEN = 'DEMO';
      if (pamModoReal_()) pamKommoCompletarSolicitud_(o, datos, perfil,contexto);
      if (datos.imagenes !== undefined) o.IMAGENES_JSON = JSON.stringify(pamValidarImagenesSolicitud_(datos.imagenes, o, perfil, contexto));
    } else if (tipo === 'CONFIRMAR_DRD') {
      if (perfil.rol === 'ventas') pamEsMiEmbudoDemo_(o, datos, perfil);
      o.CONFIRMACION_VENTAS = 'CONFIRMADO';
      o.FECHA_CONFIRMACION = new Date().toISOString();
    } else if (tipo === 'TOMAR_PAM') {
      if (etapaAnterior !== 'POR_UBICAR') throw new Error('La solicitud ya pasó a Data.');
      o.FECHA_TOMA_PROCURA = o.FECHA_TOMA_PROCURA || new Date().toISOString();
    } else if (tipo === 'PROCURA') {
      if (etapaAnterior !== 'POR_UBICAR' && etapaAnterior !== 'EN_DATA') throw new Error('La solicitud ya está publicada en prueba.');
      o.ITEM_SOLICITADO = pamRequerido_(datos.item, 'producto solicitado', 1000);
      pamAsignarProveedor_(o, pamProveedor_(contexto.libro, datos.proveedor_codigo));
      if(datos.iva!==undefined)o.IVA_COMPRA=pamIVA_(datos.iva);
      o.COSTO_BASE = pamNumero_(datos.costo, 'costo base', false);
      o.PROVEEDOR_COSTO = o.PROVEEDOR + ' | ' + o.COSTO_BASE;
      o.NOTA_PROCURA = pamTexto_(datos.nota, 2000);
      o.FECHA_TOMA_PROCURA = o.FECHA_TOMA_PROCURA || new Date().toISOString();
      o.ETAPA_PAM = 'EN_DATA';
    } else if (tipo === 'PUBLICAR_PRUEBA') {
      if (etapaAnterior !== 'EN_DATA' && !(pamModoReal_() && etapaAnterior==='DISPONIBLE')) throw new Error('Procura debe registrar la cotización antes de publicar.');
      if(pamModoReal_() && operaciones.some(function(op){return op[2]===o.ID_PAM && op[4]==='CONFIRMADO' && JSON.parse(op[5]).productos;}))throw new Error('CATALOGO_REGISTRADO: Esta ficha ya fue publicada en Productos. No se creará otro producto para la misma ficha.');
      if(datos.iva!==undefined)o.IVA_COMPRA=pamIVA_(datos.iva);
      o.CODIGO_MAESTRO = pamRequerido_(datos.codigo_maestro, 'código de catálogo', 200).toUpperCase();
      o.MARCA = pamRequerido_(datos.marca, 'marca', 100).toUpperCase();
      // La identidad del proveedor la valida el servidor con el directorio de Compras.
      pamAsignarProveedor_(o, pamProveedor_(contexto.libro, o.CODIGO_PROVEEDOR, o.PROVEEDOR));
      o.PRECIO_MAYOR_BCV = pamNumero_(datos.precio_bcv, 'precio mayor BCV', false);
      o.PRECIO_MAYOR_DIV = pamNumero_(datos.precio_div, 'precio mayor divisa', false);
      o.PRECIO_DETAL_BCV = '';
      o.PRECIO_DETAL_DIV = '';
      o.DESCRIPCION = pamRequerido_(datos.descripcion, 'descripción', 1000);
      o.MEDIDA_INTERNA = pamNumero_(datos.interna, 'medida interna', true, true);
      o.MEDIDA_EXTERNA = pamNumero_(datos.externa, 'medida externa', true, true);
      o.ANCHO = pamNumero_(datos.ancho, 'ancho', true, true);
      o.OTRAS_REFERENCIAS = pamTexto_(datos.referencias, 500);
      var conflicto = pamFilas_(hojas.catalogo, 19).some(function(f) {
        return String(pamLeerCelda_(f[0])).trim().toUpperCase() === o.CODIGO_MAESTRO && String(f[16]) !== o.ID_PAM;
      });
      if (conflicto && !pamModoReal_()) throw new Error('Ese código ya existe en el catálogo PAM de prueba. Revisa la solicitud antes de publicar.');
      o.ETAPA_PAM = 'DISPONIBLE';
    } else { throw new Error('Acción no reconocida.'); }
    if (!existente) {
      o.ID_PAM = 'PAM-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase();
      o.FECHA_CREACION = new Date().toISOString();
      o.CLAVE_CREACION = opId;
    }
    var versionAnterior = Number(o.VERSION) || 0;
    o.VERSION = versionAnterior + 1;
    o.FECHA_ACTUALIZACION = new Date().toISOString();
    o.ULTIMA_OPERACION = opId;
    o.KOMMO_ESTADO = o.KOMMO_ESTADO || 'DEMO_PAM';
    var productos = tipo === 'PUBLICAR_PRUEBA' && pamModoReal_()?pamPrepararProducto_(contexto.libro,o,datos):null;
    var formulas = tipo === 'PUBLICAR_PRUEBA' && !productos ? pamFormulasDetal_(contexto.libro) : null;
    var filaCatalogo = tipo==='PUBLICAR_PRUEBA' ? pamSiguienteFilaCatalogo_(hojas) : null;
    var catalogo = tipo === 'PUBLICAR_PRUEBA' ? [
      o.CODIGO_MAESTRO,o.MARCA,o.MEDIDA_INTERNA,o.MEDIDA_EXTERNA,o.ANCHO,o.OTRAS_REFERENCIAS,o.DESCRIPCION,
      0,0,0,o.PRECIO_MAYOR_BCV,o.PRECIO_MAYOR_DIV,o.PRECIO_DETAL_BCV,o.PRECIO_DETAL_DIV,o.CODIGO_PROVEEDOR,
      'NO',o.ID_PAM,opId,o.FECHA_ACTUALIZACION
    ] : null;
    var autor = pamModoReal_() ? (perfil.email || Session.getActiveUser().getEmail()) : 'Demo · ' + perfil.nombre;
    var plan = { interno:perfil.interno, objeto: o, entrada: datos, catalogo: catalogo, productos:productos, formulas: formulas, filaCatalogo: filaCatalogo, etapaAnterior: etapaAnterior, versionAnterior: versionAnterior };
    var json = JSON.stringify(plan);
    if (json.length > 45000) throw new Error('La solicitud es demasiado extensa.');
    if(contexto.validar)return {exito:true};
    var filaOperacion = hojas.operaciones.getLastRow() + 1;
    var operacion = [opId,tipo,o.ID_PAM,new Date().toISOString(),'PENDIENTE',json,'',autor];
    hojas.operaciones.getRange(filaOperacion, 1, 1, 8).setValues([operacion]);
    if(contexto.operaciones)contexto.operaciones.push(operacion);
    pamMarcarCambio_();
    SpreadsheetApp.flush();
    return pamAplicarOperacion_(hojas, filaOperacion, operacion,productos && productos.contexto);
}

function tomarSolicitudPAM(datos, rol) { return pamGuardar_('TOMAR_PAM', datos, rol); }
function guardarSolicitudPAM(datos, rol) { return pamGuardar_('SOLICITUD', datos, rol); }
// Un envío de varios renglones conserva un ID de operación estable por producto.
function pamRenglonesLote_(datos,tipo){
  datos=datos||{};var items=datos.items;
  if(!/^[A-Za-z0-9_-]{20,80}$/.test(String(datos.operacion||''))||!Array.isArray(items)||!items.length||items.length>30)throw new Error('PAM_LOTE: Selecciona entre 1 y 30 productos por envío.');
  var huella=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(datos))).replace(/=+$/,''),ids={};
  return items.map(function(item,i){
    var entrada=Object.assign({},datos,item,{operacion:datos.operacion+'_'+i,lote_huella:huella});delete entrada.items;
    if(tipo==='SOLICITUD'){
      if(datos.id||item.id)throw new Error('PAM_LOTE: Para editar utiliza la ficha individual.');
      // El cliente y su asignación se comparten; cada renglón sólo define pieza y cantidad.
      entrada=Object.assign({},datos,{item:item.item,cant:item.cant,imagenes:item.imagenes,operacion:datos.operacion+'_'+i,lote_huella:huella});delete entrada.items;
      pamRequerido_(item.item,'producto solicitado',1000);var n=pamNumero_(item.cant,'cantidad',false);if(!Number.isInteger(n))throw new Error('La cantidad debe ser un número entero.');
    }else{var id=pamRequerido_(item.id,'solicitud',100);if(ids[id])throw new Error('PAM_LOTE: La selección contiene un producto repetido.');ids[id]=true;}
    return entrada;
  });
}
function pamGuardarLote_(tipo,datos,rol){
  var perfil=pamExigirDemo_(rol,tipo==='TOMAR_PAM'?'procura':null);
  if(perfil.real&&perfil.rol==='supervision')throw new Error('ACCESO_DENEGADO: Supervisión tiene acceso de consulta.');
  var entradas=pamRenglonesLote_(datos,tipo);
  return pamConBloqueo_(function(){var revisionBase=pamRevisionPAM_(),libro=pamLibro_(),hojas=pamPreparar_(libro),contexto={libro:libro,hojas:hojas,validar:true,operaciones:pamFilas_(hojas.operaciones,8)};
    // Validar el envío completo antes de iniciar escrituras nuevas.
    entradas.forEach(function(d){pamGuardarDentro_(tipo,d,perfil,contexto);});contexto.validar=false;
    var respuestas=entradas.map(function(d){return pamGuardarDentro_(tipo,d,perfil,contexto);});
    return {exito:true,revision_base:revisionBase,revision:pamRevisionPAM_(),operacion:datos.operacion,solicitudes:respuestas.map(function(r){return pamRespuestaPerfil_(r,perfil).solicitud;}).filter(Boolean),ids:respuestas.map(function(r){return r.id;}),total:respuestas.length};
  });
}
function guardarSolicitudesPAM(datos,rol){return pamGuardarLote_('SOLICITUD',datos,rol);}
function tomarSolicitudesPAM(datos,rol){return pamGuardarLote_('TOMAR_PAM',datos,rol);}
function consultarLotePAM(datos,rol){
  var perfil=pamPerfilDemo_(rol),tipo=datos&&datos.tipo_lote==='TOMAR_PAM'?'TOMAR_PAM':'SOLICITUD',entradas=pamRenglonesLote_(datos,tipo);
  return pamConBloqueo_(function(){var hojas=pamPreparar_(pamLibro_()),ops=pamFilas_(hojas.operaciones,8),encontradas=entradas.map(function(d){return ops.find(function(o){return o[0]===d.operacion;});}).filter(Boolean);
    encontradas.forEach(function(o){var plan=JSON.parse(o[5]);if((perfil.real&&o[7]!==perfil.email)||o[1]!==tipo||((plan.objeto.ORIGEN==='KOMMO')!==pamModoReal_()))throw new Error('ACCESO_DENEGADO: Lote de otra cuenta o modo.');if(!perfil.interno)pamEsMiEmbudoDemo_(plan.objeto,datos,perfil);});
    var confirmadas=encontradas.filter(function(o){return o[4]==='CONFIRMADO';});
    return {exito:true,registrada:!!encontradas.length,estado:confirmadas.length===entradas.length?'CONFIRMADO':'PENDIENTE',confirmadas:confirmadas.length,total:entradas.length};
  });
}
function guardarProcuraPAM(datos, rol) { return pamGuardar_('PROCURA', datos, rol); }
function publicarPAMPrueba(datos, rol) { return pamGuardar_('PUBLICAR_PRUEBA', datos, rol); }
function confirmarAlojamientoPAM(datos, rol) { return pamGuardar_('CONFIRMAR_DRD', datos, rol); }

function reintentarOperacionPAM(id, rol) {
  var perfil = pamPerfilDemo_(rol);
  return pamConBloqueo_(function() {
    var hojas = pamPreparar_(pamLibro_());
    var operaciones = pamFilas_(hojas.operaciones, 8);
    var indice = operaciones.findIndex(function(f) { return f[0] === id; });
    if (indice < 0) throw new Error('Operación no encontrada.');
    if(perfil.real && (perfil.rol==='supervision' || operaciones[indice][7]!==perfil.email))throw new Error('ACCESO_DENEGADO: Reintenta únicamente tus propios envíos.');
    var tipo = operaciones[indice][1];
    if ((JSON.parse(operaciones[indice][5]).objeto.ORIGEN === 'KOMMO') !== pamModoReal_()) throw new Error('KOMMO_SOLICITUD: Ese envío pertenece al modo demo.');
    pamExigirDemo_(rol, (tipo === 'PROCURA' || tipo === 'TOMAR_PAM') ? 'procura' : tipo === 'PUBLICAR_PRUEBA' ? 'data' : null);
    if (!perfil.interno) throw new Error('Reintenta tu envío desde el aviso local del D.R.D.');
    if (operaciones[indice][4] === 'CONFIRMADO') return JSON.parse(operaciones[indice][6] || '{}');
    return pamAplicarOperacion_(hojas, indice + 2, operaciones[indice]);
  });
}

function obtenerActividadPAM(id, rol) {
  var perfil = pamPerfilDemo_(rol);
  return pamConBloqueo_(function() {
    var hojas = pamPreparar_(pamLibro_());
    if(perfil.real)pamAutorizarObjeto_((pamBuscar_(hojas.solicitudes,id)||{}).objeto,perfil);
    return pamFilas_(hojas.eventos, 7).filter(function(f) { return f[2] === id; }).map(function(f) {
      return { fecha: Utilities.formatDate(new Date(f[1]), 'America/Caracas', 'dd/MM/yyyy HH:mm'),
        accion: f[3], anterior: f[4], etapa: f[5], autor: perfil.interno ? pamLeerCelda_(f[6]) : 'Actualización del proceso' };
    }).reverse();
  });
}

function consultarOperacionPAM(id, rol) {
  var perfil = pamPerfilDemo_(rol);
  return pamConBloqueo_(function() {
    var hojas = pamPreparar_(pamLibro_());
    var encontrada=pamCoincidencias_(hojas.operaciones,1,id,8)[0],op=encontrada?encontrada.valores:null;
    if(op && perfil.real && op[7]!==perfil.email)throw new Error('ACCESO_DENEGADO: Operación de otra cuenta.');
    if (op && !perfil.interno && op[1] !== 'SOLICITUD' && op[1] !== 'CONFIRMAR_DRD') {
      throw new Error('ACCESO_DENEGADO: Operación interna.');
    }
    return { exito: true, registrada: !!op, estado: op ? op[4] : 'SIN_REGISTRO', resultado:op&&op[4]==='CONFIRMADO'?pamRespuestaPerfil_(JSON.parse(op[6]||'{}'),perfil):null };
  });
}

// Directorio compartido con Compras. PAM no tiene funciones para dar de alta proveedores.
function pamLeerProveedores_(libro) {
  var hoja = libro.getSheetByName('Leyenda_Proveedores') || libro.getSheetByName('Leyenda de proveedores');
  if (!hoja || hoja.getLastRow() < 2) return [];
  var ancho = Math.max(6, hoja.getLastColumn());
  var datos = hoja.getRange(1, 1, hoja.getLastRow(), ancho).getValues();
  var encabezados = datos[0].map(function(v) {
    return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  });
  var activo = encabezados.findIndex(function(v) { return v === 'ACTIVO' || v === 'AUTORIZADO' || v === 'ESTADO'; });
  var mapa = Object.create(null), repetidos = new Set();
  datos.slice(1).forEach(function(f) {
    var codigo = pamTexto_(pamLeerCelda_(f[1]), 100).toUpperCase();
    var nombre = pamTexto_(pamLeerCelda_(f[0]), 200);
    if (!codigo || !nombre) return;
    if (mapa[codigo]) repetidos.add(codigo);
    var habilitado = activo < 0 || !/^(NO|FALSE|0|INACTIVO|DESAUTORIZADO|BAJA)$/.test(String(f[activo]).trim().toUpperCase());
    mapa[codigo] = { codigo: codigo, nombre: nombre, origen: pamTexto_(f[2], 100), autorizado: habilitado,
      plazos: { maracay: pamTexto_(f[3], 200), el_tigre: pamTexto_(f[4], 200), barquisimeto: pamTexto_(f[5], 200) } };
  });
  return Object.keys(mapa).filter(function(codigo) { return !repetidos.has(codigo) && mapa[codigo].autorizado; })
    .map(function(codigo) { return mapa[codigo]; })
    .sort(function(a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
}

function pamProveedor_(libro, codigo, nombreAnterior) {
  var lista = pamLeerProveedores_(libro), clave = pamTexto_(codigo, 100).toUpperCase();
  var candidatos = lista.filter(function(p) {
    return clave ? p.codigo === clave : p.nombre.toUpperCase() === pamTexto_(nombreAnterior, 200).toUpperCase();
  });
  if (candidatos.length !== 1) {
    throw new Error('Selecciona un proveedor autorizado por Compras. Si fue eliminado, desactivado o su código está duplicado, actualiza el directorio desde Compras.');
  }
  return candidatos[0];
}

function pamAsignarProveedor_(o, proveedor) {
  o.PROVEEDOR = proveedor.nombre;
  o.CODIGO_PROVEEDOR = proveedor.codigo;
  o.PLAZO_MARACAY = proveedor.plazos.maracay;
  o.PLAZO_EL_TIGRE = proveedor.plazos.el_tigre;
  o.PLAZO_BARQUISIMETO = proveedor.plazos.barquisimeto;
  o.PLAZO_ENTREGA = 'Maracay: ' + (proveedor.plazos.maracay || 'Por confirmar') +
    ' · El Tigre: ' + (proveedor.plazos.el_tigre || 'Por confirmar') +
    ' · Barquisimeto: ' + (proveedor.plazos.barquisimeto || 'Por confirmar');
}

// Reutilizar las fórmulas reales de M:N de Productos, nunca inferir un margen.
function pamFormulasDetal_(libro) {
  var origen = libro.getSheetByName('Productos');
  if (!origen || origen.getLastRow() < 2 || origen.getLastColumn() < 14) {
    throw new Error('No se encontraron las fórmulas de detal en las columnas M:N de Productos.');
  }
  var formulas = origen.getRange(2, 13, origen.getLastRow() - 1, 2).getFormulasR1C1();
  return [0, 1].map(function(columna) {
    var indice = formulas.findIndex(function(f) { return !!f[columna]; });
    if (indice < 0) throw new Error('Falta la fórmula de detal en Productos, columna ' + (columna === 0 ? 'M' : 'N') + '.');
    var formula = formulas[indice][columna];
    if (/\b[A-Za-z_][A-Za-z0-9_]*\[[^\]]*[A-Za-z_][^\]]*\]/.test(formula)) {
      throw new Error('La fórmula de detal usa referencias de tabla. Comparte las fórmulas de M:N para adaptar esa referencia al catálogo PAM de prueba.');
    }
    var matricial = /\b(?:ARRAYFORMULA|MAP|BYROW|SCAN)\s*\(/i.test(formula);
    if (matricial && indice !== 0) throw new Error('La fórmula matricial de detal debe iniciar en la fila 2 para reutilizarse en prueba.');
    // Referencias explícitas a la propia hoja deben calcular sobre las filas de prueba.
    formula = formula.replace(/(?:'Productos'|\bProductos)!/gi, "'" + (pamModoReal_() ? "PAM_Catalogo_Fichas" : "PAM_Catalogo_Prueba") + "'!");
    return { columna: columna + 13, formula: formula, matricial: matricial };
  });
}

function pamSiguienteFilaCatalogo_(hojas) {
  var max = 1;
  pamFilas_(hojas.catalogo, 19).forEach(function(f, i) { if (f[0] || f[16]) max = i + 2; });
  pamFilas_(hojas.operaciones, 8).forEach(function(op) {
    if (op[4] !== 'PENDIENTE') return;
    var plan = JSON.parse(op[5]);
    if (plan.filaCatalogo) max = Math.max(max, plan.filaCatalogo);
  });
  return max + 1;
}

function pamAplicarDetal_(hoja, fila, formulas) {
  formulas.forEach(function(regla) {
    if (regla.matricial) {
      var raiz = hoja.getRange(2, regla.columna);
      if (raiz.getFormulasR1C1()[0][0] !== regla.formula) {
        // Solo las columnas calculadas del catálogo de prueba. Las filas antiguas se recalculan.
        hoja.getRange(2, regla.columna, Math.max(hoja.getLastRow(), fila) - 1, 1).clearContent();
        raiz.setFormulaR1C1(regla.formula);
      }
    } else {
      hoja.getRange(fila, regla.columna).setFormulaR1C1(regla.formula);
    }
  });
}

function obtenerProveedoresPAM(rol) {
  pamExigirDemo_(rol, 'interno');
  return pamLeerProveedores_(pamLibro_());
}
