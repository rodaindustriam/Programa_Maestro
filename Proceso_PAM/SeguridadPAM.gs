var RIM_CENTRAL_PERFILES_VERSION_=2;
// SOLO PAM_AUTH. No instalar en Ventas.
var PAM_AUTH_SESION_DIAS_ = 6;
var PAM_AUTH_SESION_PREFIJO_ = "PAM_AUTH_SESION_V1:";

// Directorio de PAM. Ventas y Compras conservan sus archivos y sus accesos actuales.
var PAM_AUTH_PERFILES_ = {
 'alzurokelvin17@gmail.com': {nombre:'Kelvin',rol:'administrador'},
 'rodaindustriamaracay.compras03@gmail.com': {nombre:'Maribel',rol:'administrador'},
 'rodaindustriamaracayprocura@gmail.com': {nombre:'Monica',rol:'procura'},
 'logisticadeprocurarodaindustri@gmail.com': {nombre:'Paola',rol:'procura'},
 'analistadecostosrodaindustriam@gmail.com': {nombre:'Paul',rol:'data'},
 'rodaindustriamaracay.ventas01@gmail.com': {nombre:'Melisa',rol:'supervision'},
 'dianaherrera0206@gmail.com': {nombre:'Diana',rol:'supervision'},
 'komo.rodaindustria01@gmail.com': {nombre:'Neiger',rol:'ventas',embudo_id:'12050623'},
 'komo.rodaindustria03@gmail.com': {nombre:'Yuliana',rol:'ventas',embudo_id:'12050627'},
 'komo.rodaindustria05@gmail.com': {nombre:'Elieska',rol:'ventas',embudo_id:'12197512'},
 'komo.rodaindustria06@gmail.com': {nombre:'Jason',rol:'ventas',embudo_id:'11748535'},
 'komo.rodaindustria04@gmail.com': {nombre:'Keicson (Detal Maracay)',rol:'ventas',embudo_id:''}
};
function pamAuthPerfil_(email) {
 email=String(email||'').trim().toLowerCase();
 if(!Object.prototype.hasOwnProperty.call(PAM_AUTH_PERFILES_,email))return null;
 var p=PAM_AUTH_PERFILES_[email];
 return {email:email,nombre:p.nombre,rol:p.rol,embudo_id:p.embudo_id||'',
   interno:p.rol!=='ventas',procura:['administrador','procura'].indexOf(p.rol)>=0,
   data:['administrador','data'].indexOf(p.rol)>=0,demo:false,real:true};
}
function pamAuthId_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); }
function pamAuthHash_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))).replace(/=+$/, '');
}
function pamAuthConfig_() {
  var p = PropertiesService.getScriptProperties();
  var c = { id: p.getProperty('PAM_GOOGLE_CLIENT_ID'), secreto: p.getProperty('PAM_GOOGLE_CLIENT_SECRET'), redirect: p.getProperty('PAM_OAUTH_REDIRECT_URI') };
  if (!c.id || !c.secreto || !c.redirect || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(c.redirect)) {
    throw new Error('Falta configurar el acceso Google en las propiedades del script. Consulta INSTALACION-PAM_AUTH.md.');
  }
  return c;
}
function prepararInicioSesionPAM(emailSolicitado) {
  var emailEsperado = String(emailSolicitado || '').trim().toLowerCase();
  if (!pamAuthPerfil_(emailEsperado)) throw new Error('Este correo no esta autorizado para PAM.');
  var c = pamAuthConfig_(), state = pamAuthId_(), consulta = pamAuthId_(), verifier = pamAuthId_();
  CacheService.getScriptCache().put('pamAuth:oauth:' + state, JSON.stringify({ consulta: pamAuthHash_(consulta), verifier: verifier, emailEsperado: emailEsperado }), 600);
  var params = {
    client_id: c.id, redirect_uri: c.redirect, response_type: 'code', scope: 'openid email profile',
    state: state, login_hint: emailEsperado, prompt: 'select_account', access_type: 'online',
    code_challenge: pamAuthHash_(verifier), code_challenge_method: 'S256'
  };
  return { estado: state, consulta: consulta, url: 'https://accounts.google.com/o/oauth2/v2/auth?' + Object.keys(params).map(function(k) { return k + '=' + encodeURIComponent(params[k]); }).join('&') };
}
function consultarInicioSesionPAM(estado, consulta) {
  var cache = CacheService.getScriptCache(), raw = cache.get('pamAuth:oauth:' + String(estado));
  if (!raw) throw new Error('El inicio de sesión venció. Inténtalo nuevamente.');
  var tx = JSON.parse(raw);
  if (pamAuthHash_(consulta) !== tx.consulta) throw new Error('Solicitud de acceso inválida.');
  if (tx.error) { cache.remove('pamAuth:oauth:' + estado); throw new Error(tx.error); }
  if (!tx.sesion) return { pendiente: true };
  cache.remove('pamAuth:oauth:' + estado);
  return { pendiente: false, token: tx.sesion, usuario: pamAuthUsuario_(tx.sesion) };
}
function pamAuthCallbackOAuth_(e) {
  var state = String(e.parameter.state || '');
  var cache = CacheService.getScriptCache();
  var tx, mensaje, etapa = 'recuperar solicitud', bloqueado = false;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    bloqueado = true;
    var raw = cache.get('pamAuth:oauth:' + state);
    if (!raw) throw new Error('Solicitud vencida.');
    tx = JSON.parse(raw);
    if (tx.procesando || tx.sesion || tx.error) throw new Error('Solicitud utilizada.');
    tx.procesando = true;
    cache.put('pamAuth:oauth:' + state, JSON.stringify(tx), 600);
  } catch (err) {
    return HtmlService.createHtmlOutput('<p>Solicitud vencida o utilizada. Cancela el acceso en el panel de PAM e inicia uno nuevo.</p>');
  } finally {
    if (bloqueado) lock.releaseLock();
  }
  try {
    if (e.parameter.error || !e.parameter.code) throw new Error('RIM-01: Acceso cancelado en Google.');
    etapa = 'leer propiedades OAuth';
    var c = pamAuthConfig_();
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
    var perfil = pamAuthPerfil_(email);
    if (!perfil) {
      throw new Error('RIM-06: Este correo no esta autorizado para el panel de PAM.');
    }
    etapa = 'crear sesion del panel de PAM';
    var sesion = pamAuthId_();
    pamAuthGuardarSesion_(sesion, {
      email: email,
      nombre: perfil.nombre,
      rol: perfil.rol,
      sub: claims.sub,
      vence: Date.now() + PAM_AUTH_SESION_DIAS_ * 86400000
    });
    tx = { consulta: tx.consulta, sesion: sesion };
    mensaje = 'Acceso confirmado. Regresa a la pestana del panel de PAM. Puedes cerrar esta ventana.';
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
    mensaje = errorSeguro + ' Regresa al panel de PAM para volver a intentarlo.';
  }
  cache.put('pamAuth:oauth:' + state, JSON.stringify(tx), 600);
  return HtmlService.createHtmlOutput(
    '<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Acceso PAM RIM</title><body style="font-family:Arial;padding:32px;background:#f5f5f5;color:#262626">' +
    '<h2>Acceso a PAM · Rodaindustria</h2><p>' + pamAuthEscape_(mensaje) + '</p></body></html>'
  );
}

function pamAuthGuardarSesion_(token, usuario) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var todas = props.getProperties();
    Object.keys(todas).forEach(function(k) {
      if (k.indexOf(PAM_AUTH_SESION_PREFIJO_) !== 0) return;
      try { if (JSON.parse(todas[k]).vence > Date.now()) return; } catch (e) {}
      props.deleteProperty(k);
    });
    // Se almacena únicamente la huella del token, nunca el token utilizable.
    props.setProperty(PAM_AUTH_SESION_PREFIJO_ + pamAuthHash_(token), JSON.stringify(usuario));
  } finally { lock.releaseLock(); }
}

function pamAuthUsuario_(token) {
  var valido = typeof token === 'string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token);
  var clave = valido ? PAM_AUTH_SESION_PREFIJO_ + pamAuthHash_(token) : '';
  var props = PropertiesService.getScriptProperties();
  var raw = clave && props.getProperty(clave);
  if (!raw) throw new Error('SESION_REQUERIDA: Inicia sesión con tu cuenta Google autorizada.');
  var u = JSON.parse(raw);
  if(!u.portal_sid&&PropertiesService.getScriptProperties().getProperty('RIM_PORTAL_URL'))throw new Error('SESION_REQUERIDA: Esta aplicación usa el acceso central. Ábrela desde Portal RIM.');
  var perfil = pamAuthPerfil_(u.email);
  if(u.portal_sid){var central=rimPortalValidarSesion_(u),remoto=rimPortalPerfilCentral_(central);if(u.portal_perfil&&!remoto)throw new Error('SESION_REQUERIDA: Falta la configuración central.');if(remoto)perfil=remoto;}
  if (!isFinite(u.vence) || u.vence <= Date.now() || !perfil || (!u.portal_sid && perfil.nombre !== u.nombre)) {
    if (clave) props.deleteProperty(clave);
    throw new Error('SESION_REQUERIDA: Tu sesión venció.');
  }
  // El rol se deriva del directorio del servidor, nunca del navegador o del cache.
  perfil.vence=u.vence; return perfil;
}
function obtenerSesionPAM(token) { return pamAuthUsuario_(token); }
function cerrarSesionPAM(token) {
  if (typeof token === 'string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token)) {
    PropertiesService.getScriptProperties().deleteProperty(PAM_AUTH_SESION_PREFIJO_ + pamAuthHash_(token));
    CacheService.getScriptCache().remove('pamAuth:sesion:' + pamAuthHash_(token));
  }
  return true;
}
function pamAuthEscape_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }


function pamEquipoActivo_() {
 return PropertiesService.getScriptProperties().getProperty('PAM_EQUIPO_ACTIVO')==='SI';
}
function pamPerfilAcceso_(token) {
 if(typeof token==='string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token))return pamAuthUsuario_(token);
 try {
   pamKommoExigirPropietario_();
   var email=String(Session.getActiveUser().getEmail()).toLowerCase();
   return {email:email,nombre:'Kelvin',rol:'administrador',interno:true,procura:true,data:true,demo:false,real:true};
 }catch(error){throw new Error('SESION_REQUERIDA: Inicia sesión con tu cuenta Google autorizada.');}
}
function obtenerEstadoAccesoPAM() {
 var estado={equipo:pamEquipoActivo_(),real:pamModoReal_()};
 if(estado.real){try{estado.usuario=pamPerfilAcceso_('');}catch(error){}}
 return estado;
}
function activarAccesoEquipoPAM() {
 pamKommoExigirPropietario_();
 if(!pamModoReal_())throw new Error('Activa primero la conexión real con Kommo.');
 pamAuthConfig_();
 PropertiesService.getScriptProperties().setProperty('PAM_EQUIPO_ACTIVO','SI');
 console.log('Acceso de equipo preparado. Publica una nueva versión con ejecución como propietario y configura su URL /exec en el cliente OAuth de Google.');
 return {exito:true};
}
function pamAutorizarObjeto_(o,perfil) {
 if(!perfil.real || perfil.interno)return;
 if(!o || !perfil.embudo_id || String(o.PIPELINE_ID)!==perfil.embudo_id || o.ORIGEN!=='KOMMO')throw new Error('ACCESO_DENEGADO: El cliente no pertenece a tu embudo.');
}
