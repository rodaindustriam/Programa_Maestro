// Adaptador Trello del Portal. Credenciales sólo en Propiedades del script.
var PORTAL_TRELLO_TABLEROS_={
 data:{id:'C8ejQU6Q',nombre:'Data, Costo e Inventario',url:'https://trello.com/b/C8ejQU6Q/data-costo-e-inventario',correos:['alzurokelvin17@gmail.com','analistadecostosrodaindustriam@gmail.com']}
};
var PORTAL_TRELLO_OP_='PORTAL_TRELLO_CREACION_V1:';
function portalTrelloAcceso_(clave,token){
 var u=portalUsuario_(token),b=Object.prototype.hasOwnProperty.call(PORTAL_TRELLO_TABLEROS_,clave)?PORTAL_TRELLO_TABLEROS_[clave]:null;
 if(u.apps.indexOf('trello')<0 || !b || !(u.modulos&&u.modulos.trello?u.modulos.trello.tableros.indexOf(clave)>=0:b.correos.indexOf(u.email)>=0))throw new Error('ACCESO_DENEGADO: No tienes acceso a este tablero de Trello.');
 return {usuario:u,tablero:b,clave:clave};
}
function portalTrelloConfigurado_(){
 var p=PropertiesService.getScriptProperties();return !!(p.getProperty('PORTAL_TRELLO_API_KEY')&&p.getProperty('PORTAL_TRELLO_TOKEN'));
}
function portalTrelloAPI_(ruta,metodo,cuerpo,query){
 var p=PropertiesService.getScriptProperties(),key=p.getProperty('PORTAL_TRELLO_API_KEY')||'',token=p.getProperty('PORTAL_TRELLO_TOKEN')||'';
 if(!/^[A-Za-z0-9]{16,128}$/.test(key)||!/^[A-Za-z0-9_-]{16,512}$/.test(token))throw new Error('TRELLO_CONFIG: Configura PORTAL_TRELLO_API_KEY y PORTAL_TRELLO_TOKEN en las propiedades del Portal.');
 if(!/^\/(?:boards\/[A-Za-z0-9]+|cards(?:\/[a-f0-9]{24})?)$/.test(ruta))throw new Error('TRELLO_RUTA: Ruta no permitida.');
 var url='https://api.trello.com/1'+ruta,params=query||{};
 if(Object.keys(params).length)url+='?'+Object.keys(params).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(params[k]);}).join('&');
 var options={method:metodo||'get',headers:{Authorization:'OAuth oauth_consumer_key="'+key+'", oauth_token="'+token+'"'},followRedirects:false,validateHttpsCertificates:true,muteHttpExceptions:true};
 if(cuerpo){options.contentType='application/json';options.payload=JSON.stringify(cuerpo);}
 var res;try{res=UrlFetchApp.fetch(url,options);}catch(e){throw new Error('TRELLO_CONEXION: No se recibió confirmación de Trello. Actualiza el tablero antes de repetir una acción.');}
 var status=res.getResponseCode();
 if(status<200||status>=300){
  var mensajes={401:'La autorización de Trello venció o fue revocada.',403:'La cuenta conectada no tiene permiso para esta acción.',404:'No se encontró el tablero o la tarjeta.',429:'Trello limitó temporalmente las consultas. Espera y actualiza.'};
  var error=new Error('TRELLO_HTTP_'+status+': '+(mensajes[status]||'Trello no pudo confirmar la operación.'));error.httpStatus=status;throw error;
 }
 try{var datos=JSON.parse(res.getContentText());if(!datos||typeof datos!=='object')throw new Error();return datos;}catch(e){throw new Error('TRELLO_RESPUESTA: Trello devolvió una respuesta no válida.');}
}
function portalTrelloId_(id){if(!/^[a-f0-9]{24}$/.test(String(id||'')))throw new Error('TRELLO_ID: Identificador no válido.');return String(id);}
function portalTrelloLeer_(b){
 var r=portalTrelloAPI_('/boards/'+b.id,'get',null,{fields:'id,name,shortLink,url,closed,dateLastActivity',lists:'open',list_fields:'id,name,pos,closed',cards:'visible',card_fields:'id,name,desc,idList,due,dueComplete,labels,idMembers,pos,url,dateLastActivity',members:'all',member_fields:'id,fullName,username'});
 if(r.shortLink!==b.id || !/^[a-f0-9]{24}$/.test(String(r.id)) || r.closed || !Array.isArray(r.lists)||!Array.isArray(r.cards)||!Array.isArray(r.members))throw new Error('TRELLO_TABLERO: La respuesta no corresponde al tablero activo configurado.');
 if(r.cards.length>=1000)throw new Error('TRELLO_LIMITE: El tablero alcanzó el límite de esta vista. Utiliza Trello original para consultar todas las tarjetas.');
 return r;
}
function portalTrelloTarjeta_(c){
 return {id:portalTrelloId_(c.id),nombre:String(c.name||''),descripcion:String(c.desc||''),lista:portalTrelloId_(c.idList),vence:c.due||'',completa:!!c.dueComplete,pos:Number(c.pos)||0,
  url:/^https:\/\/trello\.com\/c\/[A-Za-z0-9]{8}(?:\/[^?#]*)?$/.test(String(c.url||''))?c.url:'',
  etiquetas:(c.labels||[]).map(function(l){return {nombre:String(l.name||''),color:String(l.color||'')};}),miembros:(c.idMembers||[]).map(String)};
}
function obtenerTablerosTrelloPortal(token){
 var u=portalUsuario_(token);if(u.apps.indexOf('trello')<0)throw new Error('ACCESO_DENEGADO: Trello no está habilitado para tu cuenta.');
 return {exito:true,configurado:portalTrelloConfigurado_(),propietario:u.email==='alzurokelvin17@gmail.com',tableros:Object.keys(PORTAL_TRELLO_TABLEROS_).filter(function(k){return u.modulos&&u.modulos.trello?u.modulos.trello.tableros.indexOf(k)>=0:PORTAL_TRELLO_TABLEROS_[k].correos.indexOf(u.email)>=0;}).map(function(k){var b=PORTAL_TRELLO_TABLEROS_[k];return {clave:k,nombre:b.nombre,url:b.url};})};
}
function obtenerTableroTrelloPortal(clave,token){
 var a=portalTrelloAcceso_(clave,token),r=portalTrelloLeer_(a.tablero);
 return {exito:true,clave:clave,nombre:String(r.name),url:a.tablero.url,
  listas:r.lists.map(function(l){return {id:portalTrelloId_(l.id),nombre:String(l.name||''),pos:Number(l.pos)||0};}).sort(function(x,y){return x.pos-y.pos;}),
  tarjetas:r.cards.map(portalTrelloTarjeta_),miembros:r.members.map(function(m){return {id:portalTrelloId_(m.id),nombre:String(m.fullName||m.username||'')};}),
  pendientes:portalTrelloPendientes_(a.usuario.email,clave),actualizado:new Date().toISOString()};
}
function portalTrelloPendientes_(email,clave){
 var props=PropertiesService.getScriptProperties().getProperties(),res=[];
 Object.keys(props).forEach(function(k){if(k.indexOf(PORTAL_TRELLO_OP_)!==0)return;var o=JSON.parse(props[k]);if(o.email===email&&o.tablero===clave&&o.estado==='PENDIENTE')res.push({operacion:k.slice(PORTAL_TRELLO_OP_.length),nombre:o.nombre,fecha:o.fecha});});return res;
}
function portalTrelloReserva_(op,datos,email){
 if(!/^[0-9]{13}_[A-Za-z0-9_-]{32,64}$/.test(String(op||'')))throw new Error('TRELLO_OPERACION: Identificador de envío no válido.');
 var lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
  var p=PropertiesService.getScriptProperties(),k=PORTAL_TRELLO_OP_+op,raw=p.getProperty(k),hash=portalHash_(JSON.stringify(datos));
  if(raw){var anterior=JSON.parse(raw);if(anterior.email!==email||anterior.hash!==hash)throw new Error('TRELLO_OPERACION: El identificador pertenece a otro envío.');if(anterior.estado==='RECHAZADO'){anterior.estado='PENDIENTE';p.setProperty(k,JSON.stringify(anterior));return {nueva:anterior};}return {anterior:anterior};}
  var instante=Number(String(op).split('_')[0]);if(instante>Date.now()+300000 || Date.now()-instante>30*86400000)throw new Error('TRELLO_OPERACION_VENCIDA: El envío guardado es demasiado antiguo. Revisa el tablero antes de crear otra tarjeta.');
  // Reservar antes de POST. Una respuesta perdida nunca autoriza un segundo POST.
  var o={email:email,tablero:datos.tablero,nombre:datos.nombre,contenido:portalHash_(JSON.stringify([datos.nombre,datos.descripcion])),hash:hash,fecha:new Date().toISOString(),estado:'PENDIENTE'};
  var todos=p.getProperties();Object.keys(todos).forEach(function(key){if(key.indexOf(PORTAL_TRELLO_OP_)!==0)return;var v=JSON.parse(todos[key]);if((v.estado==='CONFIRMADO'||v.estado==='RECHAZADO')&&Date.now()-Date.parse(v.fecha)>35*86400000)p.deleteProperty(key);});
  p.setProperty(k,JSON.stringify(o));return {nueva:o};
 }finally{lock.releaseLock();}
}
function portalTrelloConfirmar_(op,card){
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{var p=PropertiesService.getScriptProperties(),k=PORTAL_TRELLO_OP_+op,o=JSON.parse(p.getProperty(k)||'null');if(!o)throw new Error('TRELLO_OPERACION: No se encontró el envío.');o.estado='CONFIRMADO';o.tarjeta=card.id;p.setProperty(k,JSON.stringify(o));}finally{lock.releaseLock();}
}
function crearTarjetaTrelloPortal(datos,token){
 datos=datos||{};var a=portalTrelloAcceso_(datos.tablero,token),nombre=String(datos.nombre||'').trim(),descripcion=String(datos.descripcion||'');
 if(!nombre||nombre.length>200||descripcion.length>4000)throw new Error('TRELLO_CAMPOS: Escribe un título de hasta 200 caracteres y una descripción de hasta 4000.');
 var lista=portalTrelloId_(datos.lista),entrada={tablero:datos.tablero,lista:lista,nombre:nombre,descripcion:descripcion},r=portalTrelloLeer_(a.tablero);
 if(!r.lists.some(function(l){return l.id===lista;}))throw new Error('TRELLO_LISTA: La lista ya no está activa en este tablero.');
 var reserva=portalTrelloReserva_(datos.operacion,entrada,a.usuario.email);
 if(reserva.anterior)return {exito:true,pendiente:reserva.anterior.estado!=='CONFIRMADO',tarjeta:reserva.anterior.tarjeta||'',operacion:datos.operacion};
 try{
  var c=portalTrelloAPI_('/cards','post',{idList:lista,name:nombre,desc:descripcion,pos:'bottom'});
  if(c.idBoard!==r.id||c.idList!==lista)throw new Error('TRELLO_RESPUESTA: Falta verificar la tarjeta creada.');
  portalTrelloId_(c.id);portalTrelloConfirmar_(datos.operacion,c);return {exito:true,pendiente:false,tarjeta:c.id,operacion:datos.operacion};
 }catch(e){
  if([400,401,403,404,422,429].indexOf(e.httpStatus)>=0){
   var lock=LockService.getScriptLock();lock.waitLock(10000);try{var p=PropertiesService.getScriptProperties(),k=PORTAL_TRELLO_OP_+datos.operacion,o=JSON.parse(p.getProperty(k));o.estado='RECHAZADO';p.setProperty(k,JSON.stringify(o));}finally{lock.releaseLock();}throw e;
  }
  // Ante una respuesta ambigua, conservar la reserva: nunca duplicar automáticamente.
  return {exito:true,pendiente:true,operacion:datos.operacion,mensaje:String(e.message||'Falta confirmar la tarjeta.')};
 }
}
function confirmarCreacionTrelloPortal(clave,operacion,tarjeta,token){
 var a=portalTrelloAcceso_(clave,token);if(!/^[A-Za-z0-9_-]{32,100}$/.test(String(operacion||'')))throw new Error('TRELLO_OPERACION: Envío inválido.');
 var raw=PropertiesService.getScriptProperties().getProperty(PORTAL_TRELLO_OP_+operacion),o=raw&&JSON.parse(raw);
 if(!o||o.email!==a.usuario.email||o.tablero!==clave)throw new Error('ACCESO_DENEGADO: Envío de otra cuenta o tablero.');
 var b=portalTrelloLeer_(a.tablero),c=portalTrelloAPI_('/cards/'+portalTrelloId_(tarjeta),'get',null,{fields:'id,name,desc,idBoard'});
 if(c.idBoard!==b.id||portalHash_(JSON.stringify([String(c.name),String(c.desc||'')]))!==o.contenido)throw new Error('TRELLO_TARJETA: La tarjeta elegida no coincide con el envío.');
 portalTrelloConfirmar_(operacion,c);return {exito:true};
}
function moverTarjetaTrelloPortal(datos,token){
 datos=datos||{};var a=portalTrelloAcceso_(datos.tablero,token),b=portalTrelloLeer_(a.tablero),id=portalTrelloId_(datos.tarjeta),lista=portalTrelloId_(datos.lista),origen=portalTrelloId_(datos.origen);
 if(!b.lists.some(function(l){return l.id===lista;}))throw new Error('TRELLO_LISTA: La lista no pertenece a este tablero activo.');
 var c=portalTrelloAPI_('/cards/'+id,'get',null,{fields:'id,idBoard,idList'});
 if(c.idBoard!==b.id)throw new Error('ACCESO_DENEGADO: La tarjeta pertenece a otro tablero.');
 if(c.idList===lista)return {exito:true};
 if(c.idList!==origen)throw new Error('TRELLO_CONFLICTO: Otra persona movió la tarjeta. Actualiza el tablero.');
 try{var r=portalTrelloAPI_('/cards/'+id,'put',{idList:lista,pos:'bottom'});if(r.id!==id||r.idBoard!==b.id||r.idList!==lista)throw new Error();return {exito:true};}
 catch(e){var actual;try{actual=portalTrelloAPI_('/cards/'+id,'get',null,{fields:'id,idBoard,idList'});}catch(ignorado){}
  if(actual&&actual.idBoard===b.id&&actual.idList===lista)return {exito:true};
  throw new Error('TRELLO_PENDIENTE: No se pudo confirmar el movimiento. Actualiza antes de volver a mover la tarjeta.');}
}
function diagnosticarConexionTrelloPortal(){
 portalPropietario_();var b=portalTrelloLeer_(PORTAL_TRELLO_TABLEROS_.data),r={exito:true,nombre:b.name,listas:b.lists.length,tarjetas:b.cards.length};console.log(JSON.stringify(r));return r;
}
