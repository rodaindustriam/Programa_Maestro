const fs=require('node:fs'),assert=require('node:assert/strict');
const {realEnvironment,basic,op,clean}=require('./kommo-real.test.js');
const PNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM7sAAAAASUVORK5CYII=';
function entornoImagenes(){
 const e=realEnvironment(),t=e.ctx;e.ctx.activarPilotoRealPAM();let serial=0;const archivos=new Map(),carpetas=new Map();
 const blob=(bytes,mime,nombre)=>({getBytes:()=>Array.from(bytes),getContentType:()=>mime,getName:()=>nombre});
 Object.assign(t.Utilities,{base64Decode:s=>Array.from(Buffer.from(s,'base64')),base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:blob});const digest=t.Utilities.computeDigest;t.Utilities.computeDigest=(a,v)=>digest(a,Array.isArray(v)?Buffer.from(v):v);
 t.DriveApp={createFolder(nombre){const id='folder-'+(++serial),c={getId:()=>id,createFile(b){const id='file-'+(++serial),f={id,blob:b,trashed:false,getId:()=>id,getBlob(){return this.blob},isTrashed(){return this.trashed},setTrashed(v){this.trashed=v;return this;}};archivos.set(id,f);return f;}};carpetas.set(id,c);return c;},getFolderById:id=>{assert(carpetas.has(id));return carpetas.get(id)},getFileById:id=>{assert(archivos.has(id));return archivos.get(id)}};
 const perfil=t.pamPerfilDemo_(),original=t.pamPerfilDemo_,perfiles={admin:perfil,venta:{...perfil,email:'venta-imagen@example.invalid',rol:'ventas',interno:false,procura:false,data:false,embudo_id:String(e.leads[0].pipeline_id)},otra:{...perfil,email:'otra-imagen@example.invalid',rol:'ventas',interno:false,procura:false,data:false,embudo_id:String(e.leads[1].pipeline_id)},compras:{...perfil,email:'compras-imagen@example.invalid',rol:'procura',data:false},supervision:{...perfil,rol:'supervision',procura:false,data:false}};
 t.pamPerfilDemo_=token=>perfiles[token]||original(token);
 return {...e,archivos,perfiles,subir:(lead='3001',token='venta',extra={})=>t.subirImagenSolicitudPAM({lead_id:lead,operacion:op(),nombre:'Pieza de referencia.png',mime:'image/png',base64:PNG,...extra},token).imagen};
}
const e=entornoImagenes(),t=e.ctx,externos=e.calls.length,operacion=op();
const imagen=e.subir('3001','venta',{operacion});assert.equal(e.archivos.size,1);assert.equal(e.subir('3001','venta',{operacion}).id,imagen.id);assert.equal(e.archivos.size,1,'Reintentar una respuesta perdida no duplica el archivo');
assert(!('archivo' in imagen));assert.throws(()=>e.subir('3002','venta'),/ACCESO_DENEGADO/);assert.throws(()=>e.subir('3001','supervision'),/consulta/);assert.throws(()=>e.subir('3001','venta',{mime:'image/svg+xml'}),/JPG/);assert.throws(()=>e.subir('3001','venta',{base64:Buffer.from('<script>NO</script>').toString('base64')}),/contenido/);assert.throws(()=>e.subir('3001','venta',{base64:'A'.repeat(1100000)}),/grande/);
const segunda=e.subir('3001','venta'),otroLead=e.subir('3002','otra');
assert.throws(()=>t.guardarSolicitudPAM({...basic(),lead_id:'3001',imagenes:[otroLead.id]},'venta'),/otro cliente/);
assert.throws(()=>t.guardarSolicitudPAM({...basic(),lead_id:'3001',imagenes:[imagen.id,imagen.id]},'venta'),/repetida/);
assert.throws(()=>t.guardarSolicitudPAM({...basic(),lead_id:'3001',imagenes:Array(4).fill(imagen.id)},'venta'),/tres/);
const lote=t.guardarSolicitudesPAM({...basic(),lead_id:'3001',items:[{item:'Pieza A',cant:1,imagenes:[imagen.id]},{item:'Pieza B',cant:2,imagenes:[segunda.id]}]},'venta');assert.equal(lote.solicitudes[0].imagenes[0].id,imagen.id);assert.equal(lote.solicitudes[1].imagenes[0].id,segunda.id);
const id=lote.ids[0],datos={id,imagen:imagen.id};assert.equal(t.obtenerImagenSolicitudPAM(datos,'venta').base64,PNG);assert.equal(t.obtenerImagenSolicitudPAM(datos,'compras').base64,PNG);assert.equal(t.obtenerImagenSolicitudPAM(datos,'supervision').base64,PNG);assert.throws(()=>t.obtenerImagenSolicitudPAM(datos,'otra'),/ACCESO_DENEGADO/);assert.throws(()=>t.obtenerImagenSolicitudPAM({id:lote.ids[1],imagen:imagen.id},'compras'),/no asociada/);assert.throws(()=>t.obtenerImagenSolicitudPAM({id,imagen:'archivo-ajeno'},'compras'),/no asociada/);
const publica=JSON.stringify(t.obtenerDatosTableroPAM('venta'));assert(!publica.includes('base64'));assert(!publica.includes('file-'));assert(!publica.includes('huella'));assert.equal(e.calls.length,externos,'Las imágenes no consultan Kommo');
const actual=lote.solicitudes[0];const editada=t.guardarSolicitudPAM({...basic(),lead_id:'3001',id,version:actual.version,item:'Pieza A corregida',imagenes:[imagen.id]},'compras');assert.equal(editada.solicitud.imagenes[0].id,imagen.id,'Compras conserva una imagen de Ventas ya asociada');
const archivo=e.archivos.values().next().value;archivo.trashed=true;assert.throws(()=>t.obtenerImagenSolicitudPAM(datos,'compras'),/retirada/);archivo.trashed=false;
console.log('Imágenes PAM: Drive privado, formato/tamaño, envío idempotente, producto por renglón, aislamiento por cliente/embudo, lectura de Compras, metadatos ligeros y cero Kommo: OK.');
module.exports={entornoImagenes,PNG};
