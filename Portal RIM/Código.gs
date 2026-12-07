// Portal RIM: entrada central y aplicaciones nativas autorizadas por perfil.
function doGet(e){
 if(e && e.parameter && e.parameter.state)return portalCallbackOAuth_(e);
 var html=HtmlService.createHtmlOutputFromFile('Portal').getContent(),trello='';
 try{trello=HtmlService.createHtmlOutputFromFile('Trello').getContent();}catch(e){}
 try{trello+=HtmlService.createHtmlOutputFromFile('Configuracion').getContent();}catch(e){}
 try{trello+=HtmlService.createHtmlOutputFromFile('MapaLogisticaVista').getContent();}catch(e){}
 try{trello+=HtmlService.createHtmlOutputFromFile('Logistica').getContent();}catch(e){}
 return HtmlService.createHtmlOutput(html.replace('</body>',function(){return trello+'</body>';})).setTitle('Portal RIM · Rodaindustria Maracay').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function portalPropietario_(){
 var activo=String(Session.getActiveUser().getEmail()||'').toLowerCase(),efectivo=String(Session.getEffectiveUser().getEmail()||'').toLowerCase();
 if(activo!=='alzurokelvin17@gmail.com' || activo!==efectivo)throw new Error('ACCESO_DENEGADO: Ejecuta esta configuración con la cuenta propietaria.');
 return activo;
}
function portalApp_(id){
 var apps={configuracion:{nombre:'Configuraciones',icono:'settings',color:'rim-logistics',descripcion:'Usuarios, permisos y funcionamiento'},trello:{nombre:'Trello',icono:'trello',color:'rim-sales',descripcion:'Tablero de Data, Costo e Inventario'},ventas:{nombre:'Maestro de Ventas',icono:'bag-dollar',color:'rim-sales',descripcion:'Catálogo, cotizaciones y pedidos'},compras:{nombre:'Maestro de Compras',icono:'package-search',color:'rim-buy',descripcion:'Proveedores y reabastecimiento'},pam:{nombre:'Proceso PAM',icono:'workflow',color:'rim-pam',descripcion:'D.R.D., Procura y Data'},logistica:{nombre:'Logística e Inventario',icono:'warehouse',color:'rim-logistics',descripcion:'Tránsito nacional e internacional, proveedores y cuentas'}};
 if(!Object.prototype.hasOwnProperty.call(apps,id))throw new Error('APP_NO_AUTORIZADA: Aplicación desconocida.');
 return apps[id];
}
function portalUrl_(id){
 portalApp_(id);var config=typeof portalParametros_==='function'?portalParametros_():{},url=(config.conexiones&&config.conexiones[id])||PropertiesService.getScriptProperties().getProperty('PORTAL_URL_'+id.toUpperCase())||'';
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url))return '';
 return url;
}
function portalPAMPausado_(){return PropertiesService.getScriptProperties().getProperty('PORTAL_PAM_PAUSADO')==='SI';}
function pausarPAMTemporalmente(){portalPropietario_();PropertiesService.getScriptProperties().setProperty('PORTAL_PAM_PAUSADO','SI');return {exito:true,pam:'PAUSADO',inicio:'DIRECTO',mensaje:'Recarga el Portal: acceso directo a las demás apps. No se cambiaron datos, permisos ni conexiones.'};}
function reactivarPAM(){portalPropietario_();PropertiesService.getScriptProperties().deleteProperty('PORTAL_PAM_PAUSADO');return {exito:true,pam:'ACTIVO',mensaje:'Recarga el Portal para volver a incluir PAM. La cuota de Google debe estar disponible.'};}
function obtenerPortal(token){
 var u=portalUsuario_(token),pausado=portalPAMPausado_();
 return {usuario:u,parametros:typeof portalParametros_==='function'?portalParametros_():{},apps:u.apps.map(function(id){var a=portalApp_(id);if(id==='pam'&&pausado)return {id:id,nombre:a.nombre,icono:a.icono,color:a.color,descripcion:'Suspendido temporalmente mientras se recupera la conexión de Google',disponible:false,precarga:false,estado:'Pausado temporalmente'};if(id==='logistica'){var disponible=typeof obtenerLogisticaPortal==='function';return {id:id,nombre:a.nombre,icono:a.icono,color:a.color,descripcion:a.descripcion,disponible:disponible,nativa:true,precarga:false,estado:disponible?'Disponible':'Actualizar Logística'};}if(id==='configuracion')return {id:id,nombre:a.nombre,icono:a.icono,color:a.color,descripcion:a.descripcion,disponible:true,nativa:true,precarga:false,estado:'Administración'};if(id==='trello'){var servicio=typeof PORTAL_TRELLO_TABLEROS_!=='undefined'&&typeof portalTrelloConfigurado_==='function';return {id:id,nombre:a.nombre,icono:a.icono,color:a.color,descripcion:a.descripcion,disponible:servicio,nativa:true,precarga:false,url:servicio?PORTAL_TRELLO_TABLEROS_.data.url:'',estado:!servicio?'Actualizar conexión':portalTrelloConfigurado_()?'Disponible':'Conectar Trello'};}return {id:id,nombre:a.nombre,icono:a.icono,color:a.color,descripcion:a.descripcion,precarga:!pausado,disponible:id!=='logistica' && !!portalUrl_(id),estado:id==='logistica'?'En preparación':portalUrl_(id)?'Disponible':'Pendiente de conexión'};})};
}
function restaurarSesionPortal(token){
 if(token){var u=portalUsuario_(token),p=typeof portalParametros_==='function'?portalParametros_():null;if(p&&p.recordarSesion&&u.vence<Date.now()+p.sesionDias*43200000){portalGuardarSesion_(token,{email:u.email,nombre:u.nombre,vence:Date.now()+p.sesionDias*86400000});u=portalUsuario_(token);}return {token:token,usuario:u};}
 // Comodidad del propietario: solamente si Google confirma la identidad nativa.
 try{var email=portalPropietario_(),perfil=portalPerfil_(email),nuevo=portalId_();
 portalGuardarSesion_(nuevo,{email:email,nombre:perfil.nombre,vence:Date.now()+(typeof portalParametros_==='function'?portalParametros_().sesionDias:PORTAL_SESION_DIAS_)*86400000});return {token:nuevo,usuario:portalUsuario_(nuevo)};
 }catch(error){return {requiere_login:true};}
}
function prepararPortalRIM(){
 portalPropietario_();var props=PropertiesService.getScriptProperties();
 var urls={ventas:'https://script.google.com/macros/s/AKfycbwUhJDTsCzoSSD9Zxt2dotiMHs1wCCYzEgGvXWMXkAPPa4GL4IRPaZzfSGRR8yV1m_vvg/exec',compras:'https://script.google.com/macros/s/AKfycbwO0xnFpb8GlZppgp__hPm3kRr285RD-b4BnmGFsffwezLqGpcIkJPUdUhD6gUoKDVSfQ/exec',pam:'https://script.google.com/macros/s/AKfycbyJS_DXlVUXR9Lp2FzSVP-TNMd3VdHdlOx7bVQlAMfyMip_omR8uOJZx2HTxy-bOMZ5mQ/exec'};
 Object.keys(urls).forEach(function(app){var clave='PORTAL_URL_'+app.toUpperCase();if(!props.getProperty(clave))props.setProperty(clave,urls[app]);});
 ['ventas','compras','pam'].forEach(function(app){var clave='PORTAL_SECRETO_'+app.toUpperCase();if(!props.getProperty(clave))props.setProperty(clave,portalId_());});
 console.log('Secretos de conexión creados en Propiedades del script. Copia cada uno únicamente al módulo correspondiente. No se muestran en el registro.');
 return {exito:true};
}
