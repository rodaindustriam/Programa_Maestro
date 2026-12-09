// Publicación real de Data en Productos. Requiere el servicio avanzado Google Sheets v4.
var PAM_PRODUCTO_META_='PAM_PRODUCTO_OPERACION';
function pamCodigoProducto_(valor){return String(valor||'').normalize('NFKC').trim().replace(/\s+/g,' ').toUpperCase();}
function pamHashCatalogo_(valor){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(valor))).replace(/=+$/,'');}
function pamOrdenProductos_(libro){
 var hoja=libro.getSheetByName('Productos');
 if(!hoja || hoja.getLastColumn()<16)throw new Error('CATALOGO_ESTRUCTURA: Se requieren las columnas A:P de Productos.');
 var datos=hoja.getRange(1,1,Math.max(hoja.getLastRow(),2),16).getValues(),ultimo=0;
 for(var i=1;i<datos.length;i++)if(datos[i].slice(0,7).some(function(v){return v!=='' && v!=null;}))ultimo=i;
 var items=[];
 for(var i=1;i<=ultimo;i++){
  var f=datos[i],identidad=f.slice(0,7).concat(f.slice(14,16));
  items.push({fila:i+1,codigo:String(pamLeerCelda_(f[0])||''),marca:String(pamLeerCelda_(f[1])||''),descripcion:f[0]?'':String(pamLeerCelda_(f[6])||'').slice(0,140),huella:JSON.stringify(identidad)});
 }
 return {hoja:hoja,items:items,revision:pamHashCatalogo_([hoja.getSheetId(),datos[0],items.map(function(p){return [p.fila,p.huella];})])};
}
function obtenerOrdenProductosPAM(rol){
 pamExigirDemo_(rol,'data');
 if(!pamModoReal_())throw new Error('CATALOGO_MODO: La demo no publica en Productos.');
 var orden=pamOrdenProductos_(pamLibro_());
 return {exito:true,revision:orden.revision,items:orden.items.map(function(p){return {fila:p.fila,codigo:p.codigo,marca:p.marca,descripcion:p.descripcion};}),primera:2,ultima:orden.items.length+2};
}
function pamSheetsCatalogo_(){
 if(typeof Sheets==='undefined' || !Sheets.Spreadsheets || !Sheets.Spreadsheets.batchUpdate || !Sheets.Spreadsheets.DeveloperMetadata || !Sheets.Spreadsheets.Values)throw new Error('CATALOGO_SERVICIO: Activa Google Sheets API v4 en Servicios del proyecto Proceso PAM.');
 return Sheets.Spreadsheets;
}
function pamPrepararProducto_(libro,objeto,datos){
 pamSheetsCatalogo_();
 var orden=pamOrdenProductos_(libro),fila=Number(datos.productos_fila);
 if(datos.confirmar_ubicacion!=='on')throw new Error('CATALOGO_CONFIRMACION: Confirma la posición entre los dos productos mostrados.');
 var compartido=/^COMPARTIDO_V1(?::[A-Za-z0-9_-]{1,100})?$/.test(String(datos.productos_revision||''));
 if(datos.productos_codigo!==objeto.CODIGO_MAESTRO || (!compartido&&datos.productos_revision!==orden.revision) || !Number.isInteger(fila) || fila<2 || fila>orden.items.length+2)throw new Error('CATALOGO_POSICION: El catálogo o el código cambiaron. Actualiza el selector y confirma de nuevo la ubicación.');
 var coincidencias=orden.items.filter(function(p){return pamCodigoProducto_(p.codigo)===pamCodigoProducto_(objeto.CODIGO_MAESTRO);});
 if(coincidencias.length){
  if(coincidencias.length!==1 || coincidencias[0].codigo!==objeto.CODIGO_MAESTRO)throw new Error('CATALOGO_DUPLICADO: El código coincide con otro registro. Revisa su nombre exacto; no se duplicará ni se sobrescribirá.');
  pamVerificarProducto_({hoja:orden.hoja,fila:coincidencias[0].fila},objeto,null);
  return {existente:true,fila:coincidencias[0].fila,hoja_id:orden.hoja.getSheetId(),codigo:objeto.CODIGO_MAESTRO};
 }
 // La copia compartida guía la selección; la posición se valida una vez al guardar.
 if(compartido){
  var anclas;try{anclas=JSON.parse(datos.productos_anclas||'null');}catch(e){}
  function referencia(p){return p?{codigo:p.codigo,marca:p.marca,descripcion:p.codigo?'':p.descripcion}:null;}
  if(!anclas||JSON.stringify(anclas.anterior)!==JSON.stringify(referencia(orden.items[fila-3]))||JSON.stringify(anclas.siguiente)!==JSON.stringify(referencia(orden.items[fila-2])))throw new Error('CATALOGO_POSICION: Cambiaron las referencias vecinas. Actualiza el catálogo y confirma de nuevo.');
 }
 // Comprobar las fórmulas antes de registrar una operación o insertar filas.
 var plantillas=pamPlantillasProducto_(orden.hoja,fila);
 var resultado={metadata_id:(parseInt(Utilities.getUuid().replace(/-/g,'').slice(0,8),16)&0x7fffffff)||1,fila:fila,revision:orden.revision,hoja_id:orden.hoja.getSheetId(),codigo:objeto.CODIGO_MAESTRO,anterior:orden.items[fila-3]?orden.items[fila-3].huella:null,siguiente:orden.items[fila-2]?orden.items[fila-2].huella:null,anterior_codigo:orden.items[fila-3]?orden.items[fila-3].codigo:null,siguiente_codigo:orden.items[fila-2]?orden.items[fila-2].codigo:null};
 Object.defineProperty(resultado,'contexto',{value:{orden:orden,plantillas:plantillas},enumerable:false});return resultado;
}
function pamPlantillasProducto_(hoja,fila){
 var fin=Math.max(2,hoja.getLastRow()),a1=hoja.getRange(2,13,fin-1,2).getFormulas();
 return [0,1].map(function(c){
  var indices=[];a1.forEach(function(f,i){if(f[c])indices.push(i);});
  if(!indices.length)throw new Error('CATALOGO_FORMULA: Falta la fórmula de detal en '+(c?'N':'M')+' de Productos.');
  var matrices=indices.filter(function(i){return /\b(?:ARRAYFORMULA|MAP|BYROW|SCAN)\s*\(/i.test(a1[i][c]);});
  if(matrices.length){
   if(matrices.length!==1 || matrices[0]!==0 || indices.length!==1)throw new Error('CATALOGO_FORMULA: Revisa la fórmula matricial de detal; debe ser única e iniciar en la fila 2.');
   return {columna:c+13,matricial:true,formula:a1[0][c],fila:2};
  }
  var mejor=indices[0];indices.forEach(function(i){if(Math.abs(i+2-Math.max(2,fila-1))<Math.abs(mejor+2-Math.max(2,fila-1)))mejor=i;});
  return {columna:c+13,matricial:false,formula:a1[mejor][c],fila:mejor+2};
 });
}
function pamBuscarProductoPublicado_(libro,operacion){
 var res;try{res=pamSheetsCatalogo_().DeveloperMetadata.search({dataFilters:[{developerMetadataLookup:{metadataKey:PAM_PRODUCTO_META_,metadataValue:operacion,visibility:'DOCUMENT'}}]},libro.getId());}catch(error){throw new Error('CATALOGO_API: No se pudo comprobar la publicación. Revisa que Google Sheets API v4 esté habilitada y reintenta el mismo envío.');}
 var encontrados=res.matchedDeveloperMetadata||[];
 if(encontrados.length>1)throw new Error('CATALOGO_MARCADOR: La operación tiene más de una fila marcada. Revisa Productos antes de continuar.');
 if(!encontrados.length)return null;
 return pamFilaMarcador_(libro,encontrados[0].developerMetadata);
}
function pamFilaMarcador_(libro,metadata){
 var hoja=libro.getSheetByName('Productos'),loc=metadata && metadata.location||{},d=loc.dimensionRange||{};
 // Las respuestas JSON pueden omitir valores predeterminados (sheetId=0).
 var sid=Number(d.sheetId==null?(loc.sheetId==null?0:loc.sheetId):d.sheetId),inicio=Number(d.startIndex==null?0:d.startIndex);
 var fin=d.endIndex==null && loc.locationType==='ROW'?inicio+1:Number(d.endIndex);
 if(sid===Number(hoja.getSheetId()) && d.dimension==='ROWS' && Number.isInteger(inicio) && inicio>=1 && fin===inicio+1)return {hoja:hoja,fila:inicio+1};
 // Resolver el rango por el propio ID de metadata si la ubicación viene incompleta.
 var api=pamSheetsCatalogo_();
 if(metadata && metadata.metadataId!=null && api.Values.batchGetByDataFilter){
  var res=api.Values.batchGetByDataFilter({dataFilters:[{developerMetadataLookup:{metadataId:Number(metadata.metadataId)}}],valueRenderOption:'UNFORMATTED_VALUE'},libro.getId());
  var filas=(res.valueRanges||[]).map(function(v){var rango=String(v.valueRange && v.valueRange.range||''),m=rango.match(/^(?:'((?:[^']|'')+)'|([^!]+))!(?:[A-Z]+)?(\d+)(?::(?:[A-Z]+)?(\d+))?$/);if(!m)return null;var nombre=(m[1]||m[2]).replace(/''/g,"'"),fila=Number(m[3]);return nombre==='Productos' && fila>=2 && (!m[4] || Number(m[4])===fila)?fila:null;}).filter(function(f){return f!=null;});
  if(filas.length===1)return {hoja:hoja,fila:filas[0]};
 }
 throw new Error('CATALOGO_MARCADOR: No se pudo resolver la fila registrada. El producto no se volverá a insertar; revisa el diagnóstico de publicaciones.');
}
function pamCeldaSheets_(v){
 if(typeof v==='number')return {userEnteredValue:{numberValue:v}};
 if(typeof v==='boolean')return {userEnteredValue:{boolValue:v}};
 // stringValue mantiene códigos y descripciones como texto, incluso si empiezan con =.
 return {userEnteredValue:{stringValue:String(v==null?'':v)}};
}
function pamVerificarProducto_(publicado,objeto,plan){
 SpreadsheetApp.flush();
 var f=[],vecinos=[],inicio=Math.max(1,publicado.fila-1);
 for(var intento=0;intento<3;intento++){
 var respuesta=pamSheetsCatalogo_().Values.get(pamLibro_().getId(),"'Productos'!A"+inicio+':P'+(publicado.fila+1),{valueRenderOption:'UNFORMATTED_VALUE'});vecinos=respuesta.values||[];f=vecinos[publicado.fila-inicio]||[];
 if(f.slice(12,14).length===2 && f.slice(12,14).every(function(n){return typeof n==='number' && isFinite(n) && n>0;}))break;
 if(intento<2)Utilities.sleep(150);
 }
 var aviso='';
 // Las huellas antiguas mezclaban fechas de SpreadsheetApp con seriales de la API.
 // La identidad y los precios de la fila marcada son la prueba de registro.
 if(plan && Object.prototype.hasOwnProperty.call(plan,'anterior_codigo')){
  var antes=publicado.fila===2?null:String((vecinos[0]||[])[0]||''),despues=String((vecinos[publicado.fila-inicio+1]||[])[0]||'')||null;
  if((antes||null)!==(plan.anterior_codigo||null) || despues!==(plan.siguiente_codigo||null))aviso='El producto está registrado; revisa su posición porque sus vecinos cambiaron.';
 }
 if(pamCodigoProducto_(f[0])!==pamCodigoProducto_(objeto.CODIGO_MAESTRO) || String(f[1])!==objeto.MARCA || String(f[14])!==objeto.CODIGO_PROVEEDOR || Number(f[10])!==objeto.PRECIO_MAYOR_BCV || Number(f[11])!==objeto.PRECIO_MAYOR_DIV)throw new Error('CATALOGO_PENDIENTE: La fila publicada cambió. Revisa el registro antes de reintentar.');
 if(f.slice(12,14).length!==2 || f.slice(12,14).some(function(n){return typeof n!=='number' || !isFinite(n) || n<=0;}))throw new Error('CATALOGO_DETAL: El producto está registrado, pero las fórmulas M:N no devolvieron dos precios positivos. Corrige las fórmulas y reintenta el mismo envío; no se insertará otra fila.');
 return {fila:publicado.fila,detalle:f.slice(12,14),advertencia:aviso};
}
function pamPublicarProducto_(libro,plan,objeto,operacion,contexto){
 var existente=pamLocalizarProductoExistente_(libro,operacion,objeto.CODIGO_MAESTRO);
 if(existente)return pamVerificarProducto_(existente,objeto,plan);
 if(plan.existente)throw new Error('CATALOGO_PENDIENTE: El producto existente ya no se encuentra. No se insertará otra fila.');
 var orden=contexto?contexto.orden:pamOrdenProductos_(libro),hoja=orden.hoja,fila=plan.fila,sid=hoja.getSheetId();
 if(contexto)pamVerificarOrdenVigente_(libro,orden);
 if(!Number.isInteger(plan.metadata_id) || plan.metadata_id<1)throw new Error('CATALOGO_POSICION: Revisa la ubicación de este envío antes de reintentar.');
 if(orden.revision!==plan.revision || sid!==plan.hoja_id)throw new Error('CATALOGO_POSICION: El orden cambió después de confirmar. Se conserva el envío pendiente; revisa su ubicación antes de reintentar.');
 if(orden.items.some(function(p){return pamCodigoProducto_(p.codigo)===pamCodigoProducto_(objeto.CODIGO_MAESTRO);}))throw new Error('CATALOGO_DUPLICADO: Otro registro ya utiliza ese código. No se sobrescribió.');
 var plantillas=contexto?contexto.plantillas:pamPlantillasProducto_(hoja,fila),limite=hoja.getMaxRows(),ancho=Math.max(16,hoja.getLastColumn());
 function rango(row,col,cols){return {sheetId:sid,startRowIndex:row-1,endRowIndex:row,startColumnIndex:col-1,endColumnIndex:col-1+cols};}
 var requests=fila>limite?[{appendDimension:{sheetId:sid,dimension:'ROWS',length:1}}]:[{insertDimension:{range:{sheetId:sid,dimension:'ROWS',startIndex:fila-1,endIndex:fila},inheritFromBefore:fila>2}}];
 var origen=Math.max(2,Math.min(fila-1,Math.max(2,hoja.getLastRow()))),desplazado=origen+(origen>=fila?1:0);
 requests.push({copyPaste:{source:rango(desplazado,1,ancho),destination:rango(fila,1,ancho),pasteType:'PASTE_FORMAT'}});
 requests.push({copyPaste:{source:rango(desplazado,1,16),destination:rango(fila,1,16),pasteType:'PASTE_DATA_VALIDATION'}});
 var originalNuevo='NO',valorOriginal=hoja.getRange(origen,16).getValues()[0][0];
 if(typeof valorOriginal==='boolean')originalNuevo=false;
 var reglaOriginal=hoja.getRange(origen,16);
 if(typeof reglaOriginal.getDataValidation==='function'){var validacion=reglaOriginal.getDataValidation();if(validacion && String(validacion.getCriteriaType())==='CHECKBOX'){var opciones=validacion.getCriteriaValues();originalNuevo=opciones.length>1?opciones[1]:false;}}
 var valores=[objeto.CODIGO_MAESTRO,objeto.MARCA,objeto.MEDIDA_INTERNA,objeto.MEDIDA_EXTERNA,objeto.ANCHO,objeto.OTRAS_REFERENCIAS,objeto.DESCRIPCION,0,0,0,objeto.PRECIO_MAYOR_BCV,objeto.PRECIO_MAYOR_DIV];
 requests.push({updateCells:{range:rango(fila,1,12),rows:[{values:valores.map(pamCeldaSheets_)}],fields:'userEnteredValue'}});
 requests.push({updateCells:{range:rango(fila,15,2),rows:[{values:[objeto.CODIGO_PROVEEDOR,originalNuevo].map(pamCeldaSheets_)}],fields:'userEnteredValue'}});
 plantillas.forEach(function(p){
  if(p.matricial){
   if(fila===2){
    requests.push({updateCells:{range:rango(3,p.columna,1),rows:[{values:[{}]}],fields:'userEnteredValue'}});
    requests.push({updateCells:{range:rango(2,p.columna,1),rows:[{values:[{userEnteredValue:{formulaValue:p.formula}}]}],fields:'userEnteredValue'}});
   }
  }else requests.push({copyPaste:{source:rango(p.fila+(p.fila>=fila?1:0),p.columna,1),destination:rango(fila,p.columna,1),pasteType:'PASTE_FORMULA'}});
 });
 requests.push({createDeveloperMetadata:{developerMetadata:{metadataId:plan.metadata_id,metadataKey:PAM_PRODUCTO_META_,metadataValue:operacion,visibility:'DOCUMENT',location:{dimensionRange:{sheetId:sid,dimension:'ROWS',startIndex:fila-1,endIndex:fila}}}}});
 // Inserción, valores, fórmulas y marcador forman un único lote atómico de Sheets.
 var lote;try{lote=pamSheetsCatalogo_().batchUpdate({requests:requests},libro.getId());}
 catch(error){
  // Una respuesta perdida se reconcilia por el marcador, sin repetir la inserción.
  var recuperado;try{recuperado=pamBuscarProductoPublicado_(libro,operacion);}catch(ignorado){}
  if(recuperado)return pamVerificarProducto_(recuperado,objeto,plan);
  throw new Error('CATALOGO_PENDIENTE: No se pudo confirmar el registro. Reintenta el mismo envío; se comprobará si ya fue insertado antes de crear otra fila.');
 }
 var creado=lote && (lote.replies||[]).find(function(r){return r.createDeveloperMetadata && r.createDeveloperMetadata.developerMetadata;}),publicado=creado?pamFilaMarcador_(libro,creado.createDeveloperMetadata.developerMetadata):pamBuscarProductoPublicado_(libro,operacion);
 if(!publicado)throw new Error('CATALOGO_PENDIENTE: Falta confirmar el marcador del producto. Conserva y reintenta el mismo envío.');
 return pamVerificarProducto_(publicado,objeto,plan);
}

function pamEnvioProducto_(id,perfil){
 var hojas=pamPreparar_(pamLibro_()),ops=pamFilas_(hojas.operaciones,8),i=ops.findIndex(function(op){return op[0]===id;});
 if(i<0 || ops[i][1]!=='PUBLICAR_PRUEBA' || ops[i][4]!=='PENDIENTE' || ops[i][7]!==perfil.email)throw new Error('CATALOGO_ENVIO: No hay un envío pendiente de tu cuenta para reubicar.');
 var plan=JSON.parse(ops[i][5]);if(!plan.productos)throw new Error('CATALOGO_ENVIO: Ese envío no publica en Productos.');
 if(pamBuscarProductoPublicado_(pamLibro_(),id))throw new Error('CATALOGO_REGISTRADO: El producto ya tiene una fila. Reintenta el envío para confirmar sus fórmulas; no cambies su ubicación.');
 return {hojas:hojas,fila:i+2,operacion:ops[i],plan:plan};
}
function obtenerEnvioProductoPendientePAM(id,rol){
 var perfil=pamExigirDemo_(rol,'data');
 return pamConBloqueo_(function(){var envio=pamEnvioProducto_(pamTexto_(id,100),perfil);return {exito:true,datos:envio.plan.entrada,codigo:envio.plan.objeto.CODIGO_MAESTRO};});
}
function reubicarEnvioProductoPAM(datos,rol){
 var perfil=pamExigirDemo_(rol,'data');
 return pamConBloqueo_(function(){
 var envio=pamEnvioProducto_(pamTexto_(datos.operacion,100),perfil);
 envio.plan.productos=pamPrepararProducto_(pamLibro_(),envio.plan.objeto,datos);
 // La entrada original sigue intacta para reconocer los reintentos del navegador.
 envio.operacion[5]=JSON.stringify(envio.plan);envio.hojas.operaciones.getRange(envio.fila,6).setValue(envio.operacion[5]);SpreadsheetApp.flush();
 return pamAplicarOperacion_(envio.hojas,envio.fila,envio.operacion,envio.plan.productos.contexto);
 });
}

function pamVerificarOrdenVigente_(libro,orden){
 var res=pamSheetsCatalogo_().Values.get(libro.getId(),"'Productos'!A2:B",{valueRenderOption:'UNFORMATTED_VALUE'}),filas=res.values||[];
 var diferente=orden.items.some(function(p,i){var f=filas[i]||[];return String(f[0]||'')!==p.codigo || String(f[1]||'')!==p.marca;}) || filas.slice(orden.items.length).some(function(f){return f[0]||f[1];});
 if(diferente)throw new Error('CATALOGO_POSICION: El orden cambió antes de insertar. Actualiza y confirma la ubicación.');
}
function pamPuedeRecuperarProducto_(op,perfil){return perfil.data && (op[7]===perfil.email || perfil.rol==='administrador');}
function pamRecuperarRegistradas_(hojas,perfil,operaciones,solo){
 var registrados={},errores={},confirmados=[],procesados=0;
 if(!pamModoReal_() || !perfil.data)return {registrados:registrados,errores:errores,confirmados:confirmados};
 operaciones.forEach(function(op,i){
  if(op[1]!=='PUBLICAR_PRUEBA' || op[4]!=='PENDIENTE' || !pamPuedeRecuperarProducto_(op,perfil) || (solo && (Array.isArray(solo)?!solo.includes(op[0])&&!solo.includes(op[2]):solo!==op[0]&&solo!==op[2])) || procesados>=(solo?50:5))return;
  var plan=JSON.parse(op[5]);if(!plan.productos)return;procesados++;
  try{
   var fila=pamLocalizarProductoExistente_(pamLibro_(),op[0],plan.objeto.CODIGO_MAESTRO);if(!fila)return;
   registrados[op[2]]={operacion:op[0],fila:fila.fila};
   // Sólo confirma una fila existente y verificada. Nunca inserta al recuperar.
   var producto=pamVerificarProducto_(fila,plan.objeto,null);
   var res=pamAplicarOperacion_(hojas,i+2,op,null,producto);op[4]='CONFIRMADO';op[6]=JSON.stringify(res);confirmados.push({operacion:op[0],respuesta:res});
  }catch(error){errores[op[0]]=String(error.message||'No se pudo completar la confirmación.');}
 });
 return {registrados:registrados,errores:errores,confirmados:confirmados};
}
function recuperarRegistroProductoPAM(id,rol){
 var perfil=pamExigirDemo_(rol,'data');
 return pamConBloqueo_(function(){
  var hojas=pamPreparar_(pamLibro_()),ops=pamFilas_(hojas.operaciones,8),op=ops.find(function(o){return (o[0]===id || o[2]===id) && o[1]==='PUBLICAR_PRUEBA' && !!JSON.parse(o[5]).productos && pamPuedeRecuperarProducto_(o,perfil);});
  if(!op)throw new Error('CATALOGO_ENVIO: No se encontró una publicación para recuperar.');
  if(op[4]==='CONFIRMADO'){var res=JSON.parse(op[6]||'{}'),actual=pamBuscar_(hojas.solicitudes,op[2]);if(actual){res.solicitud=pamPublico_(actual.objeto);res.solicitud.publicado_productos=true;res.solicitud.producto_registrado=true;}return Object.assign({registrado:true,confirmado:true,operacion:op[0]},res);}
  var estado=pamRecuperarRegistradas_(hojas,perfil,ops,op[0]),ok=estado.confirmados.find(function(c){return c.operacion===op[0];});
  if(ok)return Object.assign({registrado:true,confirmado:true,operacion:op[0]},ok.respuesta);
  return {exito:true,registrado:!!estado.registrados[op[2]],confirmado:false,operacion:op[0],error:estado.errores[op[0]]||'Todavía no hay una fila registrada para ese envío.'};
 });
}

// Diagnóstico de lectura: muestra localización y último fallo, nunca credenciales.
function diagnosticarPublicacionesPAM(){
 pamKommoExigirPropietario_();var libro=pamLibro_(),hojas=pamPreparar_(libro),ops=pamFilas_(hojas.operaciones,8).filter(function(op){return op[1]==='PUBLICAR_PRUEBA' && op[4]==='PENDIENTE' && JSON.parse(op[5]).productos;}).slice(-5);
 var diagnostico=ops.map(function(op){var plan=JSON.parse(op[5]),r={operacion:op[0],solicitud:op[2],codigo:plan.objeto.CODIGO_MAESTRO,hoja_id:libro.getSheetByName('Productos').getSheetId(),ultimo_error:op[6]};try{var meta=pamSheetsCatalogo_().DeveloperMetadata.search({dataFilters:[{developerMetadataLookup:{metadataKey:PAM_PRODUCTO_META_,metadataValue:op[0]}}]},libro.getId());r.ubicaciones=(meta.matchedDeveloperMetadata||[]).map(function(m){return m.developerMetadata.location;});var p=pamBuscarProductoPublicado_(libro,op[0]);r.fila=p?p.fila:null;}catch(error){r.error=String(error.message);}return r;});
 diagnostico.forEach(function(r){console.log(JSON.stringify(r));});return {exito:true,pendientes:diagnostico};
}

// Nombre de catálogo: columna A, código completo incluida la marca.
// La coincidencia debe ser única y literal; nunca sobrescribe la fila encontrada.
function pamEncontrarNombreProducto_(libro,codigo){
 var hoja=libro.getSheetByName('Productos'),filas=[];
 if(!hoja || hoja.getLastRow()<2)return null;
 hoja.getRange(2,1,hoja.getLastRow()-1,1).getValues().forEach(function(f,i){if(String(pamLeerCelda_(f[0]))===String(codigo))filas.push(i+2);});
 if(filas.length>1)throw new Error('CATALOGO_DUPLICADO: Hay varios productos con exactamente el mismo nombre. Revisa Productos antes de continuar.');
 return filas.length?{hoja:hoja,fila:filas[0]}:null;
}

function pamLocalizarProductoExistente_(libro,operacion,codigo){
 try{return pamBuscarProductoPublicado_(libro,operacion)||pamEncontrarNombreProducto_(libro,codigo);}
 catch(error){
  if(!/CATALOGO_MARCADOR/.test(String(error.message)))throw error;
  var existente=pamEncontrarNombreProducto_(libro,codigo);if(existente)return existente;
  throw error; // Un marcador ilegible no autoriza a insertar otra fila.
 }
}
