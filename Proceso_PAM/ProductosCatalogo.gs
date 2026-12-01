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
  items.push({fila:i+1,codigo:String(pamLeerCelda_(f[0])||''),marca:String(pamLeerCelda_(f[1])||''),descripcion:f[0]?'':String(pamLeerCelda_(f[6])||'').slice(0,140),huella:pamHashCatalogo_(identidad)});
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
 if(datos.productos_codigo!==objeto.CODIGO_MAESTRO || datos.productos_revision!==orden.revision || !Number.isInteger(fila) || fila<2 || fila>orden.items.length+2)throw new Error('CATALOGO_POSICION: El catálogo o el código cambiaron. Actualiza el selector y confirma de nuevo la ubicación.');
 if(orden.items.some(function(p){return pamCodigoProducto_(p.codigo)===pamCodigoProducto_(objeto.CODIGO_MAESTRO);}))throw new Error('CATALOGO_DUPLICADO: Ese código ya existe en Productos. No se duplicará ni se sobrescribirá.');
 // Comprobar las fórmulas antes de registrar una operación o insertar filas.
 pamPlantillasProducto_(orden.hoja,fila);
 return {metadata_id:(parseInt(Utilities.getUuid().replace(/-/g,'').slice(0,8),16)&0x7fffffff)||1,fila:fila,revision:orden.revision,hoja_id:orden.hoja.getSheetId(),codigo:objeto.CODIGO_MAESTRO,anterior:orden.items[fila-3]?orden.items[fila-3].huella:null,siguiente:orden.items[fila-2]?orden.items[fila-2].huella:null};
}
function pamPlantillasProducto_(hoja,fila){
 var fin=Math.max(2,hoja.getLastRow()),a1=hoja.getRange(2,13,fin-1,2).getFormulas(),r1=hoja.getRange(2,13,fin-1,2).getFormulasR1C1();
 return [0,1].map(function(c){
  var indices=[];a1.forEach(function(f,i){if(f[c])indices.push(i);});
  if(!indices.length)throw new Error('CATALOGO_FORMULA: Falta la fórmula de detal en '+(c?'N':'M')+' de Productos.');
  var matrices=indices.filter(function(i){return /\b(?:ARRAYFORMULA|MAP|BYROW|SCAN)\s*\(/i.test(a1[i][c]);});
  if(matrices.length){
   if(matrices.length!==1 || matrices[0]!==0 || indices.length!==1)throw new Error('CATALOGO_FORMULA: Revisa la fórmula matricial de detal; debe ser única e iniciar en la fila 2.');
   return {columna:c+13,matricial:true,formula:a1[0][c],fila:2};
  }
  indices.sort(function(a,b){return Math.abs(a+2-Math.max(2,fila-1))-Math.abs(b+2-Math.max(2,fila-1));});
  return {columna:c+13,matricial:false,formula:a1[indices[0]][c],r1c1:r1[indices[0]][c],fila:indices[0]+2};
 });
}
function pamBuscarProductoPublicado_(libro,operacion){
 var res;try{res=pamSheetsCatalogo_().DeveloperMetadata.search({dataFilters:[{developerMetadataLookup:{metadataKey:PAM_PRODUCTO_META_,metadataValue:operacion,visibility:'DOCUMENT'}}]},libro.getId());}catch(error){throw new Error('CATALOGO_API: No se pudo comprobar la publicación. Revisa que Google Sheets API v4 esté habilitada y reintenta el mismo envío.');}
 var encontrados=res.matchedDeveloperMetadata||[];
 if(encontrados.length>1)throw new Error('CATALOGO_MARCADOR: La operación tiene más de una fila marcada. Revisa Productos antes de continuar.');
 if(!encontrados.length)return null;
 var ubicacion=encontrados[0].developerMetadata.location.dimensionRange,hoja=libro.getSheetByName('Productos');
 if(!ubicacion || ubicacion.sheetId!==hoja.getSheetId() || ubicacion.dimension!=='ROWS' || ubicacion.endIndex!==ubicacion.startIndex+1)throw new Error('CATALOGO_MARCADOR: Ubicación de publicación no válida.');
 return {hoja:hoja,fila:ubicacion.startIndex+1};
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
 if(plan && Object.prototype.hasOwnProperty.call(plan,'anterior')){
  function huella(row){row=row||[];var identidad=Array.from({length:7},function(_,i){return row[i]==null?'':row[i];}).concat([row[14]==null?'':row[14],row[15]==null?'':row[15]]);return identidad.slice(0,7).some(function(v){return v!=='';})?pamHashCatalogo_(identidad):null;}
  var antes=publicado.fila===2?null:huella(vecinos[0]),despues=huella(vecinos[publicado.fila-inicio+1]);
  if(antes!==plan.anterior || despues!==plan.siguiente)throw new Error('CATALOGO_UBICACION: El producto está registrado, pero sus vecinos cambiaron. Revisa su posición en Productos y reintenta el mismo envío; no se insertará otra fila.');
 }
 if(pamCodigoProducto_(f[0])!==pamCodigoProducto_(objeto.CODIGO_MAESTRO) || String(f[1])!==objeto.MARCA || String(f[14])!==objeto.CODIGO_PROVEEDOR || Number(f[10])!==objeto.PRECIO_MAYOR_BCV || Number(f[11])!==objeto.PRECIO_MAYOR_DIV)throw new Error('CATALOGO_PENDIENTE: La fila publicada cambió. Revisa el registro antes de reintentar.');
 if(f.slice(12,14).some(function(n){return typeof n!=='number' || !isFinite(n) || n<=0;}))throw new Error('CATALOGO_DETAL: El producto está registrado, pero las fórmulas M:N no devolvieron dos precios positivos. Corrige las fórmulas y reintenta el mismo envío; no se insertará otra fila.');
 return {fila:publicado.fila,detalle:f.slice(12,14)};
}
function pamPublicarProducto_(libro,plan,objeto,operacion){
 var existente=pamBuscarProductoPublicado_(libro,operacion);
 if(existente)return pamVerificarProducto_(existente,objeto,plan);
 var orden=pamOrdenProductos_(libro),hoja=orden.hoja,fila=plan.fila,sid=hoja.getSheetId();
 if(!Number.isInteger(plan.metadata_id) || plan.metadata_id<1)throw new Error('CATALOGO_POSICION: Revisa la ubicación de este envío antes de reintentar.');
 if(orden.revision!==plan.revision || sid!==plan.hoja_id)throw new Error('CATALOGO_POSICION: El orden cambió después de confirmar. Se conserva el envío pendiente; revisa su ubicación antes de reintentar.');
 if(orden.items.some(function(p){return pamCodigoProducto_(p.codigo)===pamCodigoProducto_(objeto.CODIGO_MAESTRO);}))throw new Error('CATALOGO_DUPLICADO: Otro registro ya utiliza ese código. No se sobrescribió.');
 var plantillas=pamPlantillasProducto_(hoja,fila),limite=hoja.getMaxRows(),ancho=Math.max(16,hoja.getLastColumn());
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
 try{pamSheetsCatalogo_().batchUpdate({requests:requests},libro.getId());}
 catch(error){
  // Una respuesta perdida se reconcilia por el marcador, sin repetir la inserción.
  var recuperado;try{recuperado=pamBuscarProductoPublicado_(libro,operacion);}catch(ignorado){}
  if(recuperado)return pamVerificarProducto_(recuperado,objeto,plan);
  throw new Error('CATALOGO_PENDIENTE: No se pudo confirmar el registro. Reintenta el mismo envío; se comprobará si ya fue insertado antes de crear otra fila.');
 }
 var publicado=pamBuscarProductoPublicado_(libro,operacion);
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
 return pamAplicarOperacion_(envio.hojas,envio.fila,envio.operacion);
 });
}
