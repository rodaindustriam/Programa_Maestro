// Mapa real obtenido del diagnóstico de la cuenta rodaindustriam.
// Todavía no sustituye los perfiles demo ni habilita importaciones o movimientos.
// Los IDs de etapa pertenecen a cada embudo; nunca se deducen del texto de una nota.
function pamKommoMapa_() {
  return {
    cuenta_id: '33576515', url: 'https://rodaindustriam.kommo.com',
    embudos: [
      { nombre: 'ELIESKA', pipeline_id: '12197512', usuario_id: '14215348',
        etapas: { pam: '94234904', pam_vip: '108836579', procesando: '108836583', disponible: '94235284' } },
      { nombre: 'YULIANA', pipeline_id: '12050627', usuario_id: '14134652',
        etapas: { pam: '92976143', pam_vip: '108836551', procesando: '108836555', disponible: '105628531' } },
      { nombre: 'JASON', pipeline_id: '11748535', usuario_id: '14215364',
        etapas: { pam: '90370559', pam_vip: '108836455', procesando: '108836459', disponible: '105628647' } },
      { nombre: 'NEIGER', pipeline_id: '12050623', usuario_id: '13599331',
        etapas: { pam: '92976123', pam_vip: '108836447', procesando: '108836451', disponible: '105628851' } }
    ]
  };
}

function pamKommoComprobarMapa_(diagnostico, mapa) {
  if (!diagnostico || !diagnostico.exito || !diagnostico.cuenta ||
      String(diagnostico.cuenta.id) !== mapa.cuenta_id || diagnostico.cuenta.url !== mapa.url) {
    throw new Error('KOMMO_MAPA_CUENTA: El mapa corresponde únicamente a la cuenta rodaindustriam indicada.');
  }
  var errores = [], avisos = [], vistos = {}, filas = [];
  var claves = ['pam', 'pam_vip', 'procesando', 'disponible'];
  mapa.embudos.forEach(function(config) {
    var pipelineId = pamKommoId_(config.pipeline_id);
    if (vistos[pipelineId]) errores.push(config.nombre + ': el embudo está duplicado en el mapa.');
    vistos[pipelineId] = true;
    var pipeline = diagnostico.embudos.find(function(p) { return String(p.id) === pipelineId; });
    if (!pipeline) { errores.push(config.nombre + ': el embudo no aparece en Kommo.'); return; }
    if (pipeline.archivado) errores.push(config.nombre + ': el embudo está archivado.');
    if (pipeline.nombre !== config.nombre) avisos.push('El embudo ' + pipelineId + ' ahora se llama ' + pipeline.nombre + '. Se conserva su ID.');
    var usuario = diagnostico.usuarios.find(function(u) { return String(u.id) === String(config.usuario_id); });
    if (!usuario || usuario.activo !== true) errores.push(config.nombre + ': el usuario configurado no está activo o no se pudo comprobar.');
    var etapas = {}, idsEtapas = {};
    claves.forEach(function(clave) {
      var id = pamKommoId_(config.etapas[clave]);
      if (idsEtapas[id]) errores.push(config.nombre + ': hay etapas duplicadas en el mapa.');
      idsEtapas[id] = true;
      if (id === '142' || id === '143') errores.push(config.nombre + ': una etapa de trabajo apunta a un cierre de Kommo.');
      var etapa = pipeline.etapas.find(function(e) { return String(e.id) === id; });
      if (!etapa) errores.push(config.nombre + ': falta la etapa ' + clave + ' (' + id + ') dentro de su embudo.');
      etapas[clave] = { id: id, nombre: etapa ? etapa.nombre : '' };
    });
    filas.push({ nombre: config.nombre, pipeline_id: pipelineId, usuario_id: String(config.usuario_id), etapas: etapas });
  });
  return { exito: errores.length === 0, modo: 'VALIDACION_MAPA_LECTURA', cuenta_id: mapa.cuenta_id,
    embudos: filas, errores: errores, avisos: avisos };
}

function validarMapeoKommoPAM() {
  // diagnosticarConexionKommoPAM verifica identidad y consulta solo las rutas GET permitidas.
  var diagnostico = diagnosticarConexionKommoPAM();
  var resultado = pamKommoComprobarMapa_(diagnostico, pamKommoMapa_());
  resultado.avisos.forEach(function(a) { console.log('Aviso del mapa: ' + a); });
  if (!resultado.exito) {
    resultado.errores.forEach(function(e) { console.log('Error del mapa: ' + e); });
    throw new Error('KOMMO_MAPA_INVALIDO: Hay inconsistencias; revisa las líneas Error del mapa. No se habilitó ninguna operación.');
  }
  resultado.embudos.forEach(function(p) { console.log('Mapa validado: ' + JSON.stringify(p)); });
  console.log('Mapa de los cuatro embudos validado. Importación y cambios de etapa todavía no activados.');
  return resultado;
}
