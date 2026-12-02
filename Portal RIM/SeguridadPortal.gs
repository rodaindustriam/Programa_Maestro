// SOLO Portal_AUTH. No instalar en Ventas.
var PORTAL_SESION_DIAS_ = 6;
var PORTAL_SESION_PREFIJO_ = "PORTAL_SESION_V1:";

// Directorio de Portal. Ventas y Compras conservan sus archivos y sus accesos actuales.
// Accesos centrales. Cada módulo conserva además sus permisos de negocio.
var PORTAL_PERFILES_ = {
 'alzurokelvin17@gmail.com':{nombre:'Kelvin',rol:'Administración',apps:['ventas','compras','pam','logistica','trello']},
 'rodaindustriamaracay.compras03@gmail.com':{nombre:'Maribel',rol:'Administración de Compras',apps:['compras','pam']},
 'rodaindustriamaracayprocura@gmail.com':{nombre:'Monica',rol:'Procura',apps:['compras','pam']},
 'logisticadeprocurarodaindustri@gmail.com':{nombre:'Paola',rol:'Procura',apps:['compras','pam']},
 'analistadecostosrodaindustriam@gmail.com':{nombre:'Paul',rol:'Data',apps:['pam','trello']},
 'rodaindustriamaracay.ventas01@gmail.com':{nombre:'Melisa',rol:'Supervisión',apps:['ventas','pam']},
 'dianaherrera0206@gmail.com':{nombre:'Diana',rol:'Dirección',apps:['ventas','pam']},
 'komo.rodaindustria01@gmail.com':{nombre:'Neiger',rol:'Ventas',apps:['ventas','pam']},
 'komo.rodaindustria03@gmail.com':{nombre:'Yuliana',rol:'Ventas',apps:['ventas','pam']},
 'komo.rodaindustria05@gmail.com':{nombre:'Elieska',rol:'Ventas',apps:['ventas','pam']},
 'komo.rodaindustria06@gmail.com':{nombre:'Jason',rol:'Ventas',apps:['ventas','pam']},
 'komo.rodaindustria04@gmail.com':{nombre:'Keicson (Detal Maracay)',rol:'Ventas',apps:['ventas','pam']}
};
function portalPerfil_(email) {
 email=String(email||'').trim().toLowerCase();
 if(typeof portalPerfilCentral_==='function')return portalPerfilCentral_(email);
 if(!Object.prototype.hasOwnProperty.call(PORTAL_PERFILES_,email))return null;
 var p=PORTAL_PERFILES_[email];return {email:email,nombre:p.nombre,rol:p.rol,apps:p.apps.slice()};
}
function portalId_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function portalHash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))).replace(/=+$/, '');
}
function portalConfig_() {
  var p = PropertiesService.getScriptProperties();
  var c = { id: p.getProperty('PORTAL_GOOGLE_CLIENT_ID'), secreto: p.getProperty('PORTAL_GOOGLE_CLIENT_SECRET'), redirect: p.getProperty('PORTAL_OAUTH_REDIRECT_URI') };
  if (!c.id || !c.secreto || !c.redirect || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(c.redirect)) {
    throw new Error('Falta configurar el acceso Google en las propiedades del script. Consulta INSTALACION-Portal_AUTH.md.');
  }
  return c;
}
function prepararInicioSesionPortal(emailSolicitado) {
  var emailEsperado = String(emailSolicitado || '').trim().toLowerCase();
  if (!portalPerfil_(emailEsperado)) throw new Error('Este correo no esta autorizado para Portal.');
  var c = portalConfig_(), state = portalId_(), consulta = portalId_(), verifier = portalId_();
  CacheService.getScriptCache().put('portal:oauth:' + state, JSON.stringify({ consulta: portalHash_(consulta), verifier: verifier, emailEsperado: emailEsperado }), 600);
  var params = {
    client_id: c.id, redirect_uri: c.redirect, response_type: 'code', scope: 'openid email profile',
    state: state, login_hint: emailEsperado, prompt: 'select_account', access_type: 'online',
    code_challenge: portalHash_(verifier), code_challenge_method: 'S256'
  };
  return { estado: state, consulta: consulta, url: 'https://accounts.google.com/o/oauth2/v2/auth?' + Object.keys(params).map(function(k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') };
}
function consultarInicioSesionPortal(estado, consulta) {
  var cache = CacheService.getScriptCache(), raw = cache.get('portal:oauth:' + String(estado));
  if (!raw) throw new Error('El inicio de sesión venció. Inténtalo nuevamente.');
  var tx = JSON.parse(raw);
  if (portalHash_(consulta) !== tx.consulta) throw new Error('Solicitud de acceso inválida.');
  if (tx.error) { cache.remove('portal:oauth:' + estado); throw new Error(tx.error); }
  if (!tx.sesion) return { pendiente: true };
  cache.remove('portal:oauth:' + estado);
  return { pendiente: false, token: tx.sesion, usuario: portalUsuario_(tx.sesion) };
}
function portalCallbackOAuth_(e) {
  var state = String(e.parameter.state || '');
  var cache = CacheService.getScriptCache();
  var tx, mensaje, etapa = 'recuperar solicitud', bloqueado = false;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    bloqueado = true;
    var raw = cache.get('portal:oauth:' + state);
    if (!raw) throw new Error('Solicitud vencida.');
    tx = JSON.parse(raw);
    if (tx.procesando || tx.sesion || tx.error) throw new Error('Solicitud utilizada.');
    tx.procesando = true;
    cache.put('portal:oauth:' + state, JSON.stringify(tx), 600);
  } catch (err) {
    return HtmlService.createHtmlOutput('<p>Solicitud vencida o utilizada. Cancela el acceso en el panel de Portal e inicia uno nuevo.</p>');
  } finally {
    if (bloqueado) lock.releaseLock();
  }
  try {
    if (e.parameter.error || !e.parameter.code) throw new Error('RIM-01: Acceso cancelado en Google.');
    etapa = 'leer propiedades OAuth';
    var c = portalConfig_();
    etapa = 'intercambiar codigo con Google';
    var respuesta = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
      method: 'post',
      payload: {
        code: e.parameter.code,
        client_id: c.id,
        client_secret: c.secreto,
        redirect_uri: c.redirect,
        grant_type: 'authorization_code',
        code_verifier: tx.verifier
      },
      followRedirects: false, validateHttpsCertificates: true, muteHttpExceptions: true
    });
    if (respuesta.getResponseCode() !== 200) {
      var causa = '';
      try {
        var codigo = JSON.parse(respuesta.getContentText()).error;
        if (['invalid_client', 'invalid_grant', 'redirect_uri_mismatch', 'unauthorized_client'].indexOf(codigo) >= 0) causa = ' (' + codigo + ')';
      } catch (ignorado) {}
      throw new Error('RIM-02: Google rechazo el intercambio, HTTP ' + respuesta.getResponseCode() + causa + '.');
    }
    var tokens = JSON.parse(respuesta.getContentText());
    if (!tokens.access_token || String(tokens.token_type).toLowerCase() !== 'bearer') {
      throw new Error('RIM-03: Google no devolvio un token de acceso valido.');
    }
    etapa = 'consultar identidad verificada';
    // El token procede del intercambio servidor a servidor con el cliente OAuth,
    // su secreto, el redirect y el verificador PKCE. Nunca lo aporta el navegador.
    // Se consulta Google con una URL corta; el token va en el encabezado HTTPS.
    var verificacion = UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tokens.access_token },
      followRedirects: false, validateHttpsCertificates: true, muteHttpExceptions: true
    });
    if (verificacion.getResponseCode() !== 200) {
      throw new Error('RIM-04: Google no pudo devolver la identidad, HTTP ' + verificacion.getResponseCode() + '.');
    }
    var claims = JSON.parse(verificacion.getContentText());
    var email = String(claims.email || '').trim().toLowerCase();
    if (!claims.sub || !email || String(claims.email_verified) !== 'true') {
      throw new Error('RIM-05: Google no confirmo un correo verificado.');
    }
    if (email !== tx.emailEsperado) throw new Error('RIM-09: La cuenta Google elegida no coincide con el correo ingresado.');
    var perfil = portalPerfil_(email);
    if (!perfil) {
      throw new Error('RIM-06: Este correo no esta autorizado para el panel de Portal.');
    }
    etapa = 'crear sesion del panel de Portal';
    var sesion = portalId_();
    portalGuardarSesion_(sesion, {
      email: email,
      nombre: perfil.nombre,
      rol: perfil.rol,
      sub: claims.sub,
      vence: Date.now() + (typeof portalParametros_==='function'?portalParametros_().sesionDias:PORTAL_SESION_DIAS_) * 86400000
    });
    tx = { consulta: tx.consulta, sesion: sesion };
    mensaje = 'Acceso confirmado. Regresa a la pestana del panel de Portal. Puedes cerrar esta ventana.';
  } catch (err) {
    var detalle = String(err.message || '');
    var errorSeguro;
    if (/^RIM-0[1-69]:/.test(detalle)) errorSeguro = detalle;
    else if (/script\.external_request|permission|permisos|autorizaci/i.test(detalle)) {
      errorSeguro = 'RIM-07: Falta autorizar las solicitudes externas con la cuenta propietaria y publicar la nueva version.';
    } else {
      errorSeguro = 'RIM-08: Fallo durante el paso: ' + etapa + '.';
    }
    // No registrar tokens, secretos, codigos ni respuestas de autenticacion.
    Logger.log(errorSeguro);
    tx = { consulta: tx.consulta, error: errorSeguro };
    mensaje = errorSeguro + ' Regresa al panel de Portal para volver a intentarlo.';
  }
  cache.put('portal:oauth:' + state, JSON.stringify(tx), 600);
  return HtmlService.createHtmlOutput(
    '<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Acceso Portal RIM</title><body style="font-family:Arial;padding:32px;background:#f5f5f5;color:#262626">' +
    '<h2>Acceso a Portal · Rodaindustria</h2><p>' + portalEscape_(mensaje) + '</p></body></html>'
  );
}

function portalGuardarSesion_(token, usuario) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var todas = props.getProperties();
    Object.keys(todas).forEach(function(k) {
      if (k.indexOf(PORTAL_SESION_PREFIJO_) !== 0) return;
      try { if (JSON.parse(todas[k]).vence > Date.now()) return; } catch (e) {}
      props.deleteProperty(k);
    });
    // Se almacena únicamente la huella del token, nunca el token utilizable.
    props.setProperty(PORTAL_SESION_PREFIJO_ + portalHash_(token), JSON.stringify(Object.assign({},usuario,{versionSesion:(portalPerfil_(usuario.email)||{}).versionSesion||0})));
  } finally { lock.releaseLock(); }
}

function portalUsuario_(token) {
  var valido = typeof token === 'string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token);
  var clave = valido ? PORTAL_SESION_PREFIJO_ + portalHash_(token) : '';
  var props = PropertiesService.getScriptProperties();
  var raw = clave && props.getProperty(clave);
  if (!raw) throw new Error('SESION_REQUERIDA: Inicia sesión con tu cuenta Google autorizada.');
  var u = JSON.parse(raw);
  var perfil = portalPerfil_(u.email);
  if (!isFinite(u.vence) || u.vence <= Date.now() || !perfil || (u.versionSesion||0)!==(perfil.versionSesion||0)) {
    if (clave) props.deleteProperty(clave);
    throw new Error('SESION_REQUERIDA: Tu sesión venció.');
  }
  // El rol se deriva del directorio del servidor, nunca del navegador o del cache.
  perfil.vence=u.vence; return perfil;
}
function obtenerSesionPortal(token) { return portalUsuario_(token); }
function cerrarSesionPortal(token) {
  if (typeof token === 'string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token)) {
    PropertiesService.getScriptProperties().deleteProperty(PORTAL_SESION_PREFIJO_ + portalHash_(token));
    CacheService.getScriptCache().remove('portal:sesion:' + portalHash_(token));
  }
  return true;
}
function portalEscape_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
