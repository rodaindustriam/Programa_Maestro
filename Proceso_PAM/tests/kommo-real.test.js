const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const source=fs.readFileSync('Proceso_PAM/Código.gs','utf8');
const html=fs.readFileSync('Proceso_PAM/PAM.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
class Sheet{
 constructor(name,rows=[]){this.name=name;this.rows=structuredClone(rows);this.columns=26;this.formulas=new Map();}
 getLastRow(){let i=this.rows.length;while(i && this.rows[i-1].every(v=>v===''||v==null))i--;return i;}
 getLastColumn(){return Math.max(0,...this.rows.map(r=>{let i=r.length;while(i&&(r[i-1]===''||r[i-1]==null))i--;return i;}));}
 getMaxColumns(){return this.columns;}
 insertColumnsAfter(_n,count){this.columns+=count;}
 setFrozenRows(){}
 value(r,c){
  let formula=this.formulas.get(r+':'+c);
  const raiz=this.formulas.get('2:'+c);
  if(!formula && raiz && /ARRAYFORMULA/i.test(raiz) && r>=2)formula=raiz;
  if(formula){
   const m=formula.match(/\*([0-9.]+)/);if(!m)return '#ERROR!';
   const base=this.rows[r-1]?.[c-3];
   return base===''||base==null?'':Math.round(Number(base)*Number(m[1])*100)/100;
  }
  return this.rows[r-1]?.[c-1]??'';
 }
 getRange(r,c,n=1,w=1){const self=this;return {
 getFormulasR1C1(){return Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>self.formulas.get((r+i)+':'+(c+j))||''));},
 setFormulaR1C1(f){self.rows[r-1]??=[];self.formulas.set(r+':'+c,f);return this;},
 clearContent(){for(let i=0;i<n;i++)for(let j=0;j<w;j++){self.formulas.delete((r+i)+':'+(c+j));if(self.rows[r+i-1])self.rows[r+i-1][c+j-1]='';}return this;},
 getValues(){return Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>self.value(r+i,c+j)));},
 setValues(values){assert.equal(values.length,n);for(let i=0;i<n;i++){assert.equal(values[i].length,w);self.rows[r+i-1]??=[];for(let j=0;j<w;j++)self.rows[r+i-1][c+j-1]=values[i][j];}return this;},
 setValue(v){return this.setValues([[v]]);},setFontWeight(){return this;},setBackground(){return this;}
 };}
}
function environment(){
 const book={sheets:new Map([
 ['Productos',new Sheet('Productos',[Array(16).fill('CABECERA'),['NO-TOCAR','FAG','','','','','',0,0,0,10,9,12.2,11.97,'PRV-001','NO']])],
 ['Leyenda_Proveedores',new Sheet('Leyenda_Proveedores',[
 ['Proveedor Real','CODIGO NUEVO','ciudad/origen','tiempo entrega Maracay','Tiempo de entrega El tigre','Tiempo de entrega Barquisimeto','RUBROS','CONTACTO','ACTIVO'],
 ['Proveedor de prueba','PRV-001','Venezuela','1 día','2 días','3 días','Rodamientos','PERSONAL','SI'],
 ['Proveedor B','PRV-002','Venezuela','5 días','6 días','7 días','','','SI'],
 ['Proveedor inactivo','PRV-003','Venezuela','1 día','2 días','3 días','','','NO']
 ])],
 ['Solicitudes_Pedidos',new Sheet('Solicitudes_Pedidos',[['TICKET'],['TCK-1']])],
 ['Historico_Pedidos',new Sheet('Historico_Pedidos',[['TICKET'],['TCK-0']])]
 ]),getSheetByName(n){return this.sheets.get(n)||null;},insertSheet(n){assert(n.startsWith('PAM_'));const s=new Sheet(n);this.sheets.set(n,s);return s;}};
 book.sheets.get('Productos').formulas.set('2:13','=ROUND(RC[-2]*1.22,2)');
 book.sheets.get('Productos').formulas.set('2:14','=ROUND(RC[-2]*1.33,2)');
 let flushes=0,failOn=0;
 const props=new Map(),cache=new Map();
 const ctx=vm.createContext({
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 PropertiesService:{getScriptProperties:()=>({getProperties:()=>Object.fromEntries(props),getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
 SpreadsheetApp:{openById:id=>{assert.equal(id,'1qzuGTk_Jvof6OTY2_WPiBjdpITWfeCibv0HNihKGCTA');return book;},flush:()=>{flushes++;if(flushes===failOn)throw Error('SIMULATED_FAILURE');}},
 Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,v)=>crypto.createHash('sha256').update(v).digest(),base64EncodeWebSafe:v=>Buffer.from(v).toString('base64url'),getUuid:()=>crypto.randomUUID(),formatDate:(d,tz)=>new Intl.DateTimeFormat('es-VE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d)},
 Session:{getActiveUser:()=>({getEmail:()=> 'owner@example.invalid'})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}
 });
 vm.runInContext(source,ctx);vm.runInContext(fs.readFileSync('Proceso_PAM/ImagenesPAM.gs','utf8'),ctx);vm.runInContext(fs.readFileSync('Proceso_PAM/PerfilesDemo.gs','utf8'),ctx);vm.runInContext(fs.readFileSync('Proceso_PAM/SincronizacionPAM.gs','utf8'),ctx);
 return {ctx,book,props,failAtNext(n){failOn=flushes+n;},resetFailure(){failOn=0;}};
}
function op(){return crypto.randomUUID().replaceAll('-','');}
const basic=()=>({operacion:op(),embudo_demo:'demo-elieska',asesora:'NO_USAR_MANUAL',cliente:'Cliente <Industrial>',item:'Rodamiento 605',cant:'2',telefono:'0414-0006504',prioridad:'VIP',lead_id:'27649630',pipeline_id:'123'});
const procure=(p)=>({operacion:op(),id:p.id,version:p.version,item:p.item,proveedor_codigo:'PRV-001',costo:'12.5',nota:'Oferta ABC'});
const publish=(p)=>({operacion:op(),id:p.id,version:p.version,codigo_maestro:'605 FAG',marca:'FAG',prv:'PRV-001',descripcion:'Rodamiento rígido',precio_bcv:'20',precio_div:'18',detal_bcv:'23',detal_div:'21',interna:'0',externa:'12.5',ancho:'4',referencias:'605'});
const clean=x=>JSON.parse(JSON.stringify(x));
function realEnvironment(){
 const env=environment(),{ctx,book,props}=env;
 let active='owner@example.invalid',patches=0,loseReply=false,failGet=false;
 ctx.Session.getEffectiveUser=()=>({getEmail:()=> 'owner@example.invalid'});
 ctx.Session.getActiveUser=()=>({getEmail:()=>active});
 ctx.Utilities.sleep=()=>{};ctx.console={log(){}};
 for(const f of ['Kommo.gs','ConfiguracionKommo.gs','KommoReal.gs','SeguridadPAM.gs','ProductosCatalogo.gs'])vm.runInContext(fs.readFileSync('Proceso_PAM/'+f,'utf8'),ctx);
 const sheetsAPI=require('./sheets-api.fake.js')(ctx,book);
 const mapa=clean(ctx.pamKommoMapa_());
 const stages=['pam','pam_vip','procesando','disponible'];
 const leads=mapa.embudos.map((p,i)=>({id:3001+i,name:'Lead '+(i+1),pipeline_id:Number(p.pipeline_id),status_id:Number(p.etapas[stages[i]]),responsible_user_id:Number(p.usuario_id),account_id:Number(mapa.cuenta_id),_embedded:{contacts:[{id:4001+i,is_main:true}]}}));
 leads[1]._embedded.companies=[{id:5002}];
 const calls=[];
 const response=(code,data)=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(data)});
 ctx.UrlFetchApp={fetch:(url,options)=>{
  calls.push({url,method:options.method,payload:options.payload});assert.equal(options.followRedirects,false);assert.equal(options.validateHttpsCertificates,true);assert(url.startsWith(mapa.url+'/api/v4/'));
  const u=new URL(url),path=u.pathname;
  if(path==='/api/v4/account')return response(200,{id:Number(mapa.cuenta_id),subdomain:'rodaindustriam',name:'RIM'});
  if(path==='/api/v4/leads/pipelines')return response(200,{_embedded:{pipelines:mapa.embudos.map(e=>({id:Number(e.pipeline_id),name:e.nombre,is_archive:false,_embedded:{statuses:Object.entries(e.etapas).map(([name,id])=>({id:Number(id),name}))}}))}});
  if(path==='/api/v4/users')return response(200,{_embedded:{users:mapa.embudos.map(e=>({id:Number(e.usuario_id),name:e.nombre,rights:{is_active:true}}))}});
  if(path==='/api/v4/leads'){
   assert.equal(options.method,'get');
   const list=leads.filter(l=>String(l.pipeline_id)===u.searchParams.get('filter[statuses][0][pipeline_id]') && String(l.status_id)===u.searchParams.get('filter[statuses][0][status_id]'));
   return response(list.length?200:204,{_embedded:{leads:list}});
  }
  if(path.startsWith('/api/v4/companies/'))return response(200,{id:Number(path.split('/').at(-1)),account_id:Number(mapa.cuenta_id),name:'Empresa real 5002'});
  if(path.startsWith('/api/v4/contacts/'))return response(200,{id:Number(path.split('/').at(-1)),account_id:Number(mapa.cuenta_id),name:'Contacto real '+path.split('/').at(-1),custom_fields_values:[{field_code:'PHONE',values:[{value:'+584141234567'}]}]});
  const lead=leads.find(l=>String(l.id)===path.split('/').at(-1));assert(lead);
  if(options.method==='patch'){
   const data=JSON.parse(options.payload);assert.deepEqual(Object.keys(data),['status_id']);lead.status_id=data.status_id;patches++;
   if(loseReply){loseReply=false;throw Error('Timed out after applying patch');}
   return response(200,lead);
  }
  assert.equal(options.method,'get');if(failGet)throw Error('Connection timed out');return response(200,lead);
 }};
 props.set('PAM_KOMMO_URL',mapa.url);props.set('PAM_KOMMO_TOKEN','token-falso-de-pruebas');
 const activar=ctx.activarPilotoRealPAM;ctx.activarPilotoRealPAM=function(){const r=activar();ctx.pamSincronizarClientes_(ctx.pamPerfilSistemaSync_());ctx.pamProcesarContactosSync_();return r;};
 return {...env,leads,calls,mapa,sheetsAPI,setOwner(v){active=v;},get patches(){return patches;},loseNextPatch(){loseReply=true;},failReads(v){failGet=v;}};
}
function publishReal(env,p,codigo,token){const orden=env.ctx.obtenerOrdenProductosPAM(token);return {...publish(p),codigo_maestro:codigo,productos_fila:String(orden.ultima),productos_revision:orden.revision,productos_codigo:codigo,confirmar_ubicacion:'on'};}
const live=realEnvironment();
const demo=live.ctx.guardarSolicitudPAM(basic(),'administrador');
const protectedRows=JSON.stringify([...live.book.sheets].filter(([n])=>!n.startsWith('PAM_') && n!=='Productos').map(([n,s])=>[n,s.rows]));
live.ctx.activarPilotoRealPAM();
assert.equal(live.props.get('PAM_KOMMO_REAL'),'SI');
let result=live.ctx.obtenerDatosTableroPAM('ventas','demo-neiger');
assert.equal(result.modo,'KOMMO_REAL');assert.equal(result.perfil.rol,'administrador');assert.equal(result.lista.length,4);assert(result.lista.every(p=>p.sin_articulos));assert(!result.lista.some(p=>p.id===demo.id));
assert.equal(live.ctx.obtenerClienteKommoPAM('3002').cliente,'Empresa real 5002');
assert.equal(result.embudos.length,4);assert(!result.embudos.some(p=>p.id.startsWith('demo-')));
const input={...basic(),cliente:'CLIENTE FALSO',telefono:'555',pipeline_id:'999',embudo_demo:'NO_USAR',lead_id:'3001',prioridad:'VIP'};
const created=live.ctx.guardarSolicitudPAM(input,'ventas');
assert.equal(live.ctx.guardarSolicitudPAM(input,'ventas').id,created.id);
let request=live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===created.id);
assert.equal(request.cliente,'Contacto real 4001');assert.equal(request.asesora,'ELIESKA');assert.equal(request.pipeline_id,'12197512');assert.equal(request.prioridad,'NORMAL');assert.equal(request.ultimos_4,'4567');assert.equal(request.origen,'KOMMO');
assert.throws(()=>live.ctx.guardarSolicitudPAM({...input,id:request.id,version:request.version,lead_id:'3002',operacion:op()}),/cambiar el cliente/);
assert.throws(()=>live.ctx.guardarSolicitudPAM({...input,lead_id:'3004',operacion:op()}),/ya est/);
assert.throws(()=>live.ctx.guardarSolicitudPAM({...input,cant:'-1',operacion:op()}),/cantidad/);
const second=live.ctx.guardarSolicitudPAM({...input,item:'Segundo producto manual',operacion:op()});
let r=live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===created.id);
live.ctx.tomarSolicitudPAM({id:r.id,version:r.version,operacion:op()});
assert.equal(live.leads[0].status_id,Number(live.mapa.embudos[0].etapas.pam));
assert.equal(live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===created.id).drd_etapa,'PROCESANDO');
function prepare(id){let p=live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===id);live.ctx.guardarProcuraPAM(procure(p));p=live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===id);live.ctx.publicarPAMPrueba(publishReal(live,p,'REAL-'+id));}
prepare(created.id);
assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'}),/artículos pendientes/);
assert.equal(live.patches,0);
prepare(second.id);
assert(live.book.sheets.has('PAM_Catalogo_Fichas'));assert.equal(live.book.sheets.get('PAM_Catalogo_Fichas').getLastRow(),3);
assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id}),/Confirma/);
const productoPublicado=live.book.sheets.get('Productos').rows.find(f=>f[0]==='REAL-'+created.id);productoPublicado[0]='CODIGO-AUSENTE';
assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'}),/todavía no aparece/);productoPublicado[0]='REAL-'+created.id;
const originalPipeline=live.leads[0].pipeline_id;live.leads[0].pipeline_id=999;
assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'}),/circuito PAM/);live.leads[0].pipeline_id=originalPipeline;
live.loseNextPatch();
const moved=live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'});assert.equal(moved.simulado,false);assert.equal(live.patches,1);
assert.equal(live.leads[0].status_id,Number(live.mapa.embudos[0].etapas.disponible));assert.equal(live.leads[0].pipeline_id,originalPipeline);
live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'});assert.equal(live.patches,1);
assert.equal(live.book.sheets.get('PAM_Kommo_Pases').rows[1][5],'CONFIRMADO');
assert(live.ctx.obtenerDatosTableroPAM().lista.filter(p=>p.lead_id==='3001').every(p=>p.drd_etapa==='YA_DISPONIBLE'));
live.leads[0].status_id=Number(live.mapa.embudos[0].etapas.pam);
assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'}),/pase confirmado/);assert.equal(live.patches,1);
live.setOwner('otra@example.com');assert.throws(()=>live.ctx.guardarSolicitudPAM({...input,operacion:op()},'administrador'),/SESION_REQUERIDA/);assert.throws(()=>live.ctx.obtenerDatosTableroPAM('administrador'),/SESION_REQUERIDA/);assert.throws(()=>live.ctx.moverLeadDisponibleKommoPAM({id:created.id,confirmar_disponibilidad:'on'}),/SESION_REQUERIDA/);live.setOwner('owner@example.invalid');
assert.equal(JSON.stringify([...live.book.sheets].filter(([n])=>!n.startsWith('PAM_') && n!=='Productos').map(([n,s])=>[n,s.rows])),protectedRows);
const paseGuardado=live.book.sheets.get('PAM_Kommo_Pases').rows[1];paseGuardado[5]='PENDIENTE';live.ctx.pamMarcarCambio_();assert(live.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===created.id).pase_pendiente);paseGuardado[5]='CONFIRMADO';live.ctx.pamMarcarCambio_();
live.ctx.desactivarPilotoRealPAM();const demoAgain=live.ctx.obtenerDatosTableroPAM();assert(demoAgain.lista.every(p=>p.origen!=='KOMMO'));assert(demoAgain.lista.some(p=>p.id===demo.id));assert.throws(()=>live.ctx.guardarSolicitudPAM({...input,id:created.id,version:1,operacion:op()},'administrador'),/registros demo/);
// Identidad verificada, aislamiento por embudo y permisos reales de equipo.
const team=realEnvironment(),t=team.ctx; t.activarPilotoRealPAM();
function session(email){const token=crypto.randomBytes(32).toString('hex'),p=t.pamAuthPerfil_(email);t.pamAuthGuardarSesion_(token,{email,nombre:p.nombre,rol:'administrador',vence:Date.now()+60000});return token;}
const sales=session('komo.rodaindustria05@gmail.com'),other=session('komo.rodaindustria03@gmail.com');
const data=session('analistadecostosrodaindustriam@gmail.com'),proc=session('rodaindustriamaracayprocura@gmail.com'),supervisor=session('rodaindustriamaracay.ventas01@gmail.com'),admin=session('rodaindustriamaracay.compras03@gmail.com');
team.setOwner('');
assert.equal(t.obtenerSesionPAM(sales).rol,'ventas','El rol guardado en sesión no concede permisos');
assert.equal(t.obtenerSesionPAM(data).nombre,'Paul');assert.equal(t.obtenerSesionPAM(data).procura,false);
assert.equal(t.obtenerSesionPAM(proc).data,false);assert.equal(t.obtenerSesionPAM(admin).data,true);
assert.deepEqual(clean(t.obtenerEstadoAccesoPAM()),{equipo:false,real:true});
const own=t.obtenerDatosTableroPAM(sales,'demo-neiger');assert.equal(own.embudos.length,1);assert.equal(own.lista.length,1);assert.equal(own.lista[0].lead_id,'3001');assert(own.lista[0].sin_articulos);assert.equal(own.proveedores.length,0);
assert(!JSON.stringify(own).includes('token-falso'));assert(!JSON.stringify(own.lista).includes('costo'));
assert.equal(t.obtenerDatosTableroPAM(other).lista[0].lead_id,'3002');
assert.throws(()=>t.obtenerClienteKommoPAM('3002',sales),/ACCESO_DENEGADO/);
assert.throws(()=>t.obtenerProveedoresPAM(sales),/ACCESO_DENEGADO/);assert.throws(()=>t.obtenerOrdenProductosPAM(sales),/ACCESO_DENEGADO/);
assert.throws(()=>t.obtenerDatosTableroPAM('administrador'),/SESION_REQUERIDA/);
assert.throws(()=>t.obtenerDatosTableroPAM('x'.repeat(64)),/SESION_REQUERIDA/);
assert.throws(()=>t.inicializarProcesoPAM(),/KOMMO_ACCESO/);
const keicson=session('komo.rodaindustria04@gmail.com');assert.equal(t.obtenerDatosTableroPAM(keicson).lista.length,0);
let order=t.guardarSolicitudPAM({...input,operacion:op()},sales);
let detail=t.obtenerDatosTableroPAM(proc).lista.find(p=>p.id===order.id);
assert.throws(()=>t.guardarSolicitudPAM({...input,id:detail.id,version:detail.version,operacion:op()},other),/ACCESO_DENEGADO/);
assert.throws(()=>t.obtenerActividadPAM(detail.id,other),/ACCESO_DENEGADO/);
assert.throws(()=>t.tomarSolicitudPAM({id:detail.id,version:detail.version,operacion:op()},data),/ACCESO_DENEGADO/);
assert.throws(()=>t.guardarSolicitudPAM({...input,operacion:op()},supervisor),/ACCESO_DENEGADO/);
t.guardarProcuraPAM(procure(detail),proc);
assert.equal(t.obtenerDatosTableroPAM(sales).lista.length,0,'Las solicitudes tomadas desaparecen de Ventas');
detail=t.obtenerDatosTableroPAM(data).lista.find(p=>p.id===order.id);
assert.throws(()=>t.publicarPAMPrueba(publish(detail),proc),/ACCESO_DENEGADO/);
t.publicarPAMPrueba(publishReal(team,detail,'DATA-6205',data),data);
assert.throws(()=>t.moverLeadDisponibleKommoPAM({id:detail.id,confirmar_disponibilidad:'on'},sales),/ACCESO_DENEGADO/);
assert.throws(()=>t.moverLeadDisponibleKommoPAM({id:detail.id,confirmar_disponibilidad:'on'},proc),/ACCESO_DENEGADO/);
assert.equal(t.moverLeadDisponibleKommoPAM({id:detail.id,confirmar_disponibilidad:'on'},data).exito,true);
const ready=t.obtenerDatosTableroPAM(sales);assert.equal(ready.lista[0].drd_etapa,'YA_DISPONIBLE');assert(!('proveedor' in ready.lista[0]));assert(!('nota' in ready.lista[0]));
const events=team.book.sheets.get('PAM_Kommo_Pases').rows;assert.equal(events[1][7],'analistadecostosrodaindustriam@gmail.com');
t.cerrarSesionPAM(sales);assert.throws(()=>t.obtenerDatosTableroPAM(sales),/SESION_REQUERIDA/);
team.props.set('PAM_EQUIPO_ACTIVO','SI');team.props.delete('PAM_KOMMO_REAL');assert.throws(()=>t.obtenerDatosTableroPAM('administrador'),/SESION_REQUERIDA/);
// OAuth PKCE: cuenta esperada, Google verificado, vencimiento y consumo único.
const auth=realEnvironment(),a=auth.ctx;
auth.props.set('PAM_GOOGLE_CLIENT_ID','cliente-prueba.apps.googleusercontent.com');auth.props.set('PAM_GOOGLE_CLIENT_SECRET','secreto-de-prueba');auth.props.set('PAM_OAUTH_REDIRECT_URI','https://script.google.com/macros/s/DEPLOYMENT_PRUEBA/exec');
a.HtmlService={createHtmlOutput:s=>s};a.Logger={log(){}};
let claims={sub:'google-sub-prueba',email:'analistadecostosrodaindustriam@gmail.com',email_verified:true},googleCalls=[];
a.UrlFetchApp={fetch:(url,opts)=>{
 assert.equal(opts.followRedirects,false);googleCalls.push([url,opts]);
 if(url==='https://oauth2.googleapis.com/token')return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({access_token:'token-google-falso',token_type:'Bearer'})};
 assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');assert.equal(opts.headers.Authorization,'Bearer token-google-falso');
 return {getResponseCode:()=>200,getContentText:()=>JSON.stringify(claims)};
}};
const tx=a.prepararInicioSesionPAM(claims.email),url=new URL(tx.url);assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('state'),tx.estado);
assert.equal(a.consultarInicioSesionPAM(tx.estado,tx.consulta).pendiente,true);
assert.throws(()=>a.consultarInicioSesionPAM(tx.estado,'incorrecto'),/inválida/);
assert.match(a.pamAuthCallbackOAuth_({parameter:{state:tx.estado,code:'codigo-prueba'}}),/Acceso confirmado/);
const credentials=a.consultarInicioSesionPAM(tx.estado,tx.consulta);assert.equal(credentials.usuario.rol,'data');assert.equal(credentials.usuario.nombre,'Paul');
assert.equal(googleCalls[0][1].payload.code_challenge,undefined);assert(googleCalls[0][1].payload.code_verifier);
assert.throws(()=>a.consultarInicioSesionPAM(tx.estado,tx.consulta),/venció/);
const beforeReplay=googleCalls.length;assert.match(a.pamAuthCallbackOAuth_({parameter:{state:tx.estado,code:'codigo-prueba'}}),/vencida o utilizada/);assert.equal(googleCalls.length,beforeReplay);
const wrong=a.prepararInicioSesionPAM('analistadecostosrodaindustriam@gmail.com');claims.email='komo.rodaindustria05@gmail.com';
assert.match(a.pamAuthCallbackOAuth_({parameter:{state:wrong.estado,code:'otro'}}),/no coincide/);assert.throws(()=>a.consultarInicioSesionPAM(wrong.estado,wrong.consulta),/no coincide/);
claims.email='analistadecostosrodaindustriam@gmail.com';claims.email_verified=false;
const unverified=a.prepararInicioSesionPAM(claims.email);assert.match(a.pamAuthCallbackOAuth_({parameter:{state:unverified.estado,code:'otro'}}),/verificado/);
assert.throws(()=>a.prepararInicioSesionPAM('intruso@example.invalid'),/autorizado/);
auth.props.set(a.PAM_AUTH_SESION_PREFIJO_+a.pamAuthHash_(credentials.token),JSON.stringify({email:claims.email,nombre:'Paul',vence:Date.now()-1}));assert.throws(()=>a.obtenerSesionPAM(credentials.token),/venció/);
console.log('OAuth: PKCE, identidad verificada, cuenta esperada, token de sesión, vencimiento, cierre y callback de un solo uso: OK.');
console.log('Equipo: identidad, sesión revocada, rol derivado en servidor, embudos aislados, costos protegidos y pase exclusivo de Data/Administración: OK.');
console.log('Servidor real: leads/contactos, metadatos no manipulables, piezas manuales, separación demo, fichas, permisos, catálogo, cambio real simulado, reconciliación e idempotencia: OK.');

module.exports={environment,realEnvironment,op,basic,procure,publish,publishReal,clean};
