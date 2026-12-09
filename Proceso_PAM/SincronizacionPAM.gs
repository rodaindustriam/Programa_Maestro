// INICIO DEL ARCHIVO SINCRONIZACION PAM
// Kommo se sincroniza fuera de las escrituras de PAM. No guardar tokens en esta hoja.
var PAM_SYNC_HOJA_='PAM_Kommo_Clientes';
var PAM_SYNC_META_='PAM_KOMMO_SNAPSHOT_V1';
var PAM_SYNC_INTERVALO_MS_=2*60*60*1000;
function pamRevisionPAM_(){return PropertiesService.getScriptProperties().getProperty('PAM_REVISION_DATOS')||'inicial';}
function pamInvalidarSondeo_(){try{CacheService.getScriptCache().remove('pam:resumen-sondeo:v1');}catch(e){}}
function pamMarcarCambio_(){PropertiesService.getScriptProperties().setProperty('PAM_REVISION_DATOS',Utilities.getUuid());pamInvalidarSondeo_();}
function pamOrigenSnapshot_(){var c=pamKommoConfiguracion_(),m=pamKommoMapa_();if(c.base!==m.url)throw new Error('KOMMO_CUENTA: Dominio distinto del mapa.');return (PropertiesService.getScriptProperties().getProperty('PAM_SPREADSHEET_ID')||PAM_LIBRO_ID_)+':'+m.cuenta_id+':'+c.base+':'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(m.embudos)));}
function pamMetaClientes_(){var raw=PropertiesService.getScriptProperties().getProperty(PAM_SYNC_META_),m=raw?JSON.parse(raw):null;return m&&m.origen===pamOrigenSnapshot_()?m:null;}
function pamCacheLista_(clave,datos){try{var cache=CacheService.getScriptCache();if(datos===undefined){var n=Number(cache.get(clave+':n'));if(!n)return null;var s='';for(var i=0;i<n;i++){var parte=cache.get(clave+':'+i);if(parte===null||parte===undefined)return null;s+=parte;}return JSON.parse(s);}var json=JSON.stringify(datos),partes={};for(var j=0;j<json.length;j+=18000)partes[clave+':'+j/18000]=json.slice(j,j+18000);if(cache.putAll)cache.putAll(partes,3600);else Object.keys(partes).forEach(function(k){cache.put(k,partes[k],3600);});cache.put(clave+':n',String(Math.ceil(json.length/18000)),3600);}catch(e){}return null;}
function pamSnapshotClientes_(){
 var meta=pamMetaClientes_();if(!meta)return {meta:null,lista:[]};var clave='pam:clientes:'+meta.revision,lista=pamCacheLista_(clave);
 if(!lista){var h=pamLibro_().getSheetByName(PAM_SYNC_HOJA_);if(!h)throw new Error('PAM_SYNC: Falta el respaldo local de clientes. Pulsa Sincronizar con Kommo.');var filas=meta.total?h.getRange(2,1,meta.total,3).getValues():[];
  if(filas.some(function(f){return f[2]!==meta.generacion;}))throw new Error('PAM_SYNC_OCUPADA: Se está publicando la sincronización. Se conservan los datos visibles.');lista=filas.map(function(f){return JSON.parse(f[1]);});pamCacheLista_(clave,lista);
 }return {meta:meta,lista:lista};
}
function pamClientePublicoLocal_(c){var r={};Object.keys(c).forEach(function(k){if(k.charAt(0)!=='_')r[k]=c[k];});return r;}
function pamClientesPermitidos_(perfil,lista){return lista.filter(function(c){return perfil.interno||(perfil.embudo_id&&c.pipeline_id===perfil.embudo_id&&c.drd_etapa!=='PROCESANDO');}).map(pamClientePublicoLocal_);}
function pamClienteLocal_(id,perfil){var c=pamSnapshotClientes_().lista.find(function(x){return x.lead_id===String(id);});if(!c)throw new Error('PAM_CLIENTE_LOCAL: El cliente no está sincronizado. Pulsa Sincronizar con Kommo.');if(!perfil.interno&&(!perfil.embudo_id||c.pipeline_id!==perfil.embudo_id||c.drd_etapa==='PROCESANDO'))throw new Error('ACCESO_DENEGADO: Cliente de otro embudo o en procesamiento.');return pamClientePublicoLocal_(c);}
function pamEstadoSincronizacion_(){var m=pamMetaClientes_(),p=PropertiesService.getScriptProperties();return {fecha:m?m.fecha:null,requiere:!m,atrasada:!!(m&&Date.now()-new Date(m.fecha).getTime()>PAM_SYNC_INTERVALO_MS_+600000),contactosPendientes:m?m.pendientes:0,error:p.getProperty('PAM_SYNC_ERROR')||'',horaria:p.getProperty('PAM_SYNC_HORARIA')==='SI',intervaloHoras:2};}
function pamLeaseSync_(tipo){return pamConBloqueo_(function(){var p=PropertiesService.getScriptProperties(),raw=p.getProperty('PAM_SYNC_LEASE'),v=raw&&JSON.parse(raw);if(v&&v.vence>Date.now())return null;var l={id:Utilities.getUuid(),tipo:tipo,vence:Date.now()+300000};p.setProperty('PAM_SYNC_LEASE',JSON.stringify(l));return l;});}
function pamFinLeaseSync_(lease,error){pamConBloqueo_(function(){var p=PropertiesService.getScriptProperties(),v=JSON.parse(p.getProperty('PAM_SYNC_LEASE')||'null');if(v&&v.id===lease.id){p.deleteProperty('PAM_SYNC_LEASE');if(error)p.setProperty('PAM_SYNC_ERROR',String(error.message||error).slice(0,400));else p.deleteProperty('PAM_SYNC_ERROR');pamInvalidarSondeo_();}});}
function pamGuardarSnapshot_(lista,fecha,inicio,lease){
 return pamConBloqueo_(function(){var p=PropertiesService.getScriptProperties(),v=JSON.parse(p.getProperty('PAM_SYNC_LEASE')||'null');if(lease&&(!v||v.id!==lease.id))throw new Error('PAM_SYNC_OCUPADA: Otra sincronización tomó el relevo.');
  // No perder un pase a Ya disponible confirmado mientras se descargaba Kommo.
  var previo=pamSnapshotClientes_(),mapa={};previo.lista.forEach(function(c){if(c._cambioLocal>inicio)mapa[c.lead_id]=c;});lista=lista.map(function(c){return mapa[c.lead_id]?Object.assign({},c,mapa[c.lead_id]):c;});
  var libro=pamLibro_(),h=libro.getSheetByName(PAM_SYNC_HOJA_);if(!h){h=libro.insertSheet(PAM_SYNC_HOJA_);h.getRange(1,1,1,3).setValues([['LEAD_ID','CLIENTE_JSON','GENERACION']]);h.setFrozenRows(1);}
  var generacion=Utilities.getUuid();if(lista.length)h.getRange(2,1,lista.length,3).setValues(lista.map(function(c){return [c.lead_id,JSON.stringify(c),generacion];}));
  var meta={origen:pamOrigenSnapshot_(),generacion:generacion,revision:Utilities.getUuid(),fecha:fecha,total:lista.length,pendientes:lista.filter(function(c){return !c._contactoCompleto;}).length};SpreadsheetApp.flush();p.setProperty(PAM_SYNC_META_,JSON.stringify(meta));pamCacheLista_('pam:clientes:'+meta.revision,lista);pamMarcarCambio_();return meta;
 });
}
function pamSincronizarClientes_(perfil) {
  var lease = pamLeaseSync_('CLIENTES');
  if (!lease) {
    return {
      exito: true,
      ocupada: true,
      sincronizacion: pamEstadoSincronizacion_()
    };
  }

  var inicio = Date.now();
  try {
    var anteriores = pamSnapshotClientes_().lista;
    var porId = {};
    anteriores.forEach(function(cliente) {
      porId[cliente.lead_id] = cliente;
    });

    var perfilInterno = Object.assign({}, perfil, {interno: true});
    var camposConservados = [
      'contacto_id',
      'contacto_nombre',
      'telefono',
      'cliente',
      '_contactoCompleto',
      '_ultimoIntento',
      '_contactoError',
      '_fichaVersion',
      '_estadoContacto',
      '_estadoEmpresa'
    ];
    var lista = pamKommoListadoLeads_(perfilInterno, true).map(function(cliente) {
      var previo = porId[cliente.lead_id];
      if (previo && previo._contacto === cliente._contacto && previo._empresa === cliente._empresa) {
        camposConservados.forEach(function(campo) {
          if (previo[campo] !== undefined) {
            cliente[campo] = previo[campo];
          }
        });
      }

      cliente.estado_geografico = cliente.estado_geografico || cliente._estadoContacto || cliente._estadoEmpresa || '';
      if (cliente._contactoCompleto && cliente._fichaVersion !== 2) {
        cliente._contactoCompleto = Boolean(cliente.estado_geografico);
        if (cliente._contactoCompleto) {
          cliente._fichaVersion = 2;
        } else {
          delete cliente._ultimoIntento;
        }
      }
      cliente._contactoCompleto = Boolean(cliente._contactoCompleto) || (!cliente._contacto && !cliente._empresa);
      return cliente;
    });

    var meta = pamGuardarSnapshot_(lista, new Date().toISOString(), inicio, lease);
    pamFinLeaseSync_(lease);
    return {
      exito: true,
      total: pamClientesPermitidos_(perfil, lista).length,
      sincronizacion: {
        fecha: meta.fecha,
        contactosPendientes: meta.pendientes
      }
    };
  } catch (error) {
    pamFinLeaseSync_(lease, error);
    throw error;
  }
}

function sincronizarClientesKommoPAM(token){var perfil=pamPerfilDemo_(token);if(!pamModoReal_())throw new Error('KOMMO_MODO: Esta sincronización corresponde al modo real.');var inicio=Date.now(),r=pamSincronizarClientes_(perfil);if(!r.ocupada){pamProcesarContactosSync_(Math.min(inicio+240000,Date.now()+180000));r.sincronizacion=pamEstadoSincronizacion_();}return r;}
function pamPerfilSistemaSync_(){return {real:true,interno:true,rol:'administrador',email:'sincronizacion-interna'};}
// Compatibilidad con activadores antiguos: el horario de una hora respeta ahora dos horas.
function pamSincronizacionHoraria_(){return pamSincronizacionProgramada_();}
// Nunca permitir que el antiguo activador de cinco minutos haga solicitudes externas.
function pamCompletarContactos_(){return {exito:true,omitida:true,motivo:'ACTIVADOR_OBSOLETO: Ejecuta configurarSincronizacionCadaDosHorasPAM.'};}
function pamSincronizacionProgramada_(){
 if(!pamModoReal_())return;var ahora=Date.now(),p=PropertiesService.getScriptProperties();
 var ejecutar=pamConBloqueo_(function(){var ultimo=Number(p.getProperty('PAM_SYNC_ULTIMO_INTENTO_AUTOMATICO')||0),lease=JSON.parse(p.getProperty('PAM_SYNC_LEASE')||'null');if((ultimo&&ahora-ultimo<PAM_SYNC_INTERVALO_MS_-60000)||(lease&&lease.vence>ahora))return false;p.setProperty('PAM_SYNC_ULTIMO_INTENTO_AUTOMATICO',String(ahora));return true;});
 if(!ejecutar)return {exito:true,omitida:true};
 var r=pamSincronizarClientes_(pamPerfilSistemaSync_());if(!r.ocupada){pamProcesarContactosSync_(Math.min(ahora+240000,Date.now()+180000));r.sincronizacion=pamEstadoSincronizacion_();}return r;
}
function pamProcesarContactosSync_(limite){
 if(!pamModoReal_())return;limite=limite||Date.now()+180000;if(Date.now()>=limite)return;var lease=pamLeaseSync_('CONTACTOS');if(!lease)return;var inicio=Date.now();
 try{var snapshot=pamSnapshotClientes_();if(!snapshot.meta||!snapshot.meta.pendientes){pamFinLeaseSync_(lease);return;}var config=pamKommoCuentaReal_(pamPerfilSistemaSync_()),lista=snapshot.lista,pendientes=lista.filter(function(c){return !c._contactoCompleto&&(!c._ultimoIntento||Date.now()-c._ultimoIntento>900000);}),fichas={},errorParcial=null;if(!pendientes.length){pamFinLeaseSync_(lease);return;}
  for(var i=0;i<pendientes.length&&Date.now()<limite;i++){
   if(i%5===0){try{pamPrecargarFichasSync_(config,pendientes.slice(i,i+5),fichas);}catch(error){errorParcial=error;break;}}var c=pendientes[i];c._ultimoIntento=Date.now();try{var tipos=[['contacto',c._contacto],['empresa',c._empresa]];
   tipos.forEach(function(t){if(!t[1])return;var key=t[0]+':'+t[1],f=fichas[key];if(!f){f=pamKommoAPIReal_(config,t[0],t[1]);if((f.account_id&&String(f.account_id)!==pamKommoMapa_().cuenta_id)||String(f.id)!==String(t[1]))throw new Error('KOMMO_CONTACTO: Identidad no coincidente.');fichas[key]=f;}if(t[0]==='contacto'){c._estadoContacto=pamKommoEstadoGeografico_(f);c.contacto_id=String(f.id);c.contacto_nombre=String(f.name||'');c.cliente=c.contacto_nombre||c.cliente;var telefono=(f.custom_fields_values||[]).find(function(f){return f.field_code==='PHONE';});c.telefono=String(telefono&&telefono.values&&telefono.values[0]&&telefono.values[0].value||'');}else{c._estadoEmpresa=pamKommoEstadoGeografico_(f);c.cliente=String(f.name||c.cliente);}});c.estado_geografico=c.estado_geografico||c._estadoContacto||c._estadoEmpresa||'';c._fichaVersion=2;c._contactoCompleto=true;delete c._contactoError;}catch(error){c._contactoError=String(error.message||error).slice(0,100);errorParcial=error;if(/KOMMO_(401|403|429|CUOTA_GOOGLE|PERMISOS_GOOGLE|TRANSPORTE|TIEMPO_ESPERA|DNS)/.test(c._contactoError))break;}
  }pamGuardarSnapshot_(lista,snapshot.meta.fecha,inicio,lease);pamFinLeaseSync_(lease,errorParcial);
 }catch(e){pamFinLeaseSync_(lease,e);throw e;}
}
function configurarSincronizacionHorariaPAM(){return configurarSincronizacionCadaDosHorasPAM();}
function configurarSincronizacionCadaDosHorasPAM(){
 pamKommoExigirPropietario_();if(!pamModoReal_())throw new Error('Activa primero el modo real.');
 var nombres=['pamSincronizacionHoraria_','pamCompletarContactos_','pamSincronizacionProgramada_'];
 ScriptApp.getProjectTriggers().forEach(function(t){if(nombres.indexOf(t.getHandlerFunction())>=0)ScriptApp.deleteTrigger(t);});
 ScriptApp.newTrigger('pamSincronizacionProgramada_').timeBased().everyHours(2).create();
 var p=PropertiesService.getScriptProperties();p.setProperty('PAM_SYNC_HORARIA','SI');p.deleteProperty('PAM_SYNC_SOLICITADA');
 return {exito:true,intervaloHoras:2,activadores:1,primeraDescarga:false,mensaje:'Sincronización cada dos horas. No se realizaron peticiones a Kommo al configurar.'};
}
// Llamar dentro del bloqueo de escritura del pase; no realiza solicitudes HTTP.
function pamClienteDisponibleLocal_(id,estado){var s=pamSnapshotClientes_(),i=s.lista.findIndex(function(c){return c.lead_id===String(id);});if(i<0||!s.meta)return;var c=s.lista[i];c.estado_kommo_id=String(estado);c.estado_cliente='Ya disponible';c.drd_etapa='YA_DISPONIBLE';c.kommo_estado='KOMMO_DISPONIBLE';c._cambioLocal=Date.now();var h=pamLibro_().getSheetByName(PAM_SYNC_HOJA_);h.getRange(i+2,1,1,3).setValues([[c.lead_id,JSON.stringify(c),s.meta.generacion]]);s.meta.revision=Utilities.getUuid();PropertiesService.getScriptProperties().setProperty(PAM_SYNC_META_,JSON.stringify(s.meta));pamCacheLista_('pam:clientes:'+s.meta.revision,s.lista);}
function consultarCambiosPAM(revision,token){
 pamAutorizarSondeo_(token);var resumen,cache;
 try{cache=CacheService.getScriptCache();var raw=cache.get('pam:resumen-sondeo:v1');resumen=raw&&JSON.parse(raw);if(!resumen||!resumen.revision||resumen.vence<=Date.now())resumen=null;}catch(e){resumen=null;}
 if(!resumen){resumen={revision:pamRevisionPAM_(),sincronizacion:pamModoReal_()?pamEstadoSincronizacion_():null,vence:Date.now()+15000};try{cache.put('pam:resumen-sondeo:v1',JSON.stringify(resumen),15);}catch(e){}}
 return {exito:true,revision:resumen.revision,cambio:resumen.revision!==revision,sincronizacion:resumen.sincronizacion};
}
// La lectura compartida no devuelve sus datos sin el filtro posterior de cada perfil.
function pamLecturaTableroLocal_(revision){
 var clave='pam:tablero-local:'+(PropertiesService.getScriptProperties().getProperty('PAM_SPREADSHEET_ID')||PAM_LIBRO_ID_)+':'+String(pamModoReal_())+':'+revision,previo=pamCacheLista_(clave);if(previo)return previo;
 var libro=pamLibro_(),props=PropertiesService.getScriptProperties(),schema=String(PAM_COLUMNAS_.length)+':'+String(pamModoReal_())+':'+(props.getProperty('PAM_SPREADSHEET_ID')||PAM_LIBRO_ID_),hojas={};
 if(props.getProperty('PAM_SCHEMA_LECTURA')!==schema){hojas=pamConBloqueo_(function(){var h=pamPreparar_(libro);props.setProperty('PAM_SCHEMA_LECTURA',schema);return h;});}else{Object.keys(PAM_HOJAS_).forEach(function(k){var n=k==='catalogo'&&pamModoReal_()?'PAM_Catalogo_Fichas':PAM_HOJAS_[k][0];hojas[k]=libro.getSheetByName(n);});if(Object.keys(hojas).some(function(k){return !hojas[k];}))hojas=pamPreparar_(libro);}
 var ops=pamFilas_(hojas.operaciones,8).map(function(o){if(o[4]!=='CONFIRMADO')return o;var r=JSON.parse(o[6]||'{}');return [o[0],o[1],o[2],o[3],o[4],'',JSON.stringify({publicado_productos:!!r.publicado_productos}),o[7]];}),pases=libro.getSheetByName('PAM_Kommo_Pases');
 var resultado={solicitudes:pamFilas_(hojas.solicitudes,PAM_COLUMNAS_.length),catalogo:pamFilas_(hojas.catalogo,19),operaciones:ops,proveedores:pamLeerProveedores_(libro),pases:pases?pamFilas_(pases,8):[]};
 // El libro es la fuente persistente. Si la caché no cabe, sólo se omite la aceleración.
 if(JSON.stringify(resultado).length<1500000)pamCacheLista_(clave,resultado);return resultado;
}

// Sólo el sondeo de revisión (sin fichas ni clientes) evita repetir la llamada SSO.
// Las lecturas de datos y todas las escrituras continúan verificando el Portal.
function pamAutorizarSondeo_(token){
 var valido=typeof token==='string'&&/^[A-Za-z0-9_-]{32,128}$/.test(token),hash=valido?pamAuthHash_(token):'',cache=CacheService.getScriptCache(),key='pam:sondeo:'+hash;
 if(valido){var vigente=false;try{vigente=Number(cache.get(key))>Date.now();}catch(e){}if(vigente){var local=PropertiesService.getScriptProperties().getProperty(PAM_AUTH_SESION_PREFIJO_+hash),sesion=local&&JSON.parse(local);if(!sesion||!sesion.portal_sid||!isFinite(sesion.vence)||sesion.vence<=Date.now())throw new Error('SESION_REQUERIDA');return;}}
 var p=PropertiesService.getScriptProperties();if(!p.getProperty('RIM_PORTAL_URL')){pamPerfilDemo_(token);return;}
 if(!valido)throw new Error('SESION_REQUERIDA');
 var raw=p.getProperty(PAM_AUTH_SESION_PREFIJO_+hash),u=raw&&JSON.parse(raw);if(!u||!u.portal_sid||!isFinite(u.vence)||u.vence<=Date.now())throw new Error('SESION_REQUERIDA');
 pamPerfilDemo_(token);try{cache.put(key,String(Math.min(u.vence,Date.now()+60000)),60);}catch(e){}
}

function pamPrecargarFichasSync_(config,clientes,fichas){
 if(typeof UrlFetchApp.fetchAll!=='function')return;var pedidos=[],vistos={};clientes.forEach(function(c){[['contacto',c._contacto],['empresa',c._empresa]].forEach(function(t){var k=t[0]+':'+t[1];if(!t[1]||fichas[k]||vistos[k])return;vistos[k]=true;pedidos.push({key:k,id:String(t[1]),url:config.base+'/api/v4/'+(t[0]==='contacto'?'contacts':'companies')+'/'+pamKommoId_(t[1])});});});
 for(var i=0;i<pedidos.length;i+=5){var lote=pedidos.slice(i,i+5);Utilities.sleep(1100);var respuestas;try{respuestas=UrlFetchApp.fetchAll(lote.map(function(p){return {url:p.url,method:'get',headers:{Authorization:'Bearer '+config.token,Accept:'application/hal+json'},followRedirects:false,validateHttpsCertificates:true,muteHttpExceptions:true};}));}catch(e){throw pamKommoErrorTransporte_(e);}respuestas.forEach(function(r,j){var code=r.getResponseCode();if([401,403,429].indexOf(code)>=0)throw new Error('KOMMO_'+code+': No se completó la sincronización de contactos.');if(code!==200)return;var d;try{d=JSON.parse(r.getContentText());}catch(e){return;}if(String(d.id)!==lote[j].id||(d.account_id&&String(d.account_id)!==pamKommoMapa_().cuenta_id))throw new Error('KOMMO_CONTACTO: Identidad no coincidente.');fichas[lote[j].key]=d;});}
}
// FIN DEL ARCHIVO SINCRONIZACION PAM - COMPLETO
