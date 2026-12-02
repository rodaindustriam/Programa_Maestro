// Verificación opcional: requiere Playwright y Chromium disponibles.
const {context,hub,modules,settings,root}=require('./sso.test.js');
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const artifacts=process.env.RIM_ARTIFACT_DIR||os.tmpdir();fs.mkdirSync(artifacts,{recursive:true});
const portalHTML=fs.readFileSync(path.join(root,'Portal RIM/Portal.html'),'utf8');
const clean=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const blockStorage of [false,true]){
   hub.setActive('alzurokelvin17@gmail.com');
   let releaseData,failBuy=blockStorage;const dataGate=new Promise(resolve=>releaseData=resolve);
   const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage(),errors=[],authCalls=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
   const urls=Object.fromEntries(Object.keys(modules).map(id=>[id,hub.ctx.portalUrl_(id)]));
   await ctx.exposeFunction('rimTestRpc',async ({app,name,args})=>{
    try{
     if(app==='portal'){authCalls.push(name);return {result:clean(hub.ctx[name](...args))};}
     const m=modules[app];
     if(name==='registrarCargaPortal')return {result:clean(m.ctx.registrarCargaPortal(...args))};
     if(app==='compras' && name==='obtenerSolicitudesCompras'){await dataGate;if(failBuy)return {error:'Fallo de conexión simulado'};}
     if(name===m.getSession)return {result:clean(m.ctx[name](...args))};
     if(app==='pam' && name==='obtenerEstadoAccesoPAM')return {result:{real:true,equipo:true}};
     if(app==='pam' && name==='obtenerDatosTableroPAM')return {result:{exito:true,modo:'KOMMO_REAL',perfil:m.ctx.obtenerSesionPAM(args[0]),kommo_conectado:true,lista:[],proveedores:[],embudos:[],asesoras:[],pendientes:[]}};
     if(app==='ventas' && name==='obtenerInventario')return {result:[{item:'605-ZZR FAG',marca:'FAG',stock_maracay:84,stock_el_tigre:20,med_interna:5,med_externa:14,ancho:5,precio_bcv:3.83,precio_divisa:2.95,bcv_detal:4.2,divisa_detal:3.25,prv:'PRV-101',tiempo_entrega:'1 día',descripcion:'Rodamiento para mantenimiento industrial.'},{item:'604-2RS1/C3 SKF',marca:'SKF',stock_maracay:0,stock_el_tigre:0,med_interna:4,med_externa:12,ancho:4,precio_bcv:2.28,precio_divisa:1.75,bcv_detal:2.51,divisa_detal:1.95,prv:'PRV-202',tiempo_entrega:'30 días',descripcion:'Rodamiento de precisión industrial.'}]};
     if(name==='obtenerTasaBCVOficial')return {result:{exito:true,tasa:500}};
     if(name==='obtenerComentariosYEstadoTickets')return {result:{exito:true,tickets:[],comentarios:[]}};
     if(name==='obtenerSolicitudesCompras')return {result:{activas:[],operacionesPendientes:[]}};
     if(name==='obtenerProveedores')return {result:{proveedores:[]}};
     if(name==='obtenerComentariosCompras')return {result:{comentarios:[],notificaciones:[],siguiente:0}};
     return {result:{exito:true}};
    }catch(error){return {error:error.message};}
   });
   await ctx.addInitScript(({urls,blockStorage})=>{
    const app=Object.keys(urls).find(id=>location.href.startsWith(urls[id]))||'portal';
    if(blockStorage && app!=='portal')for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{get(){throw new DOMException('Storage blocked','SecurityError')}});
    window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const runner=new Proxy({},{get(_o,k){if(k==='withSuccessHandler')return fn=>{success=fn;return runner};if(k==='withFailureHandler')return fn=>{failure=fn;return runner};return (...args)=>window.rimTestRpc({app,name:k,args}).then(r=>r.error?failure({message:r.error}):success(r.result));}});return runner[key];}})}};
   },{urls,blockStorage});
   await ctx.route('**/*',async route=>{
    const url=route.request().url();if(url==='https://portal-rim.test/')return route.fulfill({body:portalHTML,contentType:'text/html'});
    const app=Object.keys(urls).find(id=>url.startsWith(urls[id]+'?'));
    if(app){
     const ticket=new URL(url).searchParams.get('rim_ticket'),m=modules[app];let html=m.ctx.rimPortalRender_(m.file,{parameter:{rim_ticket:ticket}}).html;
     html=html.replace('<script src="https://cdn.tailwindcss.com"></script>',()=>'<style>'+(fs.existsSync(path.join(root,'../work/'+(app==='ventas'?'ventas':'compras')+'-tailwind.css'))?fs.readFileSync(path.join(root,'../work/'+(app==='ventas'?'ventas':'compras')+'-tailwind.css'),'utf8'):'.hidden{display:none!important}')+'</style>');
     html=html.replace(/<script src="[^"]*"><\/script>/g,'').replace(/<link[^>]+>/g,'');
     fs.writeFileSync(path.join(artifacts,'rim-sso-'+app+'.html'),html);return route.fulfill({body:html,contentType:'text/html'});
    }
    return route.abort();
   });
   await page.goto('https://portal-rim.test/');
   await page.waitForSelector('#rim-portal-preload:not([hidden])');
   await page.waitForFunction(()=>document.querySelectorAll('#rim-portal-frames iframe').length===3);
   await page.waitForFunction(()=>document.querySelector('[data-app-load="ventas"]')?.dataset.state==='LISTO' && document.querySelector('[data-app-load="pam"]')?.dataset.state==='LISTO');
   assert.equal(await page.locator('#rim-portal-preload').isVisible(),true);
   const percent=Number((await page.locator('#rim-preload-percent').textContent()).replace('%',''));assert(percent>0 && percent<100,'No se muestra 100% con datos pendientes');
   assert.equal(await page.locator('.rim-topbar').evaluate(el=>el.inert),true,'Navegación bloqueada durante precarga');
   const beforeRetry=page.frames().find(f=>f.url().startsWith(urls.ventas));
   if(!blockStorage)await page.screenshot({path:path.join(artifacts,'portal-rim-precarga.png'),fullPage:true});
   releaseData();
   if(blockStorage){await page.waitForFunction(()=>document.querySelector('[data-app-load="compras"]')?.dataset.state==='ERROR');assert(Number((await page.locator('#rim-preload-percent').textContent()).replace('%',''))<100);failBuy=false;await page.locator('#rim-preload-retry').click();}
   await page.waitForFunction(()=>document.getElementById('rim-portal-preload').hidden);
   assert.equal(await page.locator('#rim-preload-percent').textContent(),'100%');assert.equal(page.frames().find(f=>f.url().startsWith(urls.ventas)),beforeRetry,'Reintentar conserva las aplicaciones ya preparadas');
   await page.waitForSelector('#rim-portal-main:not([hidden])');
   assert.equal(await page.locator('.rim-app').count(),6);assert.equal(await page.locator('.rim-app[disabled]').count(),1);assert.equal(await page.locator('#rim-portal-login').isVisible(),false);
   await page.screenshot({path:path.join(artifacts,'portal-rim-sso.png'),fullPage:true});
   await page.locator('[data-app="ventas"]').first().click();const sales=page.frameLocator('iframe[title="Maestro de Ventas"]');
   await page.waitForFunction(()=>document.querySelectorAll('#rim-portal-frames iframe').length===3);
   const sf=()=>page.frames().find(f=>f.url().startsWith(urls.ventas));await page.waitForFunction(()=>!!document.querySelector('iframe'));
   await sales.locator('#rim-identidad').filter({hasText:'Kelvin'}).waitFor({state:'attached'});assert.equal(await sales.locator('.rim-ventas-brand').isVisible(),false);assert.equal(await sales.locator('.rim-ventas-intro').isVisible(),false);assert.equal(await sales.locator('#rim-cabecera .rim-ventas-heading-actions').count(),1);
   assert.equal(await page.locator('.rim-work-toolbar').count(),0);assert.equal(await page.locator('.rim-topbar #rim-portal-reload').count(),1);
   await page.screenshot({path:path.join(artifacts,'portal-rim-ventas-integrado.png'),fullPage:true});
   const y=await sales.locator('.product-card').first().evaluate(el=>el.getBoundingClientRect().top);const frameY=await page.locator('iframe[title="Maestro de Ventas"]').evaluate(el=>el.getBoundingClientRect().top);assert(y+frameY<300,'Productos visibles en la parte superior');
   const salesFrame=sf();assert.equal(await salesFrame.evaluate(()=>!!rimUsuario),true);await salesFrame.evaluate(()=>window.ssoPruebaConservada='edición en curso');
   await page.locator('.rim-brand').click();await page.locator('[data-app="compras"]').first().click();
   const buy=page.frameLocator('iframe[title="Maestro de Compras"]');await buy.locator('#lbl-usuario-conectado').filter({hasText:'Kelvin'}).waitFor({state:'attached'});assert.equal(await buy.locator('.rim-compras-topbar').isVisible(),false);assert.equal(await buy.locator('.rim-compras-intro').isVisible(),false);assert.equal(await buy.locator('.rim-compras-tabs .rim-compras-actions').count(),1);await buy.locator('#overlay-login').waitFor({state:'hidden'});if(!blockStorage)await page.screenshot({path:path.join(artifacts,'portal-rim-compras-integrado.png'),fullPage:true});
   await page.locator('.rim-brand').click();await page.locator('[data-app="pam"]').first().click();
   const pam=page.frameLocator('iframe[title="Proceso PAM"]');await pam.locator('#pam-user').filter({hasText:'Kelvin'}).waitFor({state:'attached'});assert.equal(await pam.locator('header.topbar').isVisible(),false);assert.equal(await pam.locator('.rim-pam-intro').isVisible(),false);assert.equal(await pam.locator('.view-tabs .actions').count(),1);assert.equal(await pam.locator('#pam-login').isVisible(),false);if(!blockStorage)await page.screenshot({path:path.join(artifacts,'portal-rim-pam-integrado.png'),fullPage:true});
   await page.locator('.rim-brand').click();await page.locator('[data-app="ventas"]').first().click();assert.equal(await sf().evaluate(()=>window.ssoPruebaConservada),'edición en curso');assert.equal(await page.locator('#rim-portal-frames iframe').count(),3);
   const salesBefore=sf(),buyBefore=page.frames().find(f=>f.url().startsWith(urls.compras));
   const popupPromise=page.waitForEvent('popup');await page.locator('#rim-portal-newtab').click();const standalone=await popupPromise;
   await standalone.locator('#rim-identidad').filter({hasText:'Kelvin'}).waitFor();assert.equal(await standalone.locator('.rim-ventas-intro').isVisible(),true,'Pestaña independiente conserva su cabecera');await standalone.close();
   assert.equal(sf(),salesBefore);assert.equal(await sf().evaluate(()=>window.ssoPruebaConservada),'edición en curso');
   await page.locator('#rim-portal-reload').click();await page.waitForFunction(()=>!document.getElementById('rim-portal-preload').hidden);await page.waitForFunction(()=>document.getElementById('rim-portal-preload').hidden);
   assert.notEqual(sf(),salesBefore,'Reabrir reemplaza solo la aplicación activa');assert.equal(page.frames().find(f=>f.url().startsWith(urls.compras)),buyBefore);
   for(const width of [1024,390,320]){await page.setViewportSize({width,height:900});await page.locator('.rim-brand').click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   await page.screenshot({path:path.join(artifacts,'portal-rim-sso-movil.png'),fullPage:true});
   assert(!authCalls.includes('prepararInicioSesionPortal'),'No hay solicitudes de login adicionales');
   await page.locator('[data-popover="profile"]').click();await page.locator('#rim-portal-popover [data-logout]').click();await page.waitForSelector('#rim-portal-login:not([hidden])');assert.equal(await page.locator('#rim-portal-frames iframe').count(),0);assert.deepEqual(errors,[]);
   await ctx.close();
  }
  console.log('Navegador: precarga bloquea hasta recibir los datos; cabecera única y controles conservados; Portal → Ventas → Compras → PAM sin login adicional; estado conservado al alternar; cierre global; almacenamiento bloqueado; móvil: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
