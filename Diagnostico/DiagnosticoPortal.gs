// Copiar como Script DiagnosticoPortal en Ventas, Compras o PAM; ejecutar desde el editor.
// Solo verifica conexión: no cambia usuarios, secretos, URLs, hojas ni pedidos.
function diagnosticoPortalErrorGoogle_(error){
 var original=String(error&&error.message||error||'Error sin detalle'),codigo=/too many scripts running|simultaneous executions/i.test(original)?'CONCURRENCIA_GOOGLE':/too many times.*short time|rate limit/i.test(original)?'LIMITE_FRECUENCIA':/too many times|quota|limit exceeded|too much computer time/i.test(original)?'CUOTA_GOOGLE':/timed? ?out|timeout/i.test(original)?'TIEMPO_AGOTADO':/permission|authorization|not authorized/i.test(original)?'AUTORIZACION_GOOGLE':'FALLO_PETICION_EXTERNA';
 var detalle=original.replace(/https?:\/\/[^\s\x22'<>]+/gi,'[URL omitida]').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,'[correo omitido]').replace(/[A-Za-z0-9_-]{32,}/g,'[identificador omitido]').slice(0,700);
 return {codigo:codigo,detalle_google:detalle};
}
function diagnosticarConexionPortalRIM(silencioso){
 var activo=String(Session.getActiveUser().getEmail()||'').toLowerCase(),efectivo=String(Session.getEffectiveUser().getEmail()||'').toLowerCase();
 if(activo!=='alzurokelvin17@gmail.com'||activo!==efectivo)throw new Error('ACCESO_DENEGADO: Ejecuta desde el editor con la cuenta propietaria.');
 var resultado={modulo:typeof RIM_PORTAL_APP_==='string'?RIM_PORTAL_APP_:'SIN_ADAPTADOR',conexion:'NO_VERIFICADA',firma:'NO_VERIFICADA'},p=PropertiesService.getScriptProperties(),url=p.getProperty('RIM_PORTAL_URL')||'';
 function terminar(){if(silencioso!==true)console.log(JSON.stringify(resultado));return resultado;}
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)){resultado.conexion='URL_NO_VALIDA';return terminar();}
 var respuesta;
 try{respuesta=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload:'{}',followRedirects:true,validateHttpsCertificates:true,muteHttpExceptions:true});}
 catch(e){var fallo=diagnosticoPortalErrorGoogle_(e);resultado.conexion=fallo.codigo;resultado.detalle_google=fallo.detalle_google;return terminar();}
 resultado.http=respuesta.getResponseCode();
 if(resultado.http!==200){resultado.conexion=resultado.http===401||resultado.http===403?'ACCESO_GOOGLE_BLOQUEADO: Revisa Cualquier usuario y Ejecutar como propietario.':resultado.http===429?'LIMITE_TEMPORAL_GOOGLE':'RESPUESTA_HTTP_NO_VALIDA';return terminar();}
 var datos;try{datos=JSON.parse(respuesta.getContentText());}catch(e){resultado.conexion='RESPUESTA_NO_JSON: Revisa acceso público, autorización del propietario y URL /exec vigente.';return terminar();}
 if(!datos||datos.exito!==false||datos.error!=='ENLACE_INVALIDO'){resultado.conexion='RESPUESTA_INESPERADA: Revisa que sea la implementación del Portal actual.';return terminar();}
 resultado.conexion='ENDPOINT_ACCESIBLE_Y_PROTEGIDO';
 if(typeof rimPortalPeticion_!=='function'){resultado.firma='FALTA_ADAPTADOR';return terminar();}
 try{rimPortalPeticion_('sesion','0'.repeat(64));resultado.firma='RESPUESTA_INESPERADA';}
 catch(e){var codigo=String(e.message||'').split(':')[0];resultado.firma=codigo==='SESION_REQUERIDA'?'FIRMA_VALIDADA: La sesión de prueba inexistente fue rechazada correctamente.':codigo==='PORTAL_CONFIG'?'CONFIGURACION_INCOMPLETA':codigo==='PORTAL_ENLACE'?'FIRMA_NO_VALIDADA: Revisa el secreto y la versión publicada, sin regenerarlos.':'CONEXION_INTERRUMPIDA: Repite el diagnóstico y revisa Ejecuciones.';}
 return terminar();
}

// Prueba desde el editor: conexión firmada y acceso de lectura, sin token de navegador.
function diagnosticarModuloRIM(){
 var r=diagnosticarConexionPortalRIM(true);r.lectura={estado:'NO_COMPROBADA'};
 if(r.conexion!=='ENDPOINT_ACCESIBLE_Y_PROTEGIDO'||String(r.firma).indexOf('FIRMA_VALIDADA:')!==0){console.log(JSON.stringify(r));return r;}
 try{
  var libro=r.modulo==='pam'?(typeof pamLibro_==='function'?pamLibro_():null):(typeof obtenerLibroCentral_==='function'?obtenerLibroCentral_():null);
  if(!libro)throw new Error('LIBRO_NO_DISPONIBLE: El helper del módulo no devolvió un libro.');
  var nombres=r.modulo==='ventas'?['Productos','Solicitudes_Pedidos']:r.modulo==='pam'?['PAM_Solicitudes','PAM_Eventos','PAM_Operaciones','Productos']:r.modulo==='compras'?['Solicitudes_Pedidos','Leyenda_Proveedores']:[];
  if(!nombres.length)throw new Error('MODULO_NO_RECONOCIDO');
  var tablas=nombres.map(function(nombre){var hoja=libro.getSheetByName(nombre);if(!hoja&&nombre==='Leyenda_Proveedores')hoja=libro.getSheetByName('Leyenda de proveedores');return {tabla:nombre,existe:!!hoja,filas:hoja?Math.max(0,hoja.getLastRow()-1):0};});
  r.lectura={estado:tablas.every(function(t){return t.existe;})?'HOJAS_ACCESIBLES_DESDE_EDITOR':'REVISAR_HOJAS_AUSENTES',tablas:tablas};
  if(r.modulo==='pam'){var p=PropertiesService.getScriptProperties();r.pam={modo_real:p.getProperty('PAM_KOMMO_REAL')==='SI',equipo_activo:p.getProperty('PAM_EQUIPO_ACTIVO')==='SI',sheets_api_disponible:typeof Sheets!=='undefined'&&!!Sheets.Spreadsheets&&typeof Sheets.Spreadsheets.batchUpdate==='function'};}
 }catch(e){var fallo=diagnosticoPortalErrorGoogle_(e);r.lectura={estado:'ERROR_LECTURA',codigo:fallo.codigo,detalle_google:fallo.detalle_google};}
 console.log(JSON.stringify(r));return r;
}
