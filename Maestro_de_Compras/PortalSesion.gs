// SOLO ESTE MÓDULO. Configurar RIM_PORTAL_URL y RIM_PORTAL_SECRETO en sus propiedades.
var RIM_PORTAL_APP_='compras';
function rimPortalPeticion_(accion,valor){
 var props=PropertiesService.getScriptProperties(),url=props.getProperty('RIM_PORTAL_URL')||'',secreto=props.getProperty('RIM_PORTAL_SECRETO')||'';
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[^/?#]+\/exec$/.test(url) || !/^[A-Za-z0-9_-]{64,128}$/.test(secreto))throw new Error('PORTAL_CONFIG: Falta configurar la conexión de este módulo al Portal RIM.');
 var fecha=Date.now(),nonce=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,''),p={accion:accion,app:RIM_PORTAL_APP_,fecha:fecha,nonce:nonce,valor:String(valor||'')};
 p.firma=Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(JSON.stringify(['RIM_PORTAL_V1',accion,p.app,String(fecha),nonce,p.valor]),secreto)).replace(/=+$/,'');
 var res;
 // ContentService redirige a googleusercontent para entregar el JSON.
 // La URL de entrada está restringida a una implementación HTTPS de Apps Script.
 try{res=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload:JSON.stringify(p),followRedirects:true,validateHttpsCertificates:true,muteHttpExceptions:true});}
 catch(error){throw new Error('PORTAL_NO_DISPONIBLE: No se pudo verificar la sesión central. Reintenta sin cerrar la sesión.');}
 if(res.getResponseCode()!==200)throw new Error('PORTAL_NO_DISPONIBLE: El Portal no respondió correctamente.');
 var data;try{data=JSON.parse(res.getContentText());}catch(error){throw new Error('PORTAL_NO_DISPONIBLE: Revisa la URL /exec y el acceso del despliegue del Portal.');}
 if(!data.exito){if(/^SESION_REQUERIDA/.test(String(data.error)))throw new Error('SESION_REQUERIDA: La sesión central venció o fue cerrada. Regresa al Portal RIM.');throw new Error('PORTAL_ENLACE: No se pudo validar el pase. Revisa la configuración y vuelve a abrir la aplicación desde el Portal.');}
 var s=data.sesion;
 if(!s || !/^[A-Za-z0-9_-]{32,128}$/.test(String(s.sid)) || !s.email || !Number.isFinite(s.vence) || s.vence<=Date.now())throw new Error('SESION_REQUERIDA: Sesión central no válida.');
 return s;
}
function rimPortalValidarSesion_(usuario){
 var s=rimPortalPeticion_('sesion',usuario.portal_sid);
 if(s.email!==usuario.email || s.vence<usuario.vence)throw new Error('SESION_REQUERIDA: La sesión central cambió. Abre de nuevo la aplicación desde el Portal.');
 return s;
}
function rimPortalRender_(archivo,e){
 try{
 var ticket=String(e.parameter.rim_ticket||'');if(!/^[A-Za-z0-9_-]{64,128}$/.test(ticket))throw new Error('PASE_INVALIDO');
 var central=rimPortalPeticion_('canjear',ticket),perfil=rimPortalPerfilCentral_(central)||comprasPerfil_(central.email);
 if(!perfil)throw new Error('PERFIL_NO_AUTORIZADO');
 var token=comprasId_();
 comprasGuardarSesion_(token,{email:perfil.email,nombre:perfil.nombre,rol:perfil.rol,vence:central.vence,portal_sid:central.sid,portal_carga:central.carga_id||'',portal_perfil:!!central.perfil});
 var bootstrap=JSON.stringify({token:token,app:RIM_PORTAL_APP_,email:perfil.email,integrado:central.integrado===true,cache:central.perfil?{alcance:central.perfil.alcance,habilitado:!!(central.preferencias&&central.preferencias.cacheHabilitado),maxHoras:central.preferencias&&central.preferencias.cacheMaxHoras||24}:null,preferencias:central.preferencias||null}).replace(/</g,'\u003c');
 var html=HtmlService.createTemplateFromFile(archivo).evaluate().getContent();
 var inicio='<meta name="referrer" content="no-referrer"><script>window.RIM_PORTAL_BOOTSTRAP='+bootstrap+';<'+ '/script><style>[onclick="cerrarSesion()"],#pam-salir{display:none!important}</style>';
 var integrado=HtmlService.createHtmlOutputFromFile('PortalIntegrado').getContent();
 try{integrado+=HtmlService.createHtmlOutputFromFile('PortalCache').getContent();}catch(ignorado){}
 html=html.replace(/<head(?:\s[^>]*)?>/i,function(m){return m+inicio+integrado;});
 return HtmlService.createHtmlOutput(html).setTitle('RIM · '+RIM_PORTAL_APP_).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL).addMetaTag('viewport','width=device-width,initial-scale=1');
 }catch(error){
 return HtmlService.createHtmlOutput('<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Arial;padding:32px;color:#27323c"><h2>No se pudo abrir la aplicación</h2><p>Vuelve al Portal RIM y pulsa Reabrir. Si el problema continúa, revisa las propiedades de conexión y la versión publicada del módulo.</p></body></html>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
 }
}

// La confirmación procede de las respuestas reales de datos del módulo.
function registrarCargaPortal(estado,token){
 comprasUsuario_(token);
 if(estado!=='LISTO' && estado!=='ERROR')throw new Error('CARGA_INVALIDA');
 var raw=PropertiesService.getScriptProperties().getProperty(COMPRAS_SESION_PREFIJO_+comprasHash_(token)),u=raw && JSON.parse(raw);
 if(!u || !u.portal_carga)throw new Error('CARGA_INVALIDA');
 var central=typeof RIM_CENTRAL_PERFILES_VERSION_!=='undefined'&&RIM_CENTRAL_PERFILES_VERSION_===2&&u.portal_perfil;
 rimPortalPeticion_(estado==='LISTO'?(central?'carga_lista_v2':'carga_lista'):'carga_error',u.portal_carga);
 return {exito:true};
}

function rimPortalPerfilCentral_(s){
 var p=s&&s.perfil;if(!p)return null;
 if(p.email!==s.email || ["procura", "lprocura", "administradora", "desarrollador"].indexOf(p.rol)<0 || !p.alcance)throw new Error('SESION_REQUERIDA: Permisos centrales no válidos. Reabre el módulo.');
 return {email:s.email,nombre:p.nombre,rol:p.rol,etiqueta:{administradora:'Administradora',desarrollador:'Desarrollador',procura:'Procura',lprocura:'LProcura'}[p.rol],puedeEditarProveedores:['administradora','desarrollador'].indexOf(p.rol)>=0,esPropietario:p.rol==='desarrollador',alcance:p.alcance};
}

function rimPortalEntrada_(){
 var url=PropertiesService.getScriptProperties().getProperty('RIM_PORTAL_URL')||'';
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url))return null;
 return HtmlService.createHtmlOutput('<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:15px Arial;background:#f2f5f9;color:#304b60;padding:40px"><h2>Portal RIM</h2><p>Utiliza el acceso central para conservar tu sesión y tus permisos.</p><a target="_top" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#256f9f;color:white;text-decoration:none" href="'+url+'">Ir al Portal RIM</a></body></html>').addMetaTag('viewport','width=device-width,initial-scale=1');
}
