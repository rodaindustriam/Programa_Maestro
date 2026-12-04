const assert=require('node:assert/strict'),{hub,modules,session}=require('./sso.test.js');
const t=hub.ctx,owner=session('alzurokelvin17@gmail.com'),sales=session('komo.rodaindustria05@gmail.com'),email='nueva.procura@example.com';
assert.throws(()=>t.obtenerConfiguracionesPortal(sales),/ACCESO_DENEGADO/);let all=t.obtenerConfiguracionesPortal(owner);assert.equal(all.usuarios.length,Object.keys(t.PORTAL_PERFILES_).length);
assert.throws(()=>t.guardarUsuarioPortal({email,nombre:'Nueva Procura',activo:true,administrar:false,modulos:{compras:{rol:'procura'}}},owner),/CONFIG_ACTUALIZAR/);
for(const app of ['ventas','compras','pam']){const m=modules[app],r=t.abrirAplicacionPortal(app,owner,true),html=m.ctx.rimPortalRender_(m.file,{parameter:{rim_ticket:new URL(r.url).searchParams.get('rim_ticket')}}).html,boot=JSON.parse(html.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);m.ctx.registrarCargaPortal('LISTO',boot.token);}
let data={email,nombre:'Nueva Procura',cargo:'Procura',activo:true,administrar:false,revision:0,modulos:{compras:{rol:'procura'},pam:{rol:'procura'}}};
assert.throws(()=>t.guardarUsuarioPortal(data,sales),/ACCESO_DENEGADO/);assert.equal(t.guardarUsuarioPortal(data,owner).exito,true);assert.throws(()=>t.guardarUsuarioPortal(data,owner),/CONFIG_CONFLICTO/);
const user=session(email);assert(!t.obtenerPortal(user).apps.some(a=>a.id==='configuracion'));assert.throws(()=>t.obtenerConfiguracionesPortal(user),/ACCESO_DENEGADO/);
for(const app of ['compras','pam']){
 const m=modules[app],r=t.abrirAplicacionPortal(app,user,true),html=m.ctx.rimPortalRender_(m.file,{parameter:{rim_ticket:new URL(r.url).searchParams.get('rim_ticket')}}).html;
 assert(html.includes('RIM_PORTAL_BOOTSTRAP'),'El nuevo usuario entra sin editar el directorio local de '+app);
 const boot=JSON.parse(html.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]),perfil=m.ctx[m.getSession](boot.token);assert.equal(perfil.email,email);assert.equal(perfil.rol,'procura');if(app==='compras')assert.equal(perfil.puedeEditarProveedores,false);else assert.equal(perfil.data,false);assert(boot.cache.alcance);assert.equal(boot.cache.alcance,perfil.alcance);
}
assert.throws(()=>t.abrirAplicacionPortal('ventas',user,true),/APP_NO_AUTORIZADA/);
const vendedor='ventas.nueva@example.com';t.guardarUsuarioPortal({email:vendedor,nombre:'Venta nueva',cargo:'Ventas',activo:true,administrar:false,revision:0,modulos:{ventas:{rol:'vendedor'}}},owner);
const ventaSesion=session(vendedor),vm=modules.ventas,vr=t.abrirAplicacionPortal('ventas',ventaSesion,true),vh=vm.ctx.rimPortalRender_(vm.file,{parameter:{rim_ticket:new URL(vr.url).searchParams.get('rim_ticket')}}).html,vb=JSON.parse(vh.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);assert.equal(vm.ctx[vm.getSession](vb.token).rol,'vendedor');
t.revocarSesionesUsuarioPortal(vendedor,1,owner);assert.throws(()=>vm.ctx[vm.getSession](vb.token),/SESION_REQUERIDA/);
const antiguo='n'.repeat(64);vm.ctx.rimGuardarSesion_(antiguo,{email:'alzurokelvin17@gmail.com',nombre:'Kelvin (Propietario / Desarrollador)',vence:Date.now()+60000});assert.throws(()=>vm.ctx[vm.getSession](antiguo),/SESION_REQUERIDA/);
const record=t.portalRegistroUsuario_(email);t.guardarUsuarioPortal({...record,activo:false},owner);assert.throws(()=>t.obtenerSesionPortal(user),/SESION_REQUERIDA/);
assert.throws(()=>t.guardarUsuarioPortal({...t.portalRegistroUsuario_('alzurokelvin17@gmail.com'),activo:false},owner),/CONFIG_PROPIETARIO/);
assert.throws(()=>t.guardarUsuarioPortal({...record,email:'ventas.nueva@example.com',revision:0,modulos:{pam:{rol:'ventas',embudo_id:''}}},owner),/CONFIG_EMBUDO/);
all=t.obtenerConfiguracionesPortal(owner);const params={...all.parametros,conexiones:all.conexiones};assert.throws(()=>t.guardarParametrosPortal({...params,refrescoSegundos:1},owner),/CONFIG_PARAMETROS/);assert.equal(t.guardarParametrosPortal({...params,sesionDias:20,refrescoSegundos:45},owner).exito,true);assert.throws(()=>t.guardarParametrosPortal(params,owner),/CONFIG_CONFLICTO/);
const version=t.portalParametros_().versionCache;t.renovarCachePortal(owner);assert.equal(t.portalParametros_().versionCache,version+1);
assert(t.obtenerConfiguracionesPortal(owner).auditoria.length>=3);
console.log('Configuración: administrador, alta real en Ventas/Compras/PAM, roles y embudo, revocación, propietario protegido, parámetros, conflictos y auditoría: OK.');

const correoLog='logistica.prueba@example.com';
t.guardarUsuarioPortal({email:correoLog,nombre:'Logística prueba',cargo:'Logística',activo:true,administrar:false,revision:0,modulos:{logistica:{rol:'operador',finanzas:true,costos:true}}},owner);
let registroLog=t.portalRegistroUsuario_(correoLog);assert.equal(registroLog.modulos.logistica.rol,'operador');assert.equal(registroLog.modulos.logistica.finanzas,true);
assert(t.obtenerPortal(session(correoLog)).apps.some(a=>a.id==='logistica'&&a.disponible===true));
t.guardarUsuarioPortal({...registroLog,modulos:{logistica:{rol:'consulta',finanzas:false}}},owner);registroLog=t.portalRegistroUsuario_(correoLog);assert.equal(registroLog.modulos.logistica.finanzas,false);assert.equal(registroLog.modulos.logistica.rol,'consulta');
console.log('Configuración Logística: asignación de perfil y permiso financiero independiente: OK.');

assert.equal(t.portalRegistroUsuario_(correoLog).modulos.logistica.costos,false,'Un perfil guardado sin costos no recibe el permiso');
