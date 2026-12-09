// Conexión real de Proceso PAM. Identidad y permisos en SeguridadPAM.gs.
// No publica ni modifica Productos: la ficha PAM sigue separada del catálogo de Ventas.
function pamKommoExigirReal_(perfil) {
  if (!pamModoReal_()) throw new Error('KOMMO_MODO: El piloto real no está activado.');
  if(!perfil || !perfil.real)pamKommoExigirPropietario_();
  var config = pamKommoConfiguracion_(), mapa = pamKommoMapa_();
  if (config.base !== mapa.url) throw new Error('KOMMO_CUENTA: El dominio no coincide con el mapa validado.');
  return config;
}

function pamKommoCuentaReal_(perfil) {
  var config = pamKommoExigirReal_(perfil);
  var cuenta = pamKommoLeer_(config, 'cuenta');
  if (pamKommoId_(cuenta.id) !== pamKommoMapa_().cuenta_id || cuenta.subdomain !== config.subdominio) {
    throw new Error('KOMMO_CUENTA: La cuenta no coincide con el mapa de Rodaindustria.');
  }
  return config;
}

function pamKommoAPIReal_(config, tipo, id, parametros, estadoDestino) {
  var ruta, opciones = {method:'get',headers:{Authorization:'Bearer '+config.token,Accept:'application/hal+json'},
    followRedirects:false,validateHttpsCertificates:true,muteHttpExceptions:true};
  if (tipo === 'lista') ruta = '/api/v4/leads';
  else if (tipo === 'lead' || tipo === 'mover') ruta = '/api/v4/leads/' + pamKommoId_(id);
  else if (tipo === 'contacto') ruta = '/api/v4/contacts/' + pamKommoId_(id);
  else if (tipo === 'empresa') ruta = '/api/v4/companies/' + pamKommoId_(id);
  else throw new Error('KOMMO_RUTA: Ruta no permitida.');
  if (tipo === 'mover') {
    var valido = pamKommoMapa_().embudos.some(function(e){return e.etapas.disponible === String(estadoDestino);});
    if (!valido) throw new Error('KOMMO_ETAPA: Destino no permitido.');
    opciones.method='patch';opciones.contentType='application/json';
    opciones.payload=JSON.stringify({status_id:Number(estadoDestino)});
  }
  var query=Object.keys(parametros || {}).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(parametros[k]);}).join('&');
  Utilities.sleep(200);
  var respuesta;
  try { respuesta=UrlFetchApp.fetch(config.base+ruta+(query?'?'+query:''),opciones); }
  catch(error){throw pamKommoErrorTransporte_(error);}
  var status=respuesta.getResponseCode();
  if(status===204 && tipo==='lista')return {_embedded:{leads:[]}};
  if(status===401)throw new Error('KOMMO_401: Revisa el token de la integración.');
  if(status===403)throw new Error('KOMMO_403: Kommo denegó la operación.');
  if(status===429)throw new Error('KOMMO_429: Espera antes de actualizar de nuevo.');
  if(status===404)throw new Error('KOMMO_404: El registro no existe o ya no está accesible.');
  if(status!==200)throw new Error('KOMMO_HTTP_'+status+': No se completó la operación.');
  var datos;try{datos=JSON.parse(respuesta.getContentText());}catch(error){throw new Error('KOMMO_RESPUESTA: Respuesta JSON no válida.');}
  if(!datos || typeof datos!=='object' || Array.isArray(datos))throw new Error('KOMMO_RESPUESTA: Respuesta no válida.');
  if(tipo==='lead' && pamKommoId_(datos.id)!==String(id))throw new Error('KOMMO_RESPUESTA: La respuesta no coincide con el lead solicitado.');
  return datos;
}

function pamKommoContextoLead_(lead) {
  var mapa=pamKommoMapa_(), embudo=mapa.embudos.find(function(e){return e.pipeline_id===String(lead.pipeline_id);});
  if(!embudo || (lead.account_id && String(lead.account_id)!==mapa.cuenta_id))throw new Error('KOMMO_EMBUDO: El lead no pertenece al circuito PAM autorizado.');
  var etapa=Object.keys(embudo.etapas).find(function(k){return embudo.etapas[k]===String(lead.status_id);});
  if(!etapa)throw new Error('KOMMO_ETAPA: El lead ya no está en PAM, PAM VIP, Procesando o Ya disponible.');
  return {embudo:embudo,etapa:etapa};
}

// Leer únicamente los campos incluidos en la respuesta actual; nunca consultar por tarjeta.
function pamKommoFechaISO_(valor){var n=Number(valor);return isFinite(n)&&n>0&&n<8640000000000?new Date(n*1000).toISOString():'';}
function pamKommoEstadoGeografico_(ficha){
  var id=PropertiesService.getScriptProperties().getProperty('PAM_KOMMO_CAMPO_ESTADO_ID')||'';
  var campos=ficha&&ficha.custom_fields_values||[], campo=campos.find(function(f){return id&&String(f.field_id)===id;});
  if(!campo)campo=campos.find(function(f){var nombre=String(f.field_name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();return ['estado','estado del pais','estado de residencia','estado provincia','provincia estado','estado geografico','estado del cliente','provincia','departamento'].indexOf(nombre)>=0||['STATE','REGION'].indexOf(f.field_code)>=0;});
  return campo?(campo.values||[]).map(function(v){return typeof v.value==='string'||typeof v.value==='number'?String(v.value).trim():'';}).filter(Boolean).join(', ').slice(0,200):'';
}

function pamKommoLeadPublico_(lead) {
  var contexto=pamKommoContextoLead_(lead), e=contexto.embudo;
  return {lead_id:pamKommoId_(lead.id),nombre_lead:String(lead.name || ''),cliente:String(lead.name || 'Lead '+lead.id),
    fecha_creacion_lead:pamKommoFechaISO_(lead.created_at),fecha_actualizacion_lead:pamKommoFechaISO_(lead.updated_at),estado_geografico:pamKommoEstadoGeografico_(lead),
    pipeline_id:e.pipeline_id,asesora:e.nombre,embudo_origen:e.nombre,responsable_kommo_id:String(lead.responsible_user_id || ''),
    estado_kommo_id:String(lead.status_id),prioridad:contexto.etapa==='pam_vip'?'VIP':'NORMAL',
    estado_cliente:{pam:'PAM',pam_vip:'PAM VIP',procesando:'Procesando',disponible:'Ya disponible'}[contexto.etapa],
    drd_etapa:contexto.etapa==='disponible'?'YA_DISPONIBLE':contexto.etapa==='procesando'?'PROCESANDO':'PAM',
    kommo_estado:contexto.etapa==='disponible'?'KOMMO_DISPONIBLE':'KOMMO_'+contexto.etapa.toUpperCase()};
}

function pamKommoListadoLeads_(perfil,incluirVinculos) {
  var config=pamKommoCuentaReal_(perfil), resultado=[], vistos={};
  pamKommoMapa_().embudos.filter(function(e){return !perfil || perfil.interno || e.pipeline_id===perfil.embudo_id;}).forEach(function(embudo){
    ['pam','pam_vip','procesando','disponible'].filter(function(k){return !perfil || perfil.interno || k!=='procesando';}).forEach(function(clave){
      for(var pagina=1;pagina<=10;pagina++){
        var query={'with':'contacts','limit':250,'page':pagina,'filter[statuses][0][pipeline_id]':embudo.pipeline_id,'filter[statuses][0][status_id]':embudo.etapas[clave]};
        var res=pamKommoAPIReal_(config,'lista',null,query), lista=res._embedded && res._embedded.leads;
        if(!Array.isArray(lista))throw new Error('KOMMO_RESPUESTA: Falta la lista de leads.');
        var nuevos=0;
        lista.forEach(function(lead){
          if(String(lead.pipeline_id)!==embudo.pipeline_id || String(lead.status_id)!==embudo.etapas[clave])throw new Error('KOMMO_FILTRO: La respuesta no respeta el embudo y la etapa solicitados.');
          var id=pamKommoId_(lead.id);if(vistos[id])return;vistos[id]=true;nuevos++;var publico=pamKommoLeadPublico_(lead);if(incluirVinculos){var contactos=lead._embedded&&lead._embedded.contacts||[],contacto=contactos.find(function(c){return c.is_main;})||(contactos.length===1?contactos[0]:null),empresas=lead._embedded&&lead._embedded.companies||[];publico._contacto=contacto?String(contacto.id):'';publico._empresa=empresas.length===1?String(empresas[0].id):'';publico.contacto_id=publico._contacto;publico.telefono='';}resultado.push(publico);
        });
        if(!(res._links && res._links.next))break;
        if(!nuevos || pagina===10)throw new Error('KOMMO_PAGINACION: No se pudo obtener la lista completa. Se conserva la vista anterior.');
      }
    });
  });
  return resultado;
}

function obtenerClienteKommoPAM(leadId, token) {
 return pamClienteLocal_(leadId,pamPerfilDemo_(token));
}
function pamKommoObtenerCliente_(leadId,perfil,forzar) {
  var config=pamKommoCuentaReal_(perfil),clave='PAM_CLIENTE_V1:'+String(perfil.email||perfil.embudo_id||'propietario')+':'+pamKommoId_(leadId),cache;
  try{cache=CacheService.getScriptCache();var previo=!forzar && cache.get(clave);if(previo){var guardado=JSON.parse(previo);if(perfil.interno || (guardado.pipeline_id===perfil.embudo_id && guardado.drd_etapa!=='PROCESANDO'))return guardado;}}catch(e){}
  var lead=pamKommoAPIReal_(config,'lead',leadId,{with:'contacts'}), publico=pamKommoLeadPublico_(lead);
  if(!perfil.interno && (!perfil.embudo_id || publico.pipeline_id!==perfil.embudo_id || publico.drd_etapa==='PROCESANDO'))throw new Error('ACCESO_DENEGADO: Cliente no accesible para tu embudo.');
  var contactos=lead._embedded && lead._embedded.contacts || [];
  var contacto=contactos.find(function(c){return c.is_main;}) || (contactos.length===1?contactos[0]:null);
  publico.contacto_id='';publico.contacto_nombre='';publico.telefono='';
  if(contacto){
    var ficha=pamKommoAPIReal_(config,'contacto',contacto.id);
    if((ficha.account_id && String(ficha.account_id)!==pamKommoMapa_().cuenta_id) || pamKommoId_(ficha.id)!==String(contacto.id))throw new Error('KOMMO_CONTACTO: Contacto no coincidente.');
    publico.contacto_id=String(ficha.id);publico.contacto_nombre=String(ficha.name || '');publico.cliente=publico.contacto_nombre || publico.cliente;
    var campo=(ficha.custom_fields_values || []).find(function(f){return f.field_code==='PHONE';});
    publico.telefono=String(campo && campo.values && campo.values[0] && campo.values[0].value || '');
    publico.estado_geografico=publico.estado_geografico||pamKommoEstadoGeografico_(ficha);
  }
  var empresas=lead._embedded && lead._embedded.companies || [];
  if(empresas.length===1){
    var empresa=pamKommoAPIReal_(config,'empresa',empresas[0].id);
    if((empresa.account_id && String(empresa.account_id)!==pamKommoMapa_().cuenta_id) || pamKommoId_(empresa.id)!==String(empresas[0].id))throw new Error('KOMMO_EMPRESA: Empresa no coincidente.');
    publico.cliente=String(empresa.name || publico.cliente);
    publico.estado_geografico=publico.estado_geografico||pamKommoEstadoGeografico_(empresa);
  }
  try{if(cache)cache.put(clave,JSON.stringify(publico),90);}catch(e){}
  return publico;
}

function pamKommoCompletarSolicitud_(objeto,datos,perfil,contexto) {
  var id=pamKommoId_(datos.lead_id);
  if(objeto.ID_LEAD_KOMMO && String(objeto.ID_LEAD_KOMMO)!==id)throw new Error('KOMMO_LEAD: No se puede cambiar el cliente de una solicitud existente.');
  // Reutilizar la lectura verificada sólo dentro del mismo envío, nunca desde el navegador.
  var clientes=contexto?(contexto.clientes||(contexto.clientes=Object.create(null))):Object.create(null);
  var cliente=clientes[id];if(!cliente){cliente=pamClienteLocal_(id,perfil);clientes[id]=cliente;}
  if(cliente.drd_etapa==='YA_DISPONIBLE')throw new Error('KOMMO_ETAPA: El lead ya está disponible. Revisa su etapa antes de agregar artículos.');
  objeto.ID_LEAD_KOMMO=cliente.lead_id;objeto.PIPELINE_ID=cliente.pipeline_id;
  objeto.CLIENTE=pamRequerido_(cliente.cliente,'cliente de Kommo',200);
  objeto.TELEFONO=pamTexto_(cliente.telefono,50);objeto.ULTIMOS_4=objeto.TELEFONO.replace(/[^0-9]/g,'').slice(-4);
  objeto.ASESORA=cliente.asesora;objeto.EMBUDO_ORIGEN=cliente.embudo_origen;objeto.PRIORIDAD=cliente.prioridad;
  objeto.RESPONSABLE_KOMMO_ID=cliente.responsable_kommo_id;objeto.CONTACTO_ID=cliente.contacto_id;
  objeto.ESTADO_KOMMO_ID=cliente.estado_kommo_id;objeto.ORIGEN='KOMMO';objeto.KOMMO_ESTADO=cliente.kommo_estado;
}

function pamKommoCombinarTablero_(lista,leads,pasesLocales) {
  var mapa={};leads.forEach(function(l){mapa[l.lead_id]=l;});
  var ultimosPases={},hojaPases=pasesLocales?null:pamLibro_().getSheetByName('PAM_Kommo_Pases');
  if(pasesLocales||hojaPases)(pasesLocales||pamFilas_(hojaPases,8)).forEach(function(f){ultimosPases[String(f[1])]=f[5];});
  var presentes={};
  var registros=lista.filter(function(p){return p.origen==='KOMMO';}).map(function(p){
    presentes[p.lead_id]=true;p.pase_pendiente=ultimosPases[p.lead_id]==='PENDIENTE';var live=mapa[p.lead_id];
    if(live){['cliente','telefono','contacto_nombre','contacto_id','fecha_creacion_lead','fecha_actualizacion_lead','estado_geografico'].forEach(function(k){if(live[k]!==undefined)p[k]=live[k];});p.estado_cliente=live.estado_cliente;p.kommo_estado=live.kommo_estado;p.estado_kommo_id=live.estado_kommo_id;
      p.drd_etapa=live.drd_etapa==='PAM' && ['PROCESANDO','YA_DISPONIBLE'].indexOf(p.drd_etapa)>=0?p.drd_etapa:live.drd_etapa;
      p.fuera_circuito=p.pipeline_id!==live.pipeline_id;
    }else{p.fuera_circuito=true;p.estado_cliente='Fuera del circuito PAM; actualizar en Kommo';}
    return p;
  });
  leads.forEach(function(l){if(!presentes[l.lead_id])registros.push(Object.assign({},l,{id:'KOMMO-'+l.lead_id,origen:'KOMMO',sin_articulos:true,item:'',cant:0,etapa:'POR_UBICAR',version:0}));});
  return registros;
}

function pamKommoHojaPases_(libro) {
  var nombre='PAM_Kommo_Pases',cab=['CLAVE','ID_LEAD','PIPELINE_ID','DESDE','HACIA','ESTADO','FECHA','AUTOR'];
  var hoja=libro.getSheetByName(nombre);
  if(!hoja){hoja=libro.insertSheet(nombre);hoja.getRange(1,1,1,cab.length).setValues([cab]);hoja.setFrozenRows(1);}
  if(JSON.stringify(hoja.getRange(1,1,1,cab.length).getValues()[0])!==JSON.stringify(cab))throw new Error('KOMMO_HOJA: Encabezados inesperados en PAM_Kommo_Pases.');
  return hoja;
}

function moverLeadDisponibleKommoPAM(datos,token) {
  var perfil=pamExigirDemo_(token,'data');
  var config=pamKommoCuentaReal_(perfil);datos=datos || {};
  if(datos.confirmar_disponibilidad!=='on')throw new Error('KOMMO_CONFIRMACION: Confirma que todos los artículos del cliente están resueltos y disponibles para cotizar.');
  return pamConBloqueo_(function(){
    var revisionBase=pamRevisionPAM_(),libro=pamLibro_(),hojas=pamPreparar_(libro),principal=pamBuscar_(hojas.solicitudes,pamTexto_(datos.id,100));
    if(!principal || principal.objeto.ORIGEN!=='KOMMO')throw new Error('KOMMO_SOLICITUD: Selecciona una solicitud real de Kommo.');
    var pendientesIniciales=pamFilas_(hojas.operaciones,8);var objetivos=pamFilas_(hojas.solicitudes,PAM_COLUMNAS_.length).filter(function(f){return String(f[1])===String(principal.objeto.ID_LEAD_KOMMO);}).map(function(f){return f[0];});pamRecuperarRegistradas_(hojas,perfil,pendientesIniciales,objetivos);principal=pamBuscar_(hojas.solicitudes,pamTexto_(datos.id,100));
    var o=principal.objeto,registros=pamFilas_(hojas.solicitudes,PAM_COLUMNAS_.length).map(function(f,i){return {fila:i+2,objeto:pamObjeto_(f)};})
      .filter(function(r){return r.objeto.ORIGEN==='KOMMO' && String(r.objeto.ID_LEAD_KOMMO)===String(o.ID_LEAD_KOMMO);});
    var catalogo=pamFilas_(hojas.catalogo,19),pendientes=pamFilas_(hojas.operaciones,8);
    registros.forEach(function(r){
      if(String(r.objeto.PIPELINE_ID)!==String(o.PIPELINE_ID) || r.objeto.ETAPA_PAM!=='DISPONIBLE')throw new Error('KOMMO_PRODUCTOS: El lead tiene artículos pendientes o registros de otro embudo.');
      if(!pendientes.some(function(p){if(p[2]!==r.objeto.ID_PAM || p[4]!=='CONFIRMADO')return false;return !!JSON.parse(p[6]||'{}').publicado_productos;}) && !catalogo.some(function(f){return String(f[16])===r.objeto.ID_PAM && String(pamLeerCelda_(f[0]))===String(r.objeto.CODIGO_MAESTRO);}))throw new Error('KOMMO_PRODUCTOS: Falta la ficha preparada de un artículo.');
      if(pendientes.some(function(p){return p[2]===r.objeto.ID_PAM && p[4]==='PENDIENTE';}))throw new Error('KOMMO_PENDIENTE: Confirma primero los envíos pendientes del cliente.');
    });
    // La ficha PAM no equivale a publicación en Ventas: comprobar el catálogo real sin modificarlo.
    var productos=libro.getSheetByName('Productos');
    var codigos=productos && productos.getLastRow()>1?productos.getRange(2,1,productos.getLastRow()-1,1).getValues().map(function(f){return String(pamLeerCelda_(f[0])).trim().toUpperCase();}):[];
    registros.forEach(function(r){if(codigos.indexOf(String(r.objeto.CODIGO_MAESTRO).trim().toUpperCase())<0)throw new Error('KOMMO_CATALOGO: El artículo '+r.objeto.CODIGO_MAESTRO+' todavía no aparece en Productos de Ventas. Data debe publicarlo antes del pase.');});
    var lead=pamKommoAPIReal_(config,'lead',o.ID_LEAD_KOMMO,{with:'contacts'}),ctx=pamKommoContextoLead_(lead);
    if(ctx.embudo.pipeline_id!==String(o.PIPELINE_ID))throw new Error('KOMMO_EMBUDO: El lead cambió de embudo. Actualiza y revisa su asignación.');
    var clave='PASE-'+o.ID_LEAD_KOMMO+'-'+registros.map(function(r){return r.objeto.ID_PAM;}).sort().join('-');
    var hoja=pamKommoHojaPases_(libro),pases=pamFilas_(hoja,8),indice=pases.findIndex(function(p){return p[0]===clave;});
    if(indice>=0 && pases[indice][5]==='CONFIRMADO' && ctx.etapa!=='disponible')throw new Error('KOMMO_PASE_PREVIO: Ese conjunto de artículos ya tuvo un pase confirmado. El lead cambió después; revisa su nueva gestión.');
    var fila=indice>=0?indice+2:hoja.getLastRow()+1;
    if(indice<0)hoja.getRange(fila,1,1,8).setValues([[clave,String(lead.id),ctx.embudo.pipeline_id,String(lead.status_id),ctx.embudo.etapas.disponible,'PENDIENTE',new Date().toISOString(),pamCelda_(perfil.email || Session.getActiveUser().getEmail())]]);
    pamMarcarCambio_();SpreadsheetApp.flush();
    if(ctx.etapa!=='disponible'){
      var errorPatch=null;
      try{pamKommoAPIReal_(config,'mover',lead.id,null,ctx.embudo.etapas.disponible);}catch(error){errorPatch=error;}
      // Una respuesta perdida no provoca otro PATCH: primero reconciliar mediante lectura.
      var actual;
      try{actual=pamKommoAPIReal_(config,'lead',lead.id,{with:'contacts'});}catch(error){throw new Error('KOMMO_PASE_PENDIENTE: No se pudo confirmar el resultado. Actualiza y vuelve a pulsar el pase para reconciliarlo.');}
      if(String(actual.pipeline_id)!==ctx.embudo.pipeline_id || String(actual.status_id)!==ctx.embudo.etapas.disponible){
        if(errorPatch)throw errorPatch;
        throw new Error('KOMMO_PASE_PENDIENTE: Kommo no confirmó el destino esperado. Revisa el lead antes de reintentar.');
      }
    }
    registros.forEach(function(r){if(r.objeto.KOMMO_ESTADO==='KOMMO_DISPONIBLE')return;r.objeto.KOMMO_ESTADO='KOMMO_DISPONIBLE';r.objeto.ESTADO_KOMMO_ID=ctx.embudo.etapas.disponible;r.objeto.VERSION++;r.objeto.FECHA_ACTUALIZACION=new Date().toISOString();hojas.solicitudes.getRange(r.fila,1,1,PAM_COLUMNAS_.length).setValues([pamFilaObjeto_(r.objeto)]);});
    hoja.getRange(fila,6,1,2).setValues([['CONFIRMADO',new Date().toISOString()]]);SpreadsheetApp.flush();
    var aviso='';try{pamClienteDisponibleLocal_(lead.id,ctx.embudo.etapas.disponible);}catch(error){aviso='Pase confirmado en Kommo. La copia de clientes se actualizará al sincronizar.';}pamMarcarCambio_();
    return {exito:true,revision_base:revisionBase,revision:pamRevisionPAM_(),advertencia:aviso,id:o.ID_PAM,lead_id:String(lead.id),simulado:false,productos:registros.length,versiones:registros.map(function(r){return {id:r.objeto.ID_PAM,version:r.objeto.VERSION};})};
  });
}

function activarPilotoRealPAM() {
  pamKommoExigirPropietario_();
  validarMapeoKommoPAM();
  PropertiesService.getScriptProperties().setProperty('PAM_KOMMO_REAL','SI');
  console.log('Piloto real activado para la cuenta propietaria. Mantén la implementación Solo yo y publica una nueva versión para cargar la interfaz. No se movió ningún lead.');
  return {exito:true,modo:'KOMMO_REAL'};
}

function desactivarPilotoRealPAM() {
  pamKommoExigirPropietario_();
  if(typeof pamEquipoActivo_==='function' && pamEquipoActivo_())throw new Error('Primero restringe la implementación a Solo yo y desactiva PAM_EQUIPO_ACTIVO.');
  PropertiesService.getScriptProperties().deleteProperty('PAM_KOMMO_REAL');
  console.log('Piloto real desactivado. Los registros existentes se conservan.');
}
