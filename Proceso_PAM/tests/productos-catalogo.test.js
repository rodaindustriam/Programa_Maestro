const assert=require('node:assert/strict');
const {realEnvironment,basic,procure,publish,op}=require('./kommo-real.test.js');
function setup(matrix=false){
 const env=realEnvironment(),h=env.book.getSheetByName('Productos');
 h.rows=[Array(16).fill('CABECERA'),['6204 SKF','SKF',20,47,14,'','Rodamiento 6204',7,8,9,10,9,'','','PRV-001','NO'],['6206 SKF','SKF',30,62,16,'','Rodamiento 6206',4,5,6,15,12,'','','PRV-001','NO'],['6300 FAG','FAG',10,35,11,'','Rodamiento 6300',1,2,3,18,14,'','','PRV-002','NO']];h.formulas.clear();
 for(const c of [13,14])if(matrix)h.formulas.set('2:'+c,'=ARRAYFORMULA(IF('+(c===13?'K':'L')+'2:'+(c===13?'K':'L')+'="","",ROUND('+(c===13?'K':'L')+'2:'+(c===13?'K':'L')+'*1.22,2)))');else for(let r=2;r<=4;r++)h.formulas.set(r+':'+c,'=ROUND(RC[-2]*1.22,2)');
 env.ctx.activarPilotoRealPAM();const pedido=env.ctx.guardarSolicitudPAM({...basic(),lead_id:'3001'});let p=env.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===pedido.id);env.ctx.guardarProcuraPAM(procure(p));p=env.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===pedido.id);
 return {...env,p,h};
}
function payload(e,fila=3,codigo='6205 SKF'){
 const orden=e.ctx.obtenerOrdenProductosPAM();return {...publish(e.p),codigo_maestro:codigo,marca:'SKF',productos_fila:String(fila),productos_revision:orden.revision,productos_codigo:codigo,confirmar_ubicacion:'on'};
}
{
 const e=setup(),before=e.h.rows.slice(1).map(r=>r.slice());const d=payload(e),r=e.ctx.publicarPAMPrueba(d);assert.equal(r.publicado_productos,true);assert.equal(r.fila_productos,3);
 assert.deepEqual(e.h.rows.slice(1).map(r=>r[0]),['6204 SKF','6205 SKF','6206 SKF','6300 FAG']);
 assert.deepEqual(e.h.rows[2].slice(7,10),[0,0,0]);assert.equal(e.h.value(3,13),24.4);assert.equal(e.h.value(3,14),21.96);
 assert.deepEqual(e.h.rows[1],before[0]);assert.deepEqual(e.h.rows[3],before[1]);assert.deepEqual(e.h.rows[4],before[2]);
 const batches=e.sheetsAPI.batches;e.ctx.publicarPAMPrueba(d);assert.equal(e.sheetsAPI.batches,batches);assert.equal(e.sheetsAPI.metadata.length,1);
 const filasDespues=e.h.rows.length;assert.throws(()=>e.sheetsAPI.replay(),/METADATA_ID_ALREADY_EXISTS/);assert.equal(e.h.rows.length,filasDespues,'Repetir el lote completo tampoco duplica el producto');
 const p=e.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===e.p.id);assert.equal(p.publicado_productos,true);assert.equal(p.detal_bcv,24.4);
 assert.equal(e.ctx.moverLeadDisponibleKommoPAM({id:p.id,confirmar_disponibilidad:'on'}).exito,true);
}
{
 const e=setup(),d=payload(e);e.h.rows[1][0]='6204 CAMBIADO SKF';assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_POSICION/);assert.equal(e.sheetsAPI.batches,0);
 assert.throws(()=>e.ctx.publicarPAMPrueba(payload(e,3,'6206 SKF')),/CATALOGO_PENDIENTE/);assert.equal(e.sheetsAPI.batches,0);
 const sinConfirmar=payload(e);delete sinConfirmar.confirmar_ubicacion;assert.throws(()=>e.ctx.publicarPAMPrueba(sinConfirmar),/CATALOGO_CONFIRMACION/);
}
{
 const e=setup();e.sheetsAPI.loseReply();const d=payload(e);assert.equal(e.ctx.publicarPAMPrueba(d).exito,true);assert.equal(e.sheetsAPI.batches,1);assert.equal(e.h.rows.filter(r=>r[0]==='6205 SKF').length,1);
}
{
 const e=setup();e.sheetsAPI.failBefore();const d=payload(e);assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_PENDIENTE/);assert.equal(e.h.rows.length,4);
 assert.equal(e.ctx.publicarPAMPrueba(d).exito,true);assert.equal(e.h.rows.filter(r=>r[0]==='6205 SKF').length,1);
}
{
 const e=setup();e.sheetsAPI.failBefore();const d=payload(e);assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_PENDIENTE/);
 e.h.rows[1][0]='6203 SKF';assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_POSICION/);
 const orden=e.ctx.obtenerOrdenProductosPAM();const mover={operacion:d.operacion,productos_fila:'2',productos_revision:orden.revision,productos_codigo:'6205 SKF',confirmar_ubicacion:'on'};
 assert.equal(e.ctx.reubicarEnvioProductoPAM(mover).exito,true);assert.equal(e.h.rows[1][0],'6205 SKF');assert.equal(e.ctx.publicarPAMPrueba(d).exito,true);
}
{
 const e=setup(true);const d=payload(e,2);assert.equal(e.ctx.publicarPAMPrueba(d).exito,true);assert(/ARRAYFORMULA/.test(e.h.formulas.get('2:13')));assert.equal(e.h.formulas.has('3:13'),false);assert.equal(e.h.value(2,13),24.4);assert.equal(e.h.value(3,13),12.2);
}
{
 const e=setup(true);e.ctx.publicarPAMPrueba(payload(e,5,'6400 SKF'));assert(/ARRAYFORMULA/.test(e.h.formulas.get('2:13')));assert.equal(e.h.value(5,13),24.4);
}
{
 const e=setup();e.h.formulas.set('2:13','=ROUND(RC[-2]*1.4,2)');const result=e.ctx.publicarPAMPrueba(payload(e,3));assert.equal(e.h.value(result.fila_productos,13),28);
 assert.equal(e.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===e.p.id).detal_bcv,28,'Se usa el detal real de la posición, sin margen inventado');
}
{
 const e=setup();const d=payload(e);d.descripcion='=IMPORTXML("https://example.invalid","x")';e.ctx.publicarPAMPrueba(d);assert.equal(e.h.rows[2][6],d.descripcion);assert.equal(e.h.formulas.has('3:7'),false);
}

{
 const e=setup(),p=e.p,hoja=e.book.getSheetByName('PAM_Solicitudes'),actual=e.ctx.pamBuscar_(hoja,p.id),o=actual.objeto;
 o.ETAPA_PAM='DISPONIBLE';o.CODIGO_MAESTRO='6205 SKF';o.MARCA='SKF';o.PRECIO_MAYOR_BCV=20;o.PRECIO_MAYOR_DIV=18;o.DESCRIPCION='Rodamiento preparado anteriormente';
 hoja.getRange(actual.fila,1,1,e.ctx.PAM_COLUMNAS_.length).setValues([e.ctx.pamFilaObjeto_(o)]);
 const catalogo=e.book.getSheetByName('PAM_Catalogo_Fichas');catalogo.getRange(2,1,1,19).setValues([['6205 SKF','SKF','','','','','Rodamiento preparado anteriormente',0,0,0,20,18,24.4,21.96,'PRV-001','NO',p.id,'LEGACY-OPERACION','2026-12-01']]);
 e.p=e.ctx.obtenerDatosTableroPAM().lista.find(x=>x.id===p.id);const d=payload(e);assert.equal(e.ctx.publicarPAMPrueba(d).publicado_productos,true);
 const nuevo={...d,operacion:op(),version:e.p.version+1,codigo_maestro:'6207 SKF',productos_codigo:'6207 SKF'};assert.throws(()=>e.ctx.publicarPAMPrueba(nuevo),/CATALOGO_REGISTRADO/);assert.equal(e.sheetsAPI.metadata.length,1);
}
{
 const e=setup(),original=e.ctx.Sheets.Spreadsheets.Values.get;e.ctx.Sheets.Spreadsheets.Values.get=(...args)=>{const r=original(...args);for(const f of r.values)if(f[0]==='6205 SKF')f[12]='#REF!';return r;};
 const d=payload(e);assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_DETAL/);assert.equal(e.sheetsAPI.batches,1);e.ctx.Sheets.Spreadsheets.Values.get=original;e.ctx.publicarPAMPrueba(d);assert.equal(e.sheetsAPI.batches,1);
}
{
 const e=setup();for(let i=1;i<4;i++)e.h.rows[i][15]=false;for(let i=4;i<9;i++){e.h.rows[i]=Array(16).fill('');e.h.rows[i][15]=false;}
 assert.equal(e.ctx.obtenerOrdenProductosPAM().items.length,3,'Casillas vacías al final no se tratan como productos');
 e.ctx.publicarPAMPrueba(payload(e,5,'6400 SKF'));assert.equal(e.h.rows[4][15],false);
}
{
 const e=setup(),d=payload(e);e.ctx.Sheets=undefined;assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_SERVICIO/);assert.equal(e.h.rows.length,4);
}

{
 const e=setup();e.h.testSheetId=0;e.sheetsAPI.omitZero();e.sheetsAPI.stringIndices();
 const d=payload(e),buscar=e.ctx.pamBuscarProductoPublicado_;let simularBug=true;
 e.ctx.pamBuscarProductoPublicado_=(...args)=>{const p=buscar(...args);if(p&&simularBug)throw Error('CATALOGO_MARCADOR: Ubicación de publicación no válida.');return p;};
 assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_MARCADOR/);assert.equal(e.h.rows.filter(f=>f[0]==='6205 SKF').length,1);
 simularBug=false;const tablero=e.ctx.obtenerDatosTableroPAM(undefined,undefined,d.operacion),p=tablero.lista.find(p=>p.id===e.p.id);
 assert.equal(p.publicado_productos,true);assert.equal(p.producto_registrado,true);assert(!tablero.pendientes.some(p=>p.operacion===d.operacion));assert(tablero.confirmadas.includes(d.operacion));assert.equal(e.sheetsAPI.batches,1);
 assert.equal(e.ctx.moverLeadDisponibleKommoPAM({id:e.p.id,confirmar_disponibilidad:'on'}).exito,true);
}
{
 const e=setup(),hoja=e.book.getSheetByName('PAM_Catalogo_Fichas'),range=hoja.getRange.bind(hoja);hoja.getRange=(...args)=>{const r=range(...args);r.setValues=()=>{throw Error('No se puede introducir una fórmula en una matriz.');};return r;};
 const res=e.ctx.publicarPAMPrueba(payload(e));assert.equal(res.exito,true);assert(res.advertencia.includes('ficha auxiliar'));assert.equal(e.ctx.moverLeadDisponibleKommoPAM({id:e.p.id,confirmar_disponibilidad:'on'}).exito,true);assert.equal(e.sheetsAPI.batches,1);
}
{
 const e=setup(),hash=e.ctx.Utilities.computeDigest;let llamadas=0;e.ctx.Utilities.computeDigest=(...a)=>{llamadas++;return hash(...a);};
 e.ctx.pamOrdenProductos_(e.book);assert.equal(llamadas,1,'El índice completo requiere un hash, no un hash por producto');
}

{
 const e=setup(),d=payload(e);e.ctx.publicarPAMPrueba(d);
 const meta=e.sheetsAPI.metadata[0];assert.equal(e.ctx.pamFilaMarcador_(e.book,{metadataId:meta.metadataId,location:{}}).fila,3,'La ubicación incompleta se resuelve por ID');
 const api=e.ctx.Sheets.Spreadsheets.Values,original=api.batchGetByDataFilter;
 for(const range of ["'Otra hoja'!A3:P3","'Productos'!A3:P4","'Productos'!A1:P1"]){api.batchGetByDataFilter=()=>({valueRanges:[{valueRange:{range}}]});assert.throws(()=>e.ctx.pamFilaMarcador_(e.book,{metadataId:meta.metadataId,location:{}}),/CATALOGO_MARCADOR/);}
 api.batchGetByDataFilter=original;
}
{
 const e=setup(),api=e.ctx.Sheets.Spreadsheets.Values,get=api.get;api.get=(...a)=>{const res=get(...a);for(const f of res.values)if(f[0]==='6205 SKF')f.splice(12,4);return res;};
 assert.throws(()=>e.ctx.publicarPAMPrueba(payload(e)),/CATALOGO_PENDIENTE|CATALOGO_DETAL/);assert.equal(e.sheetsAPI.batches,1);
}
{
 const e=setup();e.h.rows[1][0]='6205 SKF';e.h.rows[1][10]=20;e.h.rows[1][11]=18;
 const res=e.ctx.publicarPAMPrueba(payload(e,2));assert.equal(res.exito,true);assert.equal(res.fila_productos,2);assert.equal(e.sheetsAPI.batches,0,'Un nombre idéntico se vincula sin insertar');
 assert.equal(e.ctx.moverLeadDisponibleKommoPAM({id:e.p.id,confirmar_disponibilidad:'on'}).exito,true);
}
{
 const e=setup(),d=payload(e);e.sheetsAPI.failBefore();assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_PENDIENTE/);
 // Fila insertada por otra vía o metadata perdida: el nombre exacto y sus datos permiten reconciliar.
 e.h.rows[1][0]='6205 SKF';e.h.rows[1][10]=20;e.h.rows[1][11]=18;
 const res=e.ctx.recuperarRegistroProductoPAM(d.operacion);assert.equal(res.confirmado,true);assert.equal(e.h.rows.filter(r=>r[0]==='6205 SKF').length,1);assert.equal(e.sheetsAPI.metadata.length,0);
}
{
 const e=setup();e.h.rows[1][0]='6205 SKF';e.h.rows[2][0]='6205 SKF';assert.throws(()=>e.ctx.publicarPAMPrueba(payload(e)),/CATALOGO_DUPLICADO/);assert.equal(e.sheetsAPI.batches,0);
}
{
 const e=setup(),d=payload(e);e.sheetsAPI.failBefore();assert.throws(()=>e.ctx.publicarPAMPrueba(d),/CATALOGO_PENDIENTE/);
 e.h.rows[1][0]='6205 SKF';e.h.rows[1][10]=20;e.h.rows[1][11]=18;
 e.ctx.pamBuscarProductoPublicado_=()=>{throw Error('CATALOGO_MARCADOR: Ubicación de publicación no válida.');};
 assert.equal(e.ctx.recuperarRegistroProductoPAM(d.operacion).confirmado,true);assert.equal(e.h.rows.length,4);
}
{
 const e=setup(),original=e.ctx.pamKommoAPIReal_;let llamadas=0;e.ctx.pamKommoAPIReal_=(...a)=>{llamadas++;return original(...a);};
 e.ctx.obtenerClienteKommoPAM('3001');const antes=llamadas;e.ctx.obtenerClienteKommoPAM('3001');assert.equal(llamadas,antes,'La consulta de contacto reutiliza caché autorizada');
 e.ctx.guardarSolicitudPAM({...basic(),lead_id:'3001',item:'Otra pieza'});assert.equal(llamadas,antes,'Guardar valida el cliente local autorizado sin HTTP a Kommo');
}
console.log('Productos: inserción, fórmulas, protección de duplicados, recuperación de CATALOGO_MARCADOR, ubicación incompleta, confirmación auxiliar y un único hash: OK.');
