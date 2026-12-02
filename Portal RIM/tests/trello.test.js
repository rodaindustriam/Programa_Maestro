const {hub,session}=require('./sso.test.js'),assert=require('node:assert/strict');
const t=hub.ctx,owner=session('alzurokelvin17@gmail.com'),paul=session('analistadecostosrodaindustriam@gmail.com'),sales=session('komo.rodaindustria05@gmail.com');
const clean=x=>JSON.parse(JSON.stringify(x)),bid='a'.repeat(24),l1='b'.repeat(24),l2='c'.repeat(24),cid='d'.repeat(24),other='e'.repeat(24);
const board={id:bid,shortLink:'C8ejQU6Q',name:'Data, Costo e Inventario',closed:false,lists:[{id:l1,name:'Pendiente',pos:1},{id:l2,name:'En curso',pos:2}],cards:[{id:cid,name:'Revisar costo SKF',desc:'Validar precio',idList:l1,idBoard:bid,labels:[],idMembers:[],pos:1,url:'https://trello.com/c/12345678/revisar'}],members:[]};
let calls=[],lostCreate=false,lostMove=false,invalid=false,code=200,postStatus=200,postCount=0;
hub.props.set('PORTAL_TRELLO_API_KEY','k'.repeat(32));hub.props.set('PORTAL_TRELLO_TOKEN','t'.repeat(64));
t.UrlFetchApp={fetch(url,opts){
 calls.push({url,opts});assert(url.startsWith('https://api.trello.com/1/'));assert(!url.includes('kkkk'));assert(!url.includes('tttt'));assert.equal(opts.followRedirects,false);assert.match(opts.headers.Authorization,/^OAuth oauth_consumer_key=/);
 if(opts.method==='post'&&postStatus!==200)return {getResponseCode:()=>postStatus,getContentText:()=> 'Permission denied'};
 if(code!==200)return {getResponseCode:()=>code,getContentText:()=> 'PRIVATE ERROR WITH CREDENTIALS'};
 let result;const route=new URL(url).pathname;
 if(route==='/1/boards/C8ejQU6Q')result=board;
 else if(route==='/1/cards'&&opts.method==='post'){
  postCount++;const body=JSON.parse(opts.payload),newCard={id:postCount.toString(16).padStart(24,'0'),idBoard:bid,idList:body.idList,name:body.name,desc:body.desc,labels:[],idMembers:[],pos:5,url:'https://trello.com/c/abcdefgh/creada'};board.cards.push(newCard);if(lostCreate){lostCreate=false;throw Error('LOST AFTER WRITE');}result=newCard;
 }else if(route.startsWith('/1/cards/')){
  const card=board.cards.find(c=>c.id===route.split('/').at(-1));assert(card,'Tarjeta de prueba existe');
  if(opts.method==='put'){Object.assign(card,JSON.parse(opts.payload));if(lostMove){lostMove=false;throw Error('LOST AFTER MOVE');}}
  result=card;
 }else throw Error('Unexpected API route '+route);
 return {getResponseCode:()=>200,getContentText:()=>invalid?'invalid JSON':JSON.stringify(result)};
}};
const state=t.obtenerPortal(owner);assert(state.apps.some(a=>a.id==='trello'&&a.precarga===false&&a.nativa));assert(!t.obtenerPortal(sales).apps.some(a=>a.id==='trello'));
assert.equal(t.obtenerTablerosTrelloPortal(paul).tableros.length,1);const before=calls.length;assert.throws(()=>t.obtenerTableroTrelloPortal('data',sales),/ACCESO_DENEGADO/);assert.throws(()=>t.obtenerTableroTrelloPortal('__proto__',owner),/ACCESO_DENEGADO/);assert.equal(calls.length,before);
assert.equal(t.obtenerTableroTrelloPortal('data',paul).tarjetas[0].nombre,'Revisar costo SKF');assert(!JSON.stringify(t.obtenerTablerosTrelloPortal(owner)).includes('tttt'));
const op=()=>Date.now()+'_'+require('crypto').randomBytes(24).toString('hex');
const data={tablero:'data',operacion:op(),lista:l1,nombre:'Nueva validación',descripcion:'Comparar cotización'};
const created=t.crearTarjetaTrelloPortal(data,owner);assert.equal(created.pendiente,false);assert.equal(postCount,1);assert.equal(t.crearTarjetaTrelloPortal(data,owner).tarjeta,created.tarjeta);assert.equal(postCount,1);
assert.throws(()=>t.crearTarjetaTrelloPortal({...data,nombre:'Distinta'},owner),/otro envío/);assert.throws(()=>t.crearTarjetaTrelloPortal(data,paul),/otro envío/);
const rejected={...data,operacion:op(),nombre:'Autorización de escritura pendiente'};postStatus=403;assert.throws(()=>t.crearTarjetaTrelloPortal(rejected,owner),/403/);postStatus=200;assert.equal(t.crearTarjetaTrelloPortal(rejected,owner).pendiente,false,'Un rechazo explícito permite corregir permisos y reintentar');
const pending={...data,operacion:op(),nombre:'Respuesta perdida'};lostCreate=true;const unknown=t.crearTarjetaTrelloPortal(pending,paul);assert.equal(unknown.pendiente,true);const writes=postCount;t.crearTarjetaTrelloPortal(pending,paul);assert.equal(postCount,writes,'Una respuesta perdida no repite POST');
const existing=board.cards.find(c=>c.name==='Respuesta perdida');assert.equal(t.obtenerTableroTrelloPortal('data',paul).pendientes.length,1);assert.equal(t.obtenerTableroTrelloPortal('data',owner).pendientes.length,0);
assert.throws(()=>t.confirmarCreacionTrelloPortal('data',pending.operacion,cid,paul),/no coincide/);t.confirmarCreacionTrelloPortal('data',pending.operacion,existing.id,paul);assert.equal(t.obtenerTableroTrelloPortal('data',paul).pendientes.length,0);
lostMove=true;assert.equal(t.moverTarjetaTrelloPortal({tablero:'data',tarjeta:cid,origen:l1,lista:l2},paul).exito,true);let puts=calls.filter(c=>c.opts.method==='put').length;t.moverTarjetaTrelloPortal({tablero:'data',tarjeta:cid,origen:l1,lista:l2},paul);assert.equal(calls.filter(c=>c.opts.method==='put').length,puts);
assert.throws(()=>t.moverTarjetaTrelloPortal({tablero:'data',tarjeta:cid,origen:l1,lista:l1},paul),/TRELLO_CONFLICTO/);assert.throws(()=>t.moverTarjetaTrelloPortal({tablero:'data',tarjeta:cid,origen:l2,lista:other},owner),/TRELLO_LISTA/);
board.cards[0].idBoard=other;assert.throws(()=>t.moverTarjetaTrelloPortal({tablero:'data',tarjeta:cid,origen:l2,lista:l1},owner),/otro tablero/);board.cards[0].idBoard=bid;
code=401;assert.throws(()=>t.obtenerTableroTrelloPortal('data',owner),e=>/401/.test(e.message)&&!e.message.includes('PRIVATE'));code=200;
invalid=true;assert.throws(()=>t.obtenerTableroTrelloPortal('data',owner),/TRELLO_RESPUESTA/);invalid=false;
assert.throws(()=>t.crearTarjetaTrelloPortal({...data,operacion:'0000000000000_'+'x'.repeat(32)},owner),/VENCIDA/);
t.cerrarSesionPortal(paul);assert.throws(()=>t.obtenerTableroTrelloPortal('data',paul),/SESION_REQUERIDA/);
console.log('Trello: Kelvin/Paul exclusivos, datos y listas, credenciales privadas, crear sin duplicar, reconciliar respuesta perdida, mover verificado, permisos, sesión y errores de API: OK.');
module.exports={hub,owner,board,calls,clean,l1,l2,cid};
