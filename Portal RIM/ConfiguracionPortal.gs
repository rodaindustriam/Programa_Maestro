// Configuración central. Los perfiles se verifican en el servidor en cada petición.
var PORTAL_USUARIO_PREFIJO_='PORTAL_USUARIO_V2:';
var PORTAL_PARAMETROS_='PORTAL_PARAMETROS_V2';
var PORTAL_ROLES_MODULO_={ventas:['vendedor','supervisora','propietario'],compras:['procura','lprocura','administradora','desarrollador'],pam:['ventas','supervision','procura','data','administrador'],logistica:['consulta','operador','administrador']};
function portalParametros_(){
 var d={revision:0,sesionDias:30,recordarSesion:true,cacheHabilitado:true,cacheMaxHoras:24,refrescoSegundos:30,inventarioSegundos:300,versionCache:1};
 var raw=PropertiesService.getScriptProperties().getProperty(PORTAL_PARAMETROS_);if(raw)Object.assign(d,JSON.parse(raw));return d;
}
function portalUsuarioSemilla_(email){
 if(!Object.prototype.hasOwnProperty.call(PORTAL_PERFILES_,email))return null;
 var b=PORTAL_PERFILES_[email],m={},owner=email==='alzurokelvin17@gmail.com',sup=/Supervisión|Dirección/.test(b.rol),embudos={'komo.rodaindustria01@gmail.com':'12050623','komo.rodaindustria03@gmail.com':'12050627','komo.rodaindustria05@gmail.com':'12197512','komo.rodaindustria06@gmail.com':'11748535','komo.rodaindustria04@gmail.com':''};
 (b.apps||[]).forEach(function(a){
  if(a==='ventas')m.ventas={rol:owner?'propietario':sup?'supervisora':'vendedor'};
  if(a==='compras')m.compras={rol:owner?'desarrollador':email==='rodaindustriamaracay.compras03@gmail.com'?'administradora':email==='logisticadeprocurarodaindustri@gmail.com'?'lprocura':'procura'};
  if(a==='pam')m.pam={rol:owner||email==='rodaindustriamaracay.compras03@gmail.com'?'administrador':email==='analistadecostosrodaindustriam@gmail.com'?'data':sup?'supervision':embudos.hasOwnProperty(email)?'ventas':'procura',embudo_id:embudos[email]||''};
  if(a==='trello')m.trello={tableros:['data']};if(a==='logistica')m.logistica={rol:owner?'administrador':'consulta',finanzas:owner,costos:owner};
 });
 return {email:email,nombre:b.nombre,cargo:b.rol,activo:true,administrar:owner,revision:0,versionSesion:0,modulos:m};
}
function portalRegistroUsuario_(email){
 email=String(email||'').trim().toLowerCase();var raw=PropertiesService.getScriptProperties().getProperty(PORTAL_USUARIO_PREFIJO_+email);return raw?JSON.parse(raw):portalUsuarioSemilla_(email);
}
function portalDirectorio_(){
 var correos=Object.keys(PORTAL_PERFILES_),props=PropertiesService.getScriptProperties().getProperties();
 Object.keys(props).forEach(function(k){if(k.indexOf(PORTAL_USUARIO_PREFIJO_)===0&&correos.indexOf(k.slice(PORTAL_USUARIO_PREFIJO_.length))<0)correos.push(k.slice(PORTAL_USUARIO_PREFIJO_.length));});
 return correos.map(portalRegistroUsuario_).filter(Boolean).sort(function(a,b){return a.nombre.localeCompare(b.nombre);});
}
function portalPerfilCentral_(email){
 var r=portalRegistroUsuario_(email);if(!r||!r.activo)return null;
 var apps=['ventas','compras','pam','logistica','trello'].filter(function(a){return Object.prototype.hasOwnProperty.call(r.modulos,a);});if(r.administrar)apps.push('configuracion');
 return {email:r.email,nombre:r.nombre,rol:r.cargo,apps:apps,administrar:r.administrar,modulos:r.modulos,revision:r.revision,versionSesion:r.versionSesion||0};
}
function portalNombreModulo_(perfil,app){
 var nombre=perfil.nombre;
 if(app==='ventas'&&perfil.email==='alzurokelvin17@gmail.com'&&nombre==='Kelvin')nombre='Kelvin (Propietario / Desarrollador)';
 if(app==='ventas'&&perfil.email==='rodaindustriamaracay.ventas01@gmail.com'&&nombre==='Melisa')nombre='Melisa (Supervisora)';
 if(app==='ventas'&&perfil.email==='dianaherrera0206@gmail.com'&&nombre==='Diana')nombre='Diana (Directivo)';return nombre;
}
function portalPerfilModulo_(perfil,app,parametros){
 var g=perfil.modulos&&perfil.modulos[app];if(!g)return null;
 return {email:perfil.email,nombre:portalNombreModulo_(perfil,app),rol:g.rol,embudo_id:g.embudo_id||'',alcance:portalHash_(JSON.stringify([perfil.email,perfil.revision,app,g,(parametros||portalParametros_()).versionCache]))};
}
function portalExigirAdministrador_(token){var u=portalUsuario_(token);if(!u.administrar)throw new Error('ACCESO_DENEGADO: Sólo Administración puede modificar la configuración.');return u;}
function portalAuditar_(actor,accion,objetivo){
 try{var p=PropertiesService.getScriptProperties(),k='PORTAL_AUDITORIA_V2',r=JSON.parse(p.getProperty(k)||'[]');r.unshift({fecha:new Date().toISOString(),actor:actor,accion:accion,objetivo:objetivo});r=r.slice(0,30);var serializar=function(){return JSON.stringify(r).replace(/[^\x00-\x7f]/g,function(c){return '\\u'+('0000'+c.charCodeAt(0).toString(16)).slice(-4);});};while(serializar().length>7000)r.pop();p.setProperty(k,serializar());return true;}catch(e){return false;}
}
function obtenerConfiguracionesPortal(token){
 var u=portalExigirAdministrador_(token),p=PropertiesService.getScriptProperties();return {exito:true,usuario:u.email,usuarios:portalDirectorio_(),parametros:portalParametros_(),roles:PORTAL_ROLES_MODULO_,auditoria:JSON.parse(p.getProperty('PORTAL_AUDITORIA_V2')||'[]'),conexiones:['ventas','compras','pam'].map(function(a){return {app:a,url:portalUrl_(a),controlCentral:p.getProperty('PORTAL_MODULO_CONTROL_V2:'+a)==='2'};})};
}
function guardarUsuarioPortal(datos,token){
 var actor=portalExigirAdministrador_(token);datos=datos||{};var email=String(datos.email||'').trim().toLowerCase(),nombre=String(datos.nombre||'').trim(),cargo=String(datos.cargo||'').trim(),modulos={};
 if(!/^[^\s@]{1,100}@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)||email.length>200||!nombre||nombre.length>100||cargo.length>80)throw new Error('CONFIG_CAMPOS: Revisa el correo, nombre y cargo.');
 Object.keys(datos.modulos||{}).forEach(function(a){
  var g=datos.modulos[a];if(Object.prototype.hasOwnProperty.call(PORTAL_ROLES_MODULO_,a)){if(!g||PORTAL_ROLES_MODULO_[a].indexOf(g.rol)<0)throw new Error('CONFIG_PERMISOS: Rol no válido para '+a);modulos[a]={rol:g.rol};if(a==='logistica'){modulos[a].finanzas=g.finanzas===true;modulos[a].costos=g.costos===true;}if(a==='pam'){var id=String(g.embudo_id||'');if(id&&!/^[1-9][0-9]{0,19}$/.test(id))throw new Error('CONFIG_EMBUDO: Identificador de embudo no válido.');modulos[a].embudo_id=id;if(g.rol==='ventas'&&!id&&email!=='komo.rodaindustria04@gmail.com')throw new Error('CONFIG_EMBUDO: Asigna el embudo de Kommo para Ventas en PAM.');}}
  else if(a==='trello'){if(!g||!Array.isArray(g.tableros)||g.tableros.some(function(k){return k!=='data';})||!g.tableros.length)throw new Error('CONFIG_TRELLO: Selecciona el tablero autorizado.');modulos.trello={tableros:['data']};}
  else throw new Error('CONFIG_PERMISOS: Aplicación desconocida.');
 });
 if(typeof datos.activo!=='boolean'||typeof datos.administrar!=='boolean')throw new Error('CONFIG_CAMPOS: Confirma el estado y permiso administrativo.');
 var activo=datos.activo===true,administrar=datos.administrar===true;
 if(email==='alzurokelvin17@gmail.com'&&(!activo||!administrar))throw new Error('CONFIG_PROPIETARIO: La cuenta propietaria debe conservar su acceso administrativo.');
 if(email===actor.email&&(!activo||!administrar))throw new Error('CONFIG_PROPIO_ACCESO: No puedes desactivar tu propio acceso administrativo.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
  portalExigirAdministrador_(token);var previo=portalRegistroUsuario_(email);['ventas','compras','pam'].forEach(function(app){if((modulos[app]||(previo&&previo.modulos[app]))&&PropertiesService.getScriptProperties().getProperty('PORTAL_MODULO_CONTROL_V2:'+app)!=='2')throw new Error('CONFIG_ACTUALIZAR: Publica los archivos actualizados de '+app+' y ábrelo desde el Portal antes de administrar sus usuarios.');});if((previo?previo.revision:0)!==Number(datos.revision||0))throw new Error('CONFIG_CONFLICTO: Otra persona actualizó este usuario. Recarga la configuración.');
  var nuevo={email:email,nombre:nombre,cargo:cargo||'Usuario',activo:activo,administrar:administrar,modulos:modulos,revision:(previo?previo.revision:0)+1,versionSesion:(previo?previo.versionSesion||0:0)+1};
  PropertiesService.getScriptProperties().setProperty(PORTAL_USUARIO_PREFIJO_+email,JSON.stringify(nuevo));var auditado=portalAuditar_(actor.email,'Usuario actualizado',email);return {exito:true,propia:email===actor.email,advertencia:auditado?'':'El usuario se guardó; no se pudo registrar la actividad.'};
 }finally{lock.releaseLock();}
}
function guardarParametrosPortal(datos,token){
 var actor=portalExigirAdministrador_(token);datos=datos||{};
 [['sesionDias',1,30],['cacheMaxHoras',1,72],['refrescoSegundos',10,300],['inventarioSegundos',60,1800]].forEach(function(c){if(!Number.isInteger(datos[c[0]])||datos[c[0]]<c[1]||datos[c[0]]>c[2])throw new Error('CONFIG_PARAMETROS: Valor fuera de rango: '+c[0]);});
 var urls=datos.conexiones||[];urls.forEach(function(c){if(['ventas','compras','pam'].indexOf(c.app)<0||!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(c.url))throw new Error('CONFIG_URL: Usa la URL /exec de la aplicación correspondiente.');});
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{portalExigirAdministrador_(token);var actual=portalParametros_();if(actual.revision!==datos.revision)throw new Error('CONFIG_CONFLICTO: Recarga los parámetros antes de guardar.');
  var nuevo={revision:actual.revision+1,sesionDias:datos.sesionDias,cacheMaxHoras:datos.cacheMaxHoras,refrescoSegundos:datos.refrescoSegundos,inventarioSegundos:datos.inventarioSegundos,recordarSesion:datos.recordarSesion===true,cacheHabilitado:datos.cacheHabilitado===true,versionCache:actual.versionCache};
  if(nuevo.cacheHabilitado!==actual.cacheHabilitado||nuevo.cacheMaxHoras!==actual.cacheMaxHoras)nuevo.versionCache++;
  var props=PropertiesService.getScriptProperties();if(urls.some(function(c){return c.url!==portalUrl_(c.app);}))nuevo.versionCache++;nuevo.conexiones=Object.assign({},actual.conexiones||{});urls.forEach(function(c){nuevo.conexiones[c.app]=c.url;});props.setProperty(PORTAL_PARAMETROS_,JSON.stringify(nuevo));var auditado=portalAuditar_(actor.email,'Parámetros actualizados','Portal RIM');return {exito:true,advertencia:auditado?'':'Los parámetros se guardaron; no se pudo registrar la actividad.'};
 }finally{lock.releaseLock();}
}
function revocarSesionesUsuarioPortal(email,revision,token){
 var actor=portalExigirAdministrador_(token);email=String(email||'').toLowerCase();if(email===actor.email)throw new Error('CONFIG_PROPIO_ACCESO: Usa Cerrar sesión para tu cuenta actual.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{portalExigirAdministrador_(token);var r=portalRegistroUsuario_(email);if(!r||r.revision!==revision)throw new Error('CONFIG_CONFLICTO: Recarga este usuario.');r.versionSesion=(r.versionSesion||0)+1;r.revision++;PropertiesService.getScriptProperties().setProperty(PORTAL_USUARIO_PREFIJO_+email,JSON.stringify(r));var auditado=portalAuditar_(actor.email,'Sesiones revocadas',email);return {exito:true,advertencia:auditado?'':'Las sesiones se revocaron; no se pudo registrar la actividad.'};}finally{lock.releaseLock();}
}
function renovarCachePortal(token){
 var actor=portalExigirAdministrador_(token),lock=LockService.getScriptLock();lock.waitLock(10000);try{portalExigirAdministrador_(token);var p=portalParametros_();p.revision++;p.versionCache++;PropertiesService.getScriptProperties().setProperty(PORTAL_PARAMETROS_,JSON.stringify(p));var auditado=portalAuditar_(actor.email,'Copias de datos invalidadas','Todos los módulos');return {exito:true,advertencia:auditado?'':'Las copias se invalidaron; no se pudo registrar la actividad.'};}finally{lock.releaseLock();}
}
