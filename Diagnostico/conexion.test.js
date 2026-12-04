const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const codigo=fs.readFileSync(path.join(__dirname,'DiagnosticoPortal.gs'),'utf8');
function probar(http,body,firma='SESION_REQUERIDA',correo='alzurokelvin17@gmail.com'){
 const llamadas=[],logs=[],ctx=vm.createContext({console:{log:s=>logs.push(s)},Session:{getActiveUser:()=>({getEmail:()=>correo}),getEffectiveUser:()=>({getEmail:()=>correo})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='RIM_PORTAL_URL'?'https://script.google.com/macros/s/DEPLOY_TEST/exec':null})},UrlFetchApp:{fetch:(url,opts)=>{llamadas.push(opts);return {getResponseCode:()=>http,getContentText:()=>body};}},RIM_PORTAL_APP_:'compras',rimPortalPeticion_:(accion,valor)=>{assert.equal(accion,'sesion');assert.equal(valor,'0'.repeat(64));throw Error(firma);}});
 vm.runInContext(codigo,ctx);return {ejecutar:()=>ctx.diagnosticarConexionPortalRIM(),llamadas,logs};
}
let p=probar(403,'<html>Acceso restringido</html>');assert.match(p.ejecutar().conexion,/ACCESO_GOOGLE_BLOQUEADO/);
p=probar(200,'<html>Google login</html>');assert.match(p.ejecutar().conexion,/RESPUESTA_NO_JSON/);
p=probar(200,JSON.stringify({exito:false,error:'ENLACE_INVALIDO'}));let r=p.ejecutar();assert.equal(r.conexion,'ENDPOINT_ACCESIBLE_Y_PROTEGIDO');assert.match(r.firma,/^FIRMA_VALIDADA/);assert.equal(p.llamadas[0].payload,'{}');assert(!p.logs.join('').includes('DEPLOY_TEST'));assert(!p.logs.join('').includes('@'));
p=probar(200,JSON.stringify({exito:false,error:'ENLACE_INVALIDO'}),'PORTAL_ENLACE');assert.match(p.ejecutar().firma,/^FIRMA_NO_VALIDADA/);
p=probar(429,'');assert.equal(p.ejecutar().conexion,'LIMITE_TEMPORAL_GOOGLE');p=probar(200,'{}','SESION_REQUERIDA','ajeno@example.invalid');assert.throws(p.ejecutar,/ACCESO_DENEGADO/);assert.equal(p.llamadas.length,0);
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../Portal RIM/appsscript.json'),'utf8'));assert.equal(manifest.webapp.executeAs,'USER_DEPLOYING');assert.equal(manifest.webapp.access,'ANYONE_ANONYMOUS');
console.log('Conexión: acceso HTTP/HTML, rechazo sin firma, diagnóstico firmado, permisos del propietario y manifiesto entre servidores: OK.');

const vmError=vm.createContext({});vm.runInContext(codigo,vmError);
let fallo=vmError.diagnosticoPortalErrorGoogle_(Error('Service invoked too many times for one day: urlfetch.'));assert.equal(fallo.codigo,'CUOTA_GOOGLE');assert.match(fallo.detalle_google,/one day: urlfetch/);
fallo=vmError.diagnosticoPortalErrorGoogle_(Error('Timeout https://script.google.com/macros/s/ID_PRIVADO/exec correo@example.com token_'+'a'.repeat(64)));assert.equal(fallo.codigo,'TIEMPO_AGOTADO');assert(!fallo.detalle_google.includes('ID_PRIVADO'));assert(!fallo.detalle_google.includes('@'));assert(!fallo.detalle_google.includes('a'.repeat(64)));
assert.equal(vmError.diagnosticoPortalErrorGoogle_(Error('Script invoked too many times in a short time')).codigo,'LIMITE_FRECUENCIA');assert.equal(vmError.diagnosticoPortalErrorGoogle_(Error('There are too many scripts running simultaneously')).codigo,'CONCURRENCIA_GOOGLE');
console.log('Causa original de Google conservada con ocultación de URLs, correos e identificadores: OK.');
