const assert=require('node:assert/strict');
const {realEnvironment,basic}=require('./kommo-real.test.js');
function preparar(){
 const e=realEnvironment(),t=e.ctx,fetch=t.UrlFetchApp.fetch;
 e.leads[0].created_at=Date.parse('2026-11-20T02:30:00Z')/1000;
 e.leads[0].updated_at=Date.parse('2026-12-09T12:00:00Z')/1000;
 e.leads[0].custom_fields_values=[{field_name:'ESTADO DEL PAÍS',values:[{value:'Aragua'}]}];
 t.UrlFetchApp.fetch=(url,opts)=>{const r=fetch(url,opts),data=JSON.parse(r.getContentText());if(url.includes('/contacts/'))data.custom_fields_values.push({field_name:'Estado / Provincia',values:[{value:'Carabobo'}]});if(url.includes('/companies/'))data.custom_fields_values=[{field_name:'Estado',values:[{value:'Lara'}]}];return {...r,getContentText:()=>JSON.stringify(data)};};
 t.activarPilotoRealPAM();return e;
}
const e=preparar(),t=e.ctx;
const lead=t.obtenerClienteKommoPAM('3001');assert.equal(lead.estado_geografico,'Aragua','El estado del lead tiene prioridad sobre el contacto');assert.equal(lead.fecha_creacion_lead,'2026-11-20T02:30:00.000Z');assert.equal(lead.telefono,'+584141234567');assert.equal(t.obtenerClienteKommoPAM('3002').estado_geografico,'Carabobo','El contacto tiene prioridad sobre la empresa');
assert.equal(t.pamKommoEstadoGeografico_({custom_fields_values:[{field_name:'Estado del pedido',values:[{value:'PENDIENTE'}]}]}),'','No confundir etapa con geografía');
t.PropertiesService.getScriptProperties().setProperty('PAM_KOMMO_CAMPO_ESTADO_ID','901');assert.equal(t.pamKommoEstadoGeografico_({custom_fields_values:[{field_id:901,field_name:'Zona especial',values:[{value:'Zulia'}]}]}),'Zulia');t.PropertiesService.getScriptProperties().deleteProperty('PAM_KOMMO_CAMPO_ESTADO_ID');
for(const v of [null,undefined,'incorrecta',0,-1,Infinity])assert.equal(t.pamKommoFechaISO_(v),'');
const guardado=t.guardarSolicitudPAM({...basic(),lead_id:'3001'}),tablero=t.obtenerDatosTableroPAM(),conPieza=tablero.lista.find(p=>p.id===guardado.id);assert.equal(conPieza.estado_geografico,'Aragua');assert.equal(conPieza.fecha_creacion_lead,lead.fecha_creacion_lead);const ventas=t.pamComercial_(conPieza);assert.equal(ventas.estado_geografico,'Aragua');assert.equal(ventas.fecha_actualizacion_lead,lead.fecha_actualizacion_lead);assert(!('costo' in ventas));
const snapshot=t.pamSnapshotClientes_(),lease=t.pamLeaseSync_('MIGRACION_PRUEBA');snapshot.lista.forEach(c=>{delete c._fichaVersion;delete c._estadoContacto;delete c._estadoEmpresa;delete c.estado_geografico;});t.pamGuardarSnapshot_(snapshot.lista,snapshot.meta.fecha,Date.now(),lease);t.pamFinLeaseSync_(lease);
const antes=e.calls.length;t.sincronizarClientesKommoPAM();const nuevas=e.calls.slice(antes);assert(!nuevas.some(c=>/contacts\/4001$/.test(c.url)),'Con estado en el lead y teléfono ya guardado no se repite la ficha');assert(nuevas.some(c=>/contacts\/4002$/.test(c.url)),'Se completa una vez el estado de las fichas anteriores');
const llamadas=e.calls.length;t.sincronizarClientesKommoPAM();assert(!e.calls.slice(llamadas).some(c=>/\/(contacts|companies)\//.test(c.url)),'No descargar las mismas fichas en cada sincronización');
const final=e.calls.length;for(let i=0;i<3;i++)t.obtenerDatosTableroPAM();assert.equal(e.calls.length,final,'Mostrar tarjetas no consulta Kommo');
console.log('Tarjetas PAM: fechas reales, geografía sin etapas, prioridad lead/contacto/empresa, campos de Ventas, migración única y cero HTTP al leer: OK.');
module.exports={preparar};
