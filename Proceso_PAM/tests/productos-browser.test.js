const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {realEnvironment,basic,procure}=require('./kommo-real.test.js');
(async()=>{
 const e=realEnvironment(),h=e.book.getSheetByName('Productos');h.rows=[Array(16).fill('CABECERA'),['6204 SKF','SKF',20,47,14,'','RODAMIENTO',3,4,5,10,9,'','','PRV-001','NO'],['6206 SKF','SKF',30,62,16,'','RODAMIENTO',6,7,8,11,10,'','','PRV-001','NO']];h.formulas.clear();for(let r=2;r<=3;r++)for(const c of [13,14])h.formulas.set(r+':'+c,'=ROUND(RC[-2]*1.22,2)');
 e.ctx.activarPilotoRealPAM();const solicitud=e.ctx.guardarSolicitudPAM({...basic(),lead_id:'3001'});let p=e.ctx.obtenerDatosTableroPAM().lista.find(p=>p.id===solicitud.id);e.ctx.guardarProcuraPAM(procure(p));
 const html=fs.readFileSync('Proceso_PAM/PAM.html','utf8'),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const llamadas=[];let liberarPublicacion,retener=true,datosPublicacion;const page=await browser.newPage({viewport:{width:1280,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('pamTest',async({name,args})=>{llamadas.push(name);if(name==='publicarPAMPrueba'){datosPublicacion=args[0];if(retener){retener=false;await new Promise(resolve=>liberarPublicacion=resolve);return {error:'Conexión interrumpida antes de escribir'};}}try{return {result:JSON.parse(JSON.stringify(e.ctx[name](...args)))}}catch(error){return {error:error.message}}});
 await page.addInitScript(()=>{window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const r=new Proxy({},{get(_a,k){if(k==='withSuccessHandler')return f=>{success=f;return r};if(k==='withFailureHandler')return f=>{failure=f;return r};if(k==='obtenerOrdenProductosPAM'&&window.pamSimularVersionAnterior)return undefined;return (...args)=>window.pamTest({name:k,args}).then(a=>a.error?failure({message:a.error}):success(a.result));}});return r[key];}})}};});
 await page.route('https://pam-productos.test/',r=>r.fulfill({body:html,contentType:'text/html'}));await page.goto('https://pam-productos.test/');
 await page.waitForFunction(()=>pamAccesoListo&&!pamCargando&&solicitudesPAM.length>0);await page.evaluate(()=>pamAnticiparLecturas());await page.waitForFunction(()=>pamCatalogoCache && !pamClientesEnCurso.size);
 const contactosAntes=llamadas.filter(n=>n==='obtenerClienteKommoPAM').length;
 await page.evaluate(()=>pamAbrirSolicitudLead('3001'));await page.waitForFunction(()=>!pamClientePendiente);
 assert.equal(await page.locator('#pam-buscar-cliente').count(),0);assert.equal(await page.locator('#pam-selector-cliente').isVisible(),false);assert.equal(await page.locator('#new-lead').inputValue(),'3001');
 await page.evaluate(()=>cerrarModal('modal-solicitud'));await page.evaluate(()=>pamAbrirSolicitudLead('3001'));await page.waitForFunction(()=>!pamClientePendiente);
 assert.equal(llamadas.filter(n=>n==='obtenerClienteKommoPAM').length,contactosAntes,'Se reutiliza el contacto ya precargado');await page.evaluate(()=>cerrarModal('modal-solicitud'));
 await page.evaluate(()=>{
  const j={datos:{codigo_maestro:'6205 SKF',productos_revision:'anterior'},antes:'6204 SKF',despues:'6206 SKF'};
  pamActualizarUbicacionTrabajo(j,{revision:'nueva',items:[{codigo:'6203 SKF',fila:2},{codigo:'6204 SKF',fila:3},{codigo:'6206 SKF',fila:4}]});
  if(j.datos.productos_fila!=='4' || j.datos.productos_revision!=='nueva')throw Error('Se perdió el hueco confirmado');
  let rechazo=false;try{pamActualizarUbicacionTrabajo(j,{revision:'otra',items:[{codigo:'6204 SKF',fila:2},{codigo:'6205 FAG',fila:3},{codigo:'6206 SKF',fila:4}]});}catch(e){rechazo=/CATALOGO_POSICION/.test(e.message);}if(!rechazo)throw Error('Debe pedir revisar si cambiaron los vecinos');
 });
 const catalogosAntes=llamadas.filter(n=>n==='obtenerOrdenProductosPAM').length;
 await page.locator('#tab-procura').click();await page.getByRole('button',{name:'Preparar producto',exact:true}).click();await page.waitForFunction(()=>pamOrdenProducto);
 assert.equal(llamadas.filter(n=>n==='obtenerOrdenProductosPAM').length,catalogosAntes,'El formulario reutiliza el orden precargado');
 await page.locator('#data-codigo').fill('6205 SKF');await page.locator('#data-marca').fill('SKF');await page.locator('#data-mayor-bcv').fill('20');await page.locator('#data-mayor-div').fill('18');
 await page.waitForFunction(()=>pamOrdenProducto && pamFilaProducto===3);
 assert.match(await page.locator('#pam-producto-anterior').textContent(),/6204 SKF/);assert.match(await page.locator('#pam-producto-siguiente').textContent(),/6206 SKF/);assert.equal(await page.locator('#pam-producto-centro').textContent(),'6205 SKF');
 assert.equal(await page.getByRole('button',{name:'Publicar en Ventas',exact:true}).isEnabled(),false);
 await page.evaluate(()=>window.pamSimularVersionAnterior=true);await page.getByRole('button',{name:'Actualizar orden del catálogo',exact:true}).click();await page.waitForFunction(()=>document.getElementById('pam-producto-estado').textContent.includes('PAM_VERSION'));
 assert.match(await page.locator('#pam-producto-estado').textContent(),/obtenerOrdenProductosPAM/);assert.equal(await page.getByRole('button',{name:'Publicar en Ventas',exact:true}).isEnabled(),false);
 await page.evaluate(()=>window.pamSimularVersionAnterior=false);await page.getByRole('button',{name:'Actualizar orden del catálogo',exact:true}).click();await page.waitForFunction(()=>pamOrdenProducto&&pamFilaProducto===3);

 await page.locator('#data-codigo').fill('6204 SKF');await page.waitForFunction(()=>document.getElementById('pam-producto-tipo').textContent==='Producto existente');
 assert.equal(await page.getByRole('button',{name:'Confirmar producto existente',exact:true}).isVisible(),true);assert.equal(await page.locator('#pam-producto-fila').inputValue(),'2');assert.match(await page.locator('#pam-producto-siguiente').textContent(),/6206 SKF/);
 await page.locator('#data-codigo').fill('6205 SKF');await page.waitForFunction(()=>document.getElementById('pam-producto-tipo').textContent==='Nuevo producto'&&pamFilaProducto===3);
 await page.locator('#pam-producto-rueda').focus();await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#pam-producto-fila').inputValue(),'4');await page.keyboard.press('ArrowUp');assert.equal(await page.locator('#pam-producto-fila').inputValue(),'3');
 await page.locator('#pam-producto-confirmar').check();assert.equal(await page.getByRole('button',{name:'Publicar en Ventas',exact:true}).isEnabled(),true);
 for(const width of [390,320]){await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await page.locator('#pam-producto-centro').isVisible());}await page.setViewportSize({width:1280,height:1050});await page.locator('#pam-producto-rueda').scrollIntoViewIfNeeded();
 const artefacts=process.env.RIM_ARTIFACT_DIR||'/tmp';await page.screenshot({path:path.join(artefacts,'pam-productos-selector.png'),fullPage:true});
 const lecturasAntes=llamadas.filter(n=>n==='obtenerDatosTableroPAM').length;
 await page.getByRole('button',{name:'Publicar en Ventas',exact:true}).click();
 await page.waitForFunction(()=>!pamGuardando&&pamProcesandoProductos&&!document.getElementById('modal-data').open);
 assert.equal(h.rows.length,3,'La ventana se cierra antes de que termine la escritura');assert.equal(await page.evaluate(()=>pamTrabajosProductos.length),1);
 assert.match(await page.locator('#lista-EN_DATA').textContent(),/Registrando en Productos/);
 await page.evaluate(id=>abrirPaseDemo(id),solicitud.id);assert.equal(await page.locator('#modal-estado').isVisible(),false);
 await page.locator('#buscador-pam').fill('SKF');await page.locator('#buscador-pam').fill('');
 liberarPublicacion();await page.waitForFunction(()=>!pamProcesandoProductos&&pamTrabajosProductos.some(j=>j.estado==='revisar'));
 assert.equal(h.rows.length,3);assert.match(await page.locator('#lista-pendientes').textContent(),/Conexión interrumpida/);
 await page.getByRole('button',{name:'Reintentar',exact:true}).click();await page.waitForFunction(()=>!pamProcesandoProductos&&solicitudesPAM.some(p=>p.publicado_productos));
 assert.deepEqual(h.rows.slice(1).map(f=>f[0]),['6204 SKF','6205 SKF','6206 SKF']);assert.equal(e.sheetsAPI.metadata.length,1);assert.match(await page.locator('#lista-DISPONIBLE').textContent(),/Publicado en el catálogo de Ventas/);

 assert.equal(llamadas.filter(n=>n==='obtenerDatosTableroPAM').length,lecturasAntes,'La confirmación actualiza la tarjeta sin recargar todos los embudos');
 assert.equal(await page.getByRole('button',{name:'Publicar ficha en Ventas',exact:true}).count(),0);
 // Recarga con una copia local antigua de un envío confirmado: se reusa el mismo ID.
 await page.evaluate(datos=>localStorage.setItem(pamScopeProductos,JSON.stringify([{datos,estado:'registrando'}])),datosPublicacion);
 await page.reload();await page.waitForFunction(()=>pamAccesoListo&&!pamCargando&&!pamProcesandoProductos&&solicitudesPAM.some(p=>p.publicado_productos));
 assert.equal(e.sheetsAPI.batches,1);assert.equal(await page.evaluate(()=>pamTrabajosProductos.length),0);
 await page.locator('#tab-procura').click();
 // Reproduce un envío local antiguo, aunque el servidor ya confirmó la fila.
 const op=e.book.getSheetByName('PAM_Operaciones').rows.find(r=>r[1]==='PUBLICAR_PRUEBA');
 await page.evaluate(({id,operacion})=>pamGuardarPendiente({nombre:'publicarPAMPrueba',datos:{id,operacion}}),{id:solicitud.id,operacion:op[0]});
 await page.getByRole('button',{name:'Mover a Ya disponible',exact:true}).click();await page.locator('#form-estado [name=confirmar_disponibilidad]').check();
 await page.getByRole('button',{name:'Confirmar pase en Kommo',exact:true}).click();
 await page.waitForFunction(()=>!pamProcesandoAcciones&&!pamColaAcciones.length&&!document.getElementById('modal-estado').open);
 assert.equal(await page.evaluate(()=>pamPendienteLocal),null);assert.equal(e.sheetsAPI.batches,1);
 assert(await page.evaluate(()=>solicitudesPAM.some(p=>p.lead_id==='3001' && p.estado_cliente==='Ya disponible')));
 await page.evaluate(id=>confirmarAlojamiento(id),solicitud.id);await page.waitForFunction(()=>!pamProcesandoAcciones&&!pamColaAcciones.length);assert(await page.evaluate(id=>solicitudesPAM.some(p=>p.id===id&&p.confirmado&&p.drd_etapa==='YA_DISPONIBLE'),solicitud.id),'Después del pase se conserva la versión actual y se puede continuar sin esperar otra recarga');
 assert.deepEqual(errors,[]);console.log('Navegador: sugerencia entre referencias, rueda por teclado, confirmación obligatoria, inserción simulada, precarga, formulario sin búsqueda, registro no bloqueante, recarga sin duplicados y pase confirmado: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
