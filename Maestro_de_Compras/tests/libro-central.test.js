const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const folder=path.resolve(__dirname,'..'),props=new Map(),abiertos=[];
const filas={Solicitudes_Pedidos:[Array(19).fill(''),['TCK-123','ITEM-1','03/12/2026','Maracay','Elieska','Maracay','Cliente de prueba','PAGADO','6205 SKF','SKF','PRV-101','Rodamiento',0,0,0,3,'Alta','','PENDIENTE']],Historico_Pedidos:[Array(20).fill('')],Leyenda_Proveedores:[Array(8).fill(''),['Proveedor de prueba','PRV-101','Venezuela','1 día','2 días','2 días','Rodamientos','Contacto']],Comentarios_Tickets:[Array(6).fill(''),['C-1','TCK-123','03/12/2026','Kelvin','Administrador','Comentario de prueba']]};
const libro={getSheetByName:n=>filas[n]?{getLastRow:()=>filas[n].length,getDataRange:()=>({getValues:()=>filas[n]}),getRange:(fila,col,cantidad,ancho)=>({getValues:()=>filas[n].slice(fila-1,fila-1+cantidad).map(f=>f.slice(col-1,col-1+ancho))})}:null};
let fallo=null,nulo=false;
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)})},SpreadsheetApp:{getActiveSpreadsheet:()=>{throw Error('No se debe depender del contexto activo de una web app');},openById:id=>{abiertos.push(id);if(fallo)throw fallo;return nulo?null:libro;}},CacheService:{getScriptCache:()=>({get:()=>null,put(){}})},Logger:{log(){}},console});
for(const f of ['Código.gs','GestionCompras.gs'])vm.runInContext(fs.readFileSync(path.join(folder,f),'utf8'),ctx,{filename:f});
assert.equal(ctx.obtenerLibroCentral_(),libro);assert.equal(abiertos.at(-1),'1qzuGTk_Jvof6OTY2_WPiBjdpITWfeCibv0HNihKGCTA');
const res=ctx.comprasLeerActivas_({email:'prueba@example.com',puedeEditarProveedores:true});assert.equal(res.exito,true);assert.equal(res.activas.length,1);assert.equal(res.activas[0].ticket,'TCK-123');assert.equal(res.activas[0].cant,3);
assert.equal(ctx.obtenerProveedores_().proveedores[0].codigo,'PRV-101');assert.equal(ctx.comprasLeerComentarios_(1).comentarios[0].ticket,'TCK-123');
props.set('COMPRAS_SPREADSHEET_ID','libro_alternativo_configurado_123456');ctx.obtenerLibroCentral_();assert.equal(abiertos.at(-1),props.get('COMPRAS_SPREADSHEET_ID'),'La propiedad persistente tiene prioridad');
props.set('COMPRAS_SPREADSHEET_ID','TU_ID_AQUI');assert.throws(()=>ctx.obtenerLibroCentral_(),/COMPRAS_LIBRO_CONFIG/);props.delete('COMPRAS_SPREADSHEET_ID');
fallo=Error('Permiso denegado');assert.throws(()=>ctx.obtenerLibroCentral_(),/COMPRAS_LIBRO_ACCESO.*Permiso denegado/);assert.equal(ctx.obtenerProveedores_().exito,false,'No se presenta un error de acceso como lista vacía válida');
fallo=null;nulo=true;assert.throws(()=>ctx.obtenerLibroCentral_(),/COMPRAS_LIBRO_ACCESO/);
console.log('Compras: libro explícito sin contexto activo, pedidos/proveedores/comentarios reales simulados, propiedad persistente y errores de acceso/configuración: OK.');

module.exports={libro};
