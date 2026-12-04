// Copiar como Script DiagnosticoPortal en Compras o PAM; ejecutar desde el editor.
// Solo verifica conexión: no cambia usuarios, secretos, URLs, hojas ni pedidos.
function diagnosticarConexionPortalRIM(){
 var activo=String(Session.getActiveUser().getEmail()||'').toLowerCase(),efectivo=String(Session.getEffectiveUser().getEmail()||'').toLowerCase();
 if(activo!=='alzurokelvin17@gmail.com'||activo!==efectivo)throw new Error('ACCESO_DENEGADO: Ejecuta desde el editor con la cuenta propietaria.');
 var resultado={modulo:typeof RIM_PORTAL_APP_==='string'?RIM_PORTAL_APP_:'SIN_ADAPTADOR',conexion:'NO_VERIFICADA',firma:'NO_VERIFICADA'},p=PropertiesService.getScriptProperties(),url=p.getProperty('RIM_PORTAL_URL')||'';
 function terminar(){console.log(JSON.stringify(resultado));return resultado;}
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)){resultado.conexion='URL_NO_VALIDA';return terminar();}
 var respuesta;
 try{respuesta=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload:'{}',followRedirects:true,validateHttpsCertificates:true,muteHttpExceptions:true});}
 catch(e){resultado.conexion='ERROR_FETCH: Revisa autorización de UrlFetch, cuotas o disponibilidad de Google.';return terminar();}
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
