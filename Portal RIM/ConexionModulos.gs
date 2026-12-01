// Pases opacos de un uso, ligados a aplicación y sesión central; nunca tokens en la URL.
var PORTAL_PASE_PREFIJO_='PORTAL_PASE_V1:';
function portalFirma_(secreto,accion,app,fecha,nonce,valor){
 return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(JSON.stringify(['RIM_PORTAL_V1',accion,app,String(fecha),nonce,valor]),secreto)).replace(/=+$/,'');
}
function portalIgual_(a,b){
 a=String(a||'');b=String(b||'');var d=a.length^b.length;for(var i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0;
}
function abrirAplicacionPortal(app,token){
 var u=portalUsuario_(token);portalApp_(app);
 if(u.apps.indexOf(app)<0)throw new Error('APP_NO_AUTORIZADA: Tu perfil no tiene acceso a esa aplicación.');
 var url=portalUrl_(app),props=PropertiesService.getScriptProperties();
 if(app==='logistica' || !url || !props.getProperty('PORTAL_SECRETO_'+app.toUpperCase()))throw new Error('APP_SIN_CONEXION: Falta configurar esta aplicación.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var todas=props.getProperties();Object.keys(todas).forEach(function(k){if(k.indexOf(PORTAL_PASE_PREFIJO_)!==0)return;try{if(JSON.parse(todas[k]).vence>Date.now())return;}catch(error){}props.deleteProperty(k);});
 var ticket=portalId_();props.setProperty(PORTAL_PASE_PREFIJO_+portalHash_(ticket),JSON.stringify({app:app,sid:portalHash_(token),vence:Date.now()+90000}));
 return {app:app,url:url+'?rim_ticket='+encodeURIComponent(ticket)};
 }finally{lock.releaseLock();}
}
function portalSesionEnlace_(sid,app){
 if(!/^[A-Za-z0-9_-]{32,128}$/.test(String(sid||'')))throw new Error('SESION_REQUERIDA');
 var raw=PropertiesService.getScriptProperties().getProperty(PORTAL_SESION_PREFIJO_+sid),s=raw && JSON.parse(raw),perfil=s && portalPerfil_(s.email);
 if(!s || !perfil || s.vence<=Date.now() || !isFinite(s.vence) || perfil.apps.indexOf(app)<0)throw new Error('SESION_REQUERIDA');
 return {email:perfil.email,sid:sid,vence:s.vence};
}
function portalResolverEnlace_(peticion){
 var p=peticion||{};portalApp_(p.app);
 if(['canjear','sesion'].indexOf(p.accion)<0 || !Number.isSafeInteger(p.fecha) || Math.abs(Date.now()-p.fecha)>60000 || !/^[a-zA-Z0-9_-]{32,128}$/.test(String(p.nonce||'')) || !/^[a-zA-Z0-9_-]{32,128}$/.test(String(p.valor||'')))throw new Error('ENLACE_INVALIDO');
 var secreto=PropertiesService.getScriptProperties().getProperty('PORTAL_SECRETO_'+p.app.toUpperCase());
 if(!secreto || !portalIgual_(p.firma,portalFirma_(secreto,p.accion,p.app,p.fecha,p.nonce,p.valor)))throw new Error('ENLACE_INVALIDO');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var cache=CacheService.getScriptCache(),repeticion='portal:nonce:'+p.app+':'+p.nonce;
 if(cache.get(repeticion))throw new Error('ENLACE_UTILIZADO');cache.put(repeticion,'1',120);
 if(p.accion==='sesion')return portalSesionEnlace_(p.valor,p.app);
 var props=PropertiesService.getScriptProperties(),clave=PORTAL_PASE_PREFIJO_+portalHash_(p.valor),raw=props.getProperty(clave),ticket=raw && JSON.parse(raw);
 if(!ticket || ticket.vence<=Date.now() || ticket.app!==p.app)throw new Error('PASE_VENCIDO: Abre nuevamente la aplicación desde el Portal.');
 var sesion=portalSesionEnlace_(ticket.sid,p.app);props.deleteProperty(clave);return sesion;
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
