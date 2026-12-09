// PROCESO PAM · Etapa 1 de integración: diagnóstico de Kommo en modo lectura.
// No importa leads, no cambia etapas y no escribe en hojas de cálculo.
// No conectar estas funciones al selector de roles de la demo.

function pamKommoConfiguracion_() {
  var propiedades = PropertiesService.getScriptProperties();
  var base = String(propiedades.getProperty('PAM_KOMMO_URL') || '').trim().toLowerCase().replace(/\/+$/, '');
  if (base && base.indexOf('://') === -1) base = 'https://' + base;
  if (!/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.kommo\.com$/.test(base)) {
    throw new Error('KOMMO_CONFIG: Configura PAM_KOMMO_URL con la dirección base de tu cuenta, por ejemplo https://tuempresa.kommo.com.');
  }
  var token = String(propiedades.getProperty('PAM_KOMMO_TOKEN') || '').trim();
  if (!token || /\s/.test(token)) {
    throw new Error('KOMMO_CONFIG: Configura PAM_KOMMO_TOKEN en las propiedades del script, sin el prefijo Bearer.');
  }
  return { base: base, token: token, subdominio: base.slice(8).split('.')[0] };
}

function pamKommoExigirPropietario_() {
  // Fallar si Apps Script no proporciona identidad. El rol elegido en PAM no autoriza esta acción.
  var activo = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  var ejecutor = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!activo || !ejecutor || activo !== ejecutor) {
    throw new Error('KOMMO_ACCESO: Ejecuta el diagnóstico desde el editor de Apps Script con la cuenta que despliega PAM.');
  }
}

function pamKommoId_(valor) {
  if (typeof valor === 'number' && !Number.isSafeInteger(valor)) throw new Error('KOMMO_RESPUESTA: ID numérico fuera de rango.');
  var id = String(valor == null ? '' : valor);
  if (!/^[1-9][0-9]{0,19}$/.test(id)) throw new Error('KOMMO_RESPUESTA: Falta un identificador válido.');
  return id;
}

function pamKommoErrorTransporte_(error) {
  // Clasificar la causa sin devolver ni registrar la excepción original o sus cabeceras.
  var texto = String(error && error.message || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/permission|permis|authorization.*required|autorizacion|script\.external_request|oauth.*scope|required.*scope/.test(texto)) {
    return new Error('KOMMO_PERMISOS_GOOGLE: Google no autorizó las solicitudes externas. Comprueba que appsscript.json incluya https://www.googleapis.com/auth/script.external_request, guarda y vuelve a ejecutar desde el editor para conceder los permisos.');
  }
  if (/dns|address unavailable|no such host|host.*not found|could not resolve|direccion.*no disponible/.test(texto)) {
    return new Error('KOMMO_DNS: Google no pudo localizar o alcanzar el dominio. Revisa PAM_KOMMO_URL; debe ser https://rodaindustriam.kommo.com, sin /home/, y comprueba que esa cuenta abra en el navegador.');
  }
  if (/ssl|tls|certificate|certificado/.test(texto)) {
    return new Error('KOMMO_CERTIFICADO: No se pudo validar la conexión HTTPS con Kommo. Mantén la validación de certificados activada y reintenta más tarde.');
  }
  if (/timed?\s*out|timeout|tiempo.*(agotado|espera)|tiempo de espera/.test(texto)) {
    return new Error('KOMMO_TIEMPO_ESPERA: La conexión no respondió a tiempo. Reintenta el diagnóstico más tarde.');
  }
  if (/quota|cuota|too many times|demasiadas veces|limit exceeded|limite.*excedido/.test(texto)) {
    return new Error('KOMMO_CUOTA_GOOGLE: Google limitó temporalmente las solicitudes de Apps Script. Revisa sus cuotas y vuelve a intentar cuando se restablezcan.');
  }
  if (/invalid argument|argumento.*(invalido|no valido)|invalid.*header|header.*invalid/.test(texto)) {
    return new Error('KOMMO_ARGUMENTO: Google rechazó la dirección o las opciones de la solicitud. Revisa las propiedades de URL y token y copia sus valores sin comillas ni caracteres adicionales.');
  }
  return new Error('KOMMO_TRANSPORTE: Google no pudo enviar la solicitud. No se recibió una respuesta HTTP de Kommo. Revisa los permisos de solicitudes externas y posibles restricciones de la cuenta Google o del dominio.');
}

function pamKommoLeer_(config, recurso, pagina) {
  // Lista cerrada de rutas: ningún argumento permite hacer escrituras o cambiar el dominio.
  var rutas = { cuenta: '/api/v4/account', embudos: '/api/v4/leads/pipelines', usuarios: '/api/v4/users' };
  if (!Object.prototype.hasOwnProperty.call(rutas, recurso)) throw new Error('KOMMO_RUTA: Recurso de diagnóstico no permitido.');
  var url = config.base + rutas[recurso];
  if (recurso === 'usuarios') {
    if (!Number.isInteger(pagina) || pagina < 1 || pagina > 40) throw new Error('KOMMO_PAGINA: Página de usuarios no válida.');
    url += '?limit=250&page=' + pagina;
  }
  var respuesta;
  try {
    respuesta = UrlFetchApp.fetch(url, {
      method: 'get', headers: { Authorization: 'Bearer ' + config.token, Accept: 'application/hal+json' },
      followRedirects: false, validateHttpsCertificates: true, muteHttpExceptions: true
    });
  } catch (error) {
    // No propagar excepciones del transporte: pueden incluir cabeceras o detalles privados.
    throw pamKommoErrorTransporte_(error);
  }
  var codigo = respuesta.getResponseCode();
  if (codigo === 401) throw new Error('KOMMO_401: Token vencido, revocado o no válido para esta cuenta.');
  if (codigo === 403) throw new Error('KOMMO_403: Kommo denegó la consulta. Revisa los permisos de administrador y posibles restricciones de API.');
  if (codigo === 429) throw new Error('KOMMO_429: Límite temporal de consultas. Espera y vuelve a ejecutar el diagnóstico.');
  if (codigo === 402) throw new Error('KOMMO_402: Revisa el estado de la suscripción de Kommo.');
  if (codigo >= 300 && codigo < 400) throw new Error('KOMMO_REDIRECT: Revisa la dirección base; el diagnóstico no sigue redirecciones.');
  if (codigo === 204 && recurso === 'usuarios') return { _embedded: { users: [] } };
  if (codigo !== 200) throw new Error('KOMMO_HTTP_' + codigo + ': No se completó la consulta de ' + recurso + '.');
  var datos;
  try { datos = JSON.parse(respuesta.getContentText()); }
  catch (error) { throw new Error('KOMMO_RESPUESTA: Kommo no devolvió un documento JSON válido.'); }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('KOMMO_RESPUESTA: Formato de respuesta no válido.');
  return datos;
}

function pamKommoUsuarios_(config) {
  var usuarios = [], vistos = {};
  for (var pagina = 1; pagina <= 40; pagina++) {
    Utilities.sleep(200);
    var respuesta = pamKommoLeer_(config, 'usuarios', pagina);
    var lista = respuesta._embedded && respuesta._embedded.users;
    if (!Array.isArray(lista)) throw new Error('KOMMO_RESPUESTA: No se pudo leer la lista de usuarios.');
    var nuevos = 0;
    lista.forEach(function(u) {
      var id = pamKommoId_(u.id);
      if (vistos[id]) return;
      vistos[id] = true; nuevos++;
      usuarios.push({ id: id, nombre: String(u.name || ''), activo: u.rights ? u.rights.is_active !== false : null });
    });
    var siguiente = respuesta._links && respuesta._links.next;
    if (!siguiente) return usuarios;
    // Nunca seguimos la URL next; la página se construye sobre el dominio configurado.
    if (!nuevos) throw new Error('KOMMO_PAGINACION: Kommo repitió una página de usuarios. El informe no está completo.');
  }
  throw new Error('KOMMO_PAGINACION: La lista supera el límite de este diagnóstico. El informe no está completo.');
}

function diagnosticarConexionKommoPAM() {
  pamKommoExigirPropietario_();
  var config = pamKommoConfiguracion_();
  var cuenta = pamKommoLeer_(config, 'cuenta');
  var cuentaId = pamKommoId_(cuenta.id);
  if (String(cuenta.subdomain || '').toLowerCase() !== config.subdominio) {
    throw new Error('KOMMO_CUENTA: La cuenta devuelta no coincide con PAM_KOMMO_URL.');
  }
  Utilities.sleep(200);
  var respuesta = pamKommoLeer_(config, 'embudos');
  var lista = respuesta._embedded && respuesta._embedded.pipelines;
  if (!Array.isArray(lista)) throw new Error('KOMMO_RESPUESTA: No se pudo leer la lista de embudos.');
  if (respuesta._links && respuesta._links.next) throw new Error('KOMMO_PAGINACION: La lista de embudos es parcial. No utilices este informe para configurar etapas.');
  var embudos = lista.map(function(p) {
    var etapas = p._embedded && p._embedded.statuses;
    if (!Array.isArray(etapas)) throw new Error('KOMMO_RESPUESTA: Falta el listado de etapas de un embudo.');
    return {
      id: pamKommoId_(p.id), nombre: String(p.name || ''), archivado: p.is_archive === true,
      etapas: etapas.map(function(e) { return { id: pamKommoId_(e.id), nombre: String(e.name || '') }; })
    };
  });
  var usuarios = pamKommoUsuarios_(config);
  var informe = {
    exito: true, modo: 'DIAGNOSTICO_LECTURA', cuenta: { id: cuentaId, nombre: String(cuenta.name || ''), url: config.base },
    embudos: embudos, usuarios: usuarios
  };
  // Se imprimen únicamente IDs y nombres seleccionados; nunca el token ni las respuestas completas.
  console.log('Kommo · Cuenta: ' + JSON.stringify(informe.cuenta));
  embudos.forEach(function(p) {
    console.log('Embudo: ' + JSON.stringify({ id: p.id, nombre: p.nombre, archivado: p.archivado }));
    p.etapas.forEach(function(e) { console.log('Etapa: ' + JSON.stringify({ embudo_id: p.id, id: e.id, nombre: e.nombre })); });
  });
  usuarios.forEach(function(u) { console.log('Usuario: ' + JSON.stringify(u)); });
  console.log('Diagnóstico completo. No se modificaron leads, productos, etapas ni hojas de cálculo.');
  return informe;
}
