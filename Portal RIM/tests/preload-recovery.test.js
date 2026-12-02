const {hub,modules,root}=require('./sso.test.js');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync(path.join(root,'Portal RIM/Portal.html'),'utf8'),clean=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const scenario of ['transient','stalled','bounded']){
  hub.setActive('alzurokelvin17@gmail.com');
  const ctx=await browser.newContext({viewport:{width:1280,height:900}}),page=await ctx.newPage(),errors=[],opened={ventas:[],compras:[],pam:[]},reads={};let mode=scenario,pollFailed=false,releaseError,releaseProvider;
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);await page.clock.install();
  const urls=Object.fromEntries(Object.keys(modules).map(a=>[a,hub.ctx.portalUrl_(a)]));
  await ctx.exposeFunction('recoveryRpc',async({app,name,args})=>{
   try{
    if(app==='portal'){
     if(name==='consultarPrecargaPortal'&&scenario==='transient'&&!pollFailed){pollFailed=true;return {error:'Fallo temporal al consultar el progreso'};}
     const r=hub.ctx[name](...args);if(name==='abrirAplicacionPortal')opened[args[0]].push(r);return {result:clean(r)};
    }
    const m=modules[app];reads[name]=(reads[name]||0)+1;
    if(app==='compras'&&scenario==='transient'){
     if(name==='obtenerSesionCompras'&&reads[name]===1)return {error:'PORTAL_NO_DISPONIBLE: interrupción temporal'};
     if(name==='obtenerProveedores'&&reads[name]===1)return await new Promise(resolve=>releaseProvider=()=>resolve({result:{proveedores:[]}}));
     if(name==='obtenerComentariosCompras'&&reads[name]===1)return {error:'Comentarios temporalmente no disponibles'};
     if(name==='registrarCargaPortal'&&args[0]==='ERROR'&&!releaseError)return await new Promise(resolve=>releaseError=()=>resolve({result:clean(m.ctx[name](...args))}));
    }
    if(name===m.getSession||name==='registrarCargaPortal')return {result:clean(m.ctx[name](...args))};
    if(name==='obtenerSolicitudesCompras')return {result:{activas:[],operacionesPendientes:[]}};
    if(name==='obtenerProveedores')return {result:{proveedores:[]}};
    if(name==='obtenerComentariosCompras')return {result:{comentarios:[],cursor:1}};
    return {result:{exito:true}};
   }catch(e){return {error:e.message};}
  });
  await ctx.addInitScript(({urls})=>{
   const app=Object.keys(urls).find(a=>location.href.startsWith(urls[a]))||'portal';
   if(app==='compras')Object.defineProperty(document,'hidden',{get:()=>true});
   window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const r=new Proxy({},{get(_o,k){if(k==='withSuccessHandler')return f=>{success=f;return r};if(k==='withFailureHandler')return f=>{failure=f;return r};return (...args)=>window.recoveryRpc({app,name:k,args}).then(v=>v.error?failure({message:v.error}):success(v.result));}});return r[key];}})}};
  },{urls});
  await ctx.route('**/*',route=>{
   const url=route.request().url();if(url==='https://recovery-rim.test/')return route.fulfill({body:html,contentType:'text/html'});
   const app=Object.keys(urls).find(a=>url.startsWith(urls[a]+'?'));if(!app)return route.abort();
   const m=modules[app],ticket=new URL(url).searchParams.get('rim_ticket');let body=m.ctx.rimPortalRender_(m.file,{parameter:{rim_ticket:ticket}}).html;
   const boot=JSON.parse(body.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);
   if(app==='compras'&&((mode==='stalled'&&opened.compras.length===1)||mode==='bounded'))body='<!doctype html><meta charset="UTF-8"><p>Sin respuesta inicial</p>';
   else if(app==='compras')body=body.replace(/<script\b[^>]*src=[^>]*><\/script>/g,'').replace(/<link[^>]+>/g,'')+'<style>.hidden{display:none!important}</style>';
   else body='<!doctype html><meta charset="UTF-8"><p>Aplicación preparada</p><script>window.estadoConservado="edición en curso";google.script.run.withSuccessHandler(function(){}).withFailureHandler(function(){}).registrarCargaPortal("LISTO",'+JSON.stringify(boot.token)+');</script>';
   return route.fulfill({body,contentType:'text/html'});
  });
  await page.goto('https://recovery-rim.test/');await page.waitForFunction(()=>document.querySelectorAll('#rim-portal-frames iframe').length===3);
  await page.frameLocator('iframe[title="Maestro de Ventas"]').locator('p').waitFor({state:'attached'});await page.frameLocator('iframe[title="Proceso PAM"]').locator('p').waitFor({state:'attached'});
  const sf=page.frames().find(f=>f.url().startsWith(urls.ventas)),pf=page.frames().find(f=>f.url().startsWith(urls.pam));
  async function tick(ms){await page.clock.runFor(ms);await new Promise(r=>setTimeout(r,15));}
  if(scenario==='transient'){
   for(let i=0;i<30&&await page.locator('#rim-portal-preload').isVisible();i++)await tick(2500);
   assert.equal(await page.locator('#rim-portal-preload').isVisible(),false,'Las lecturas y la notificación se recuperan con el módulo oculto');
   assert(reads.obtenerSesionCompras>=2);assert(reads.obtenerProveedores>=2);assert(reads.obtenerComentariosCompras>=2);assert.equal(reads.obtenerSolicitudesCompras,1,'No se repiten los pedidos que ya cargaron');assert.equal(opened.compras.length,1,'La recuperación de lecturas conserva el marco');
   assert(releaseError&&releaseProvider);releaseError();releaseProvider();await tick(2000);
  }else{
   await tick(3000);
   for(let i=0;i<(scenario==='bounded'?3:1);i++){await page.clock.fastForward(160000);await tick(4000);}
   if(scenario==='bounded'){
    assert.equal(opened.compras.length,3,'Hay sólo dos reaperturas automáticas');assert.equal(await page.locator('#rim-portal-preload').isVisible(),true);assert(await page.locator('#rim-preload-retry').isEnabled());
    await page.clock.fastForward(200000);await tick(2000);assert.equal(opened.compras.length,3,'No hay bucle de reapertura infinito');
    mode='healthy';await page.locator('#rim-preload-retry').click();
   }
   for(let i=0;i<8&&await page.locator('#rim-portal-preload').isVisible();i++)await tick(2500);
   assert.equal(await page.locator('#rim-portal-preload').isVisible(),false,'Se recupera sólo la aplicación detenida');
  }
  const record=JSON.parse(hub.props.get(hub.ctx.PORTAL_CARGA_PREFIJO_+opened.compras.at(-1).carga_id));assert.equal(record.estado,'LISTO','Un ERROR tardío no degrada LISTO');
  assert.equal(opened.ventas.length,1);assert.equal(opened.pam.length,1);assert.equal(page.frames().find(f=>f.url().startsWith(urls.ventas)),sf);assert.equal(page.frames().find(f=>f.url().startsWith(urls.pam)),pf);assert.equal(await sf.evaluate(()=>window.estadoConservado),'edición en curso');
  assert.deepEqual(errors,[]);await ctx.close();console.log('Precarga recuperable: '+scenario+' OK.');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
