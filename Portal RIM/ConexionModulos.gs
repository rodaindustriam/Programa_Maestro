// Pases opacos de un uso, ligados a aplicación y sesión central; nunca tokens en la URL.
var PORTAL_PASE_PREFIJO_='PORTAL_PASE_V1:';
var PORTAL_CARGA_PREFIJO_='PORTAL_CARGA_V1:';
function portalFirma_(secreto,accion,app,fecha,nonce,valor){
 return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(JSON.stringify(['RIM_PORTAL_V1',accion,app,String(fecha),nonce,valor]),secreto)).replace(/=+$/,'');
}
function portalIgual_(a,b){
 a=String(a||'');b=String(b||'');var d=a.length^b.length;for(var i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;
}
function abrirAplicacionPortal(app,token,integrado){
 var u=portalUsuario_(token);portalApp_(app);
 if(u.apps.indexOf(app)<0)throw new Error('APP_NO_AUTORIZADA: Tu perfil no tiene acceso a esa aplicación.');
 var url=portalUrl_(app),props=PropertiesService.getScriptProperties();
 if(app==='logistica' || !url || !props.getProperty('PORTAL_SECRETO_'+app.toUpperCase()))throw new Error('APP_SIN_CONEXION: Falta configurar esta aplicación.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var todas=props.getProperties();Object.keys(todas).forEach(function(k){if(k.indexOf(PORTAL_PASE_PREFIJO_)!==0 && k.indexOf(PORTAL_CARGA_PREFIJO_)!==0)return;try{if(JSON.parse(todas[k]).vence>Date.now())return;}catch(error){}props.deleteProperty(k);});
 var ticket=portalId_(),id=portalHash_(ticket),sesion=portalHash_(token);
 props.setProperty(PORTAL_PASE_PREFIJO_+id,JSON.stringify({app:app,sid:sesion,integrado:integrado===true,vence:Date.now()+90000}));
 if(integrado===true)props.setProperty(PORTAL_CARGA_PREFIJO_+id,JSON.stringify({app:app,sid:sesion,estado:'ABRIENDO',vence:Date.now()+300000}));
 return {app:app,carga_id:integrado===true?id:'',url:url+'?rim_ticket='+encodeURIComponent(ticket)};
 }finally{lock.releaseLock();}
}
function portalSesionEnlace_(sid,app){
 if(!/^[A-Za-z0-9_-]{32,128}$/.test(String(sid||'')))throw new Error('SESION_REQUERIDA');
 var raw=PropertiesService.getScriptProperties().getProperty(PORTAL_SESION_PREFIJO_+sid),s=raw && JSON.parse(raw),perfil=s && portalPerfil_(s.email);
 if(!s || !perfil || s.vence<=Date.now() || !isFinite(s.vence) || perfil.apps.indexOf(app)<0 || (s.versionSesion||0)!==(perfil.versionSesion||0))throw new Error('SESION_REQUERIDA');
 var preferencias=typeof portalParametros_==='function'?portalParametros_():null,modulo=typeof portalPerfilModulo_==='function'?portalPerfilModulo_(perfil,app,preferencias):null;if(modulo)modulo.alcance=portalHash_(modulo.alcance+':'+sid);
 var equipo=app==='ventas'&&modulo&&['propietario','supervisora'].indexOf(modulo.rol)>=0&&typeof portalDirectorio_==='function'?portalDirectorio_().filter(function(r){return r.activo&&r.modulos.ventas;}).map(function(r){return {email:r.email,nombre:portalNombreModulo_(r,'ventas'),rol:r.modulos.ventas.rol};}):null;
 return {email:perfil.email,sid:sid,vence:s.vence,perfil:modulo,equipo:equipo,preferencias:preferencias};
}
function portalResolverEnlace_(peticion){
 var p=peticion||{};portalApp_(p.app);
 if(['canjear','sesion','carga_lista','carga_lista_v2','carga_error'].indexOf(p.accion)<0 || !Number.isSafeInteger(p.fecha) || Math.abs(Date.now()-p.fecha)>60000 || !/^[a-zA-Z0-9_-]{32,128}$/.test(String(p.nonce||'')) || !/^[a-zA-Z0-9_-]{32,128}$/.test(String(p.valor||'')))throw new Error('ENLACE_INVALIDO');
 var secreto=PropertiesService.getScriptProperties().getProperty('PORTAL_SECRETO_'+p.app.toUpperCase());
 if(!secreto || !portalIgual_(p.firma,portalFirma_(secreto,p.accion,p.app,p.fecha,p.nonce,p.valor)))throw new Error('ENLACE_INVALIDO');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var cache=CacheService.getScriptCache(),repeticion='portal:nonce:'+p.app+':'+p.nonce;
 if(cache.get(repeticion))throw new Error('ENLACE_UTILIZADO');cache.put(repeticion,'1',120);
 if(p.accion==='sesion')return portalSesionEnlace_(p.valor,p.app);
 if(p.accion==='carga_lista' || p.accion==='carga_lista_v2' || p.accion==='carga_error'){
 var cp=PropertiesService.getScriptProperties(),ck=PORTAL_CARGA_PREFIJO_+p.valor,cr=cp.getProperty(ck),carga=cr && JSON.parse(cr);
 if(!carga || carga.app!==p.app || carga.vence<=Date.now())throw new Error('CARGA_VENCIDA');
 var cs=portalSesionEnlace_(carga.sid,p.app);if(p.accion==='carga_lista_v2')cp.setProperty('PORTAL_MODULO_CONTROL_V2:'+p.app,'2');else if(p.accion==='carga_lista')cp.setProperty('PORTAL_MODULO_CONTROL_V2:'+p.app,'0');
 if(carga.estado!=='LISTO')carga.estado=p.accion==='carga_error'?'ERROR':'LISTO';cp.setProperty(ck,JSON.stringify(carga));return cs;
 }
 var props=PropertiesService.getScriptProperties(),clave=PORTAL_PASE_PREFIJO_+portalHash_(p.valor),raw=props.getProperty(clave),ticket=raw && JSON.parse(raw);
 if(!ticket || ticket.vence<=Date.now() || ticket.app!==p.app)throw new Error('PASE_VENCIDO: Abre nuevamente la aplicación desde el Portal.');
 var sesion=portalSesionEnlace_(ticket.sid,p.app);
 sesion.integrado=ticket.integrado===true;
 if(sesion.integrado){sesion.carga_id=portalHash_(p.valor);var ck=PORTAL_CARGA_PREFIJO_+sesion.carga_id,cr=props.getProperty(ck),carga=cr && JSON.parse(cr);if(carga){carga.estado='DATOS';props.setProperty(ck,JSON.stringify(carga));}}
 props.deleteProperty(clave);return sesion;
 }finally{lock.releaseLock();}
}
function doPost(e){
 var respuesta;
 try{
 if(!e || !e.postData || String(e.postData.contents).length>5000)throw new Error('ENLACE_INVALIDO');
 respuesta={exito:true,sesion:portalResolverEnlace_(JSON.parse(e.postData.contents))};
 }catch(error){var mensaje=String(error.message||'');respuesta={exito:false,error:/^(SESION_REQUERIDA|PASE_VENCIDO|ENLACE_UTILIZADO)/.test(mensaje)?mensaje:'ENLACE_INVALIDO'};}
 return ContentService.createTextOutput(JSON.stringify(respuesta)).setMimeType(ContentService.MimeType.JSON);
}

// Solo devuelve el progreso de aperturas pertenecientes a la sesión que consulta.
function consultarPrecargaPortal(ids,token){
 var u=portalUsuario_(token),sid=portalHash_(token),props=PropertiesService.getScriptProperties();
 if(!Array.isArray(ids) || ids.length>3 || ids.some(function(id){return !/^[A-Za-z0-9_-]{32,128}$/.test(String(id));}))throw new Error('CARGA_INVALIDA');
 return ids.map(function(id){var raw=props.getProperty(PORTAL_CARGA_PREFIJO_+id),c=raw && JSON.parse(raw);
 if(!c || c.sid!==sid || u.apps.indexOf(c.app)<0)throw new Error('CARGA_NO_AUTORIZADA');
 return {id:id,app:c.app,estado:c.vence<=Date.now() && c.estado!=='LISTO'?'ERROR':c.estado};});
}
