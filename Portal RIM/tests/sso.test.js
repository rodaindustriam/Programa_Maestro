const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict'),path=require('path');
const root=path.resolve(__dirname,'../..');
function context(folder){
 const props=new Map(),cache=new Map();let active='alzurokelvin17@gmail.com';
 const html=s=>({html:s,getContent(){return this.html},setTitle(){return this},setXFrameOptionsMode(){return this},addMetaTag(){return this}});
 const ctx=vm.createContext({console:{log(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),getProperties:()=>Object.fromEntries(props),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,v)=>crypto.createHash('sha256').update(v).digest(),computeHmacSha256Signature:(v,k)=>crypto.createHmac('sha256',k).update(v).digest(),base64EncodeWebSafe:v=>Buffer.from(v).toString('base64url')},
 Session:{getActiveUser:()=>({getEmail:()=>active}),getEffectiveUser:()=>({getEmail:()=> 'alzurokelvin17@gmail.com'})},
 HtmlService:{createHtmlOutput:html,createHtmlOutputFromFile:f=>html(fs.readFileSync(path.join(root,folder,f+'.html'),'utf8')),createTemplateFromFile:f=>({evaluate:()=>html(fs.readFileSync(path.join(root,folder,f+'.html'),'utf8').replace(/<\?!=([\s\S]*?)\?>/g,(_,expression)=>vm.runInContext(expression,ctx)))}),XFrameOptionsMode:{ALLOWALL:'ALLOWALL'}},
 ContentService:{createTextOutput:s=>({text:s,setMimeType(){return this}}),MimeType:{JSON:'json'}}});
 function load(file){vm.runInContext(fs.readFileSync(path.join(root,folder,file),'utf8'),ctx,{filename:folder+'/'+file});}
 return {ctx,props,cache,load,setActive(email){active=email}};
}
const hub=context('Portal RIM');['Código.gs','SeguridadPortal.gs','ConexionModulos.gs','TrelloConexion.gs','ConfiguracionPortal.gs','LogisticaServidor.gs','LogisticaItems.gs','MapaLogisticaServidor.gs'].forEach(hub.load);
hub.ctx.prepararPortalRIM();const central=hub.ctx.restaurarSesionPortal('');assert(central.token);assert.equal(central.usuario.email,'alzurokelvin17@gmail.com');assert.equal(central.usuario.apps.length,6);
const secretBefore=hub.props.get('PORTAL_SECRETO_VENTAS');hub.ctx.prepararPortalRIM();assert.equal(hub.props.get('PORTAL_SECRETO_VENTAS'),secretBefore,'Reconfigurar conserva secretos y URL');
const apps=hub.ctx.obtenerPortal(central.token).apps;assert.equal(apps.filter(a=>a.disponible).length,6);assert.equal(apps.find(a=>a.id==='logistica').disponible,true);
const modules={};
const settings={ventas:['Maestro_de_Ventas','Seguridad.gs','obtenerSesion','Index'],compras:['Maestro_de_Compras','SeguridadCompras.gs','obtenerSesionCompras','Compras'],pam:['Proceso_PAM','SeguridadPAM.gs','obtenerSesionPAM','PAM']};
let bridgeCalls=0,outage=false;
for(const [app,[folder,security,getSession,file]] of Object.entries(settings)){
 const m=context(folder);m.load(security);if(app==='ventas')m.load('Cotizaciones.gs');m.load('PortalSesion.gs');m.props.set('RIM_PORTAL_URL','https://script.google.com/macros/s/PORTAL_PRUEBA/exec');m.props.set('RIM_PORTAL_SECRETO',hub.props.get('PORTAL_SECRETO_'+app.toUpperCase()));
 m.ctx.UrlFetchApp={fetch:(url,opts)=>{bridgeCalls++;if(outage)throw Error('timeout');assert.equal(url,m.props.get('RIM_PORTAL_URL'));assert.equal(opts.method,'post');assert.equal(opts.validateHttpsCertificates,true);const response=hub.ctx.doPost({postData:{contents:opts.payload}});return {getResponseCode:()=>200,getContentText:()=>response.text};}};
 const opened=hub.ctx.abrirAplicacionPortal(app,central.token);assert(!opened.url.includes(central.token));assert(!opened.url.includes('secreto'));const ticket=new URL(opened.url).searchParams.get('rim_ticket');
 const rendered=m.ctx.rimPortalRender_(file,{parameter:{rim_ticket:ticket}});assert.match(rendered.html,/RIM_PORTAL_BOOTSTRAP/);assert(!rendered.html.includes(m.props.get('RIM_PORTAL_SECRETO')));
 const boot=JSON.parse(rendered.html.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);assert.equal(boot.app,app);assert.notEqual(boot.token,central.token);
 assert.equal(m.ctx[getSession](boot.token).email,'alzurokelvin17@gmail.com');
 assert(!m.ctx.rimPortalRender_(file,{parameter:{rim_ticket:ticket}}).html.includes('RIM_PORTAL_BOOTSTRAP'),'Un pase no se reutiliza');
 modules[app]={...m,getSession,boot,file};
}
assert.equal(Object.keys(modules).length,3,'Una sesión central abre tres aplicaciones');
// La precarga permanece en DATOS hasta que el módulo confirma sus consultas iniciales.
const precarga=hub.ctx.abrirAplicacionPortal('ventas',central.token,true),pid=precarga.carga_id;
assert.equal(hub.ctx.consultarPrecargaPortal([pid],central.token)[0].estado,'ABRIENDO');
const preloadTicket=new URL(precarga.url).searchParams.get('rim_ticket'),v=modules.ventas;
const prehtml=v.ctx.rimPortalRender_('Index',{parameter:{rim_ticket:preloadTicket}}).html;
const preboot=JSON.parse(prehtml.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);assert.equal(preboot.integrado,true);assert.match(prehtml,/rim-portal-integrado/);
assert.equal(hub.ctx.consultarPrecargaPortal([pid],central.token)[0].estado,'DATOS');
v.ctx.registrarCargaPortal('ERROR',preboot.token);assert.equal(hub.ctx.consultarPrecargaPortal([pid],central.token)[0].estado,'ERROR');
v.ctx.registrarCargaPortal('LISTO',preboot.token);assert.equal(hub.ctx.consultarPrecargaPortal([pid],central.token)[0].estado,'LISTO');
v.ctx.registrarCargaPortal('ERROR',preboot.token);assert.equal(hub.ctx.consultarPrecargaPortal([pid],central.token)[0].estado,'LISTO','Un error retrasado no puede degradar una carga confirmada');
const stranger=hub.ctx.restaurarSesionPortal('').token;assert.throws(()=>hub.ctx.consultarPrecargaPortal([pid],stranger),/CARGA_NO_AUTORIZADA/);
assert.throws(()=>v.ctx.registrarCargaPortal('LISTO',v.boot.token),/CARGA_INVALIDA/);
assert.equal(v.boot.integrado,false,'Abrir en pestaña conserva presentación independiente');
// Ticket de aplicación distinta, firma modificada, caducidad y repetición de petición.
const wrong=hub.ctx.abrirAplicacionPortal('ventas',central.token),wrongTicket=new URL(wrong.url).searchParams.get('rim_ticket');assert.throws(()=>modules.compras.ctx.rimPortalPeticion_('canjear',wrongTicket),/PORTAL_ENLACE/);
const expired=hub.ctx.abrirAplicacionPortal('ventas',central.token),expiredTicket=new URL(expired.url).searchParams.get('rim_ticket'),key=hub.ctx.PORTAL_PASE_PREFIJO_+hub.ctx.portalHash_(expiredTicket),entry=JSON.parse(hub.props.get(key));entry.vence=Date.now()-1;hub.props.set(key,JSON.stringify(entry));assert.throws(()=>modules.ventas.ctx.rimPortalPeticion_('canjear',expiredTicket),/PORTAL_ENLACE/);
const req={accion:'sesion',app:'ventas',fecha:Date.now(),nonce:crypto.randomBytes(32).toString('hex'),valor:hub.ctx.portalHash_(central.token)};req.firma=hub.ctx.portalFirma_(secretBefore,req.accion,req.app,req.fecha,req.nonce,req.valor);
assert.equal(hub.ctx.portalResolverEnlace_(req).email,'alzurokelvin17@gmail.com');assert.throws(()=>hub.ctx.portalResolverEnlace_(req),/ENLACE_UTILIZADO/);
assert.throws(()=>hub.ctx.portalResolverEnlace_({...req,nonce:crypto.randomBytes(32).toString('hex')}),/ENLACE_INVALIDO/);
assert.throws(()=>hub.ctx.portalResolverEnlace_({...req,fecha:Date.now()-120000}),/ENLACE_INVALIDO/);
// Identidad central y autorizaciones independientes de las opciones del navegador.
function session(email){const p=hub.ctx.portalPerfil_(email),t=crypto.randomBytes(32).toString('hex');hub.ctx.portalGuardarSesion_(t,{email,nombre:p.nombre,vence:Date.now()+60000});return t;}
const sales=session('komo.rodaindustria05@gmail.com'),data=session('analistadecostosrodaindustriam@gmail.com');assert.throws(()=>hub.ctx.abrirAplicacionPortal('compras',sales),/APP_NO_AUTORIZADA/);assert.throws(()=>hub.ctx.abrirAplicacionPortal('ventas',data),/APP_NO_AUTORIZADA/);
const counts=bridgeCalls;outage=true;assert.throws(()=>modules.compras.ctx.obtenerSesionCompras(modules.compras.boot.token),/PORTAL_NO_DISPONIBLE/);assert.equal(bridgeCalls,counts+1);outage=false;
assert.equal(modules.compras.ctx.obtenerSesionCompras(modules.compras.boot.token).rol,'desarrollador');
// Revocar un permiso central invalida también las sesiones ya canjeadas.
const original=hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps;hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps=['ventas','pam'];assert.throws(()=>modules.compras.ctx.obtenerSesionCompras(modules.compras.boot.token),/SESION_REQUERIDA/);hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps=original;
// Cierre global comprobado por cada módulo en su siguiente llamada privada.
hub.ctx.cerrarSesionPortal(central.token);for(const m of Object.values(modules))assert.throws(()=>m.ctx[m.getSession](m.boot.token),/SESION_REQUERIDA/);
assert.throws(()=>hub.ctx.obtenerPortal(central.token),/SESION_REQUERIDA/);hub.setActive('intruso@example.invalid');assert.equal(hub.ctx.restaurarSesionPortal('').requiere_login,true);
assert(!JSON.stringify(Object.fromEntries(hub.props)).includes(central.token),'No se guarda el token central utilizable');
for(const dir of ['Portal RIM','Maestro_de_Ventas','Maestro_de_Compras','Proceso_PAM'])for(const file of fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.gs')))new vm.Script(fs.readFileSync(path.join(root,dir,file),'utf8'),{filename:dir+'/'+file});
console.log('SSO: precarga confirmada y aislada por sesión; vista integrada/independiente; sesión única → tres módulos; canje de un uso; audiencia, firma, vencimiento y repetición; permisos; caída de conexión; revocación global; sintaxis: OK.');

module.exports={context,hub,modules,settings,session,root};

assert(hub.ctx.doGet({parameter:{}}).getContent().includes(fs.readFileSync(path.join(root,'Portal RIM/Logistica.html'),'utf8')),'El HTML nativo conserva literales de dólar sin sustituciones de String.replace');
