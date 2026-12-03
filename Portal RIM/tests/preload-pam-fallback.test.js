const {hub,modules}=require('./sso.test.js');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const clean=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const scenario of ['error','datos','sin-pam']){
   hub.setActive('alzurokelvin17@gmail.com');const original=hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps;
   if(scenario==='sin-pam')hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps=['compras'];
   const html=hub.ctx.doGet({parameter:{}}).getContent(),urls=Object.fromEntries(Object.keys(modules).map(a=>[a,hub.ctx.portalUrl_(a)]));
   const ctx=await browser.newContext(),page=await ctx.newPage(),opened={},boots={},errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.clock.install();
   await page.exposeFunction('fallbackRpc',({name,args})=>{try{const r=hub.ctx[name](...args);if(name==='abrirAplicacionPortal')opened[args[0]]=r;return {result:clean(r)};}catch(e){return {error:e.message};}});
   await ctx.addInitScript(()=>{window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const runner=new Proxy({},{get(_o,k){if(k==='withSuccessHandler')return f=>{success=f;return runner};if(k==='withFailureHandler')return f=>{failure=f;return runner};return (...args)=>window.fallbackRpc({name:k,args}).then(r=>r.error?failure({message:r.error}):success(r.result));}});return runner[key];}})}};});
   await page.route('**/*',route=>{
    const url=route.request().url();if(url==='https://fallback-rim.test/')return route.fulfill({body:html,contentType:'text/html'});
    const app=Object.keys(urls).find(a=>url.startsWith(urls[a]+'?'));if(!app)return route.abort();
    const m=modules[app],body=m.ctx.rimPortalRender_(m.file,{parameter:{rim_ticket:new URL(url).searchParams.get('rim_ticket')}}).html;
    boots[app]=JSON.parse(body.match(/window.RIM_PORTAL_BOOTSTRAP=(.*?);</)[1]);
    return route.fulfill({body:'<!doctype html><p>Datos de '+app+' cargados</p><input value="Trabajo conservado">',contentType:'text/html'});
   });
   const tick=async()=>{await page.clock.runFor(1800);await new Promise(r=>setTimeout(r,20));};
   await page.goto('https://fallback-rim.test/');await page.waitForFunction(n=>document.querySelectorAll('iframe').length===n,scenario==='sin-pam'?1:3);
   for(let i=0;i<30&&!boots.compras;i++)await new Promise(r=>setTimeout(r,20));
   await tick();const cf=page.frames().find(f=>f.url().startsWith(urls.compras));assert(cf);
   await cf.evaluate(()=>document.querySelector('input').value='No reiniciar Compras');
   if(scenario==='error')modules.compras.ctx.registrarCargaPortal('ERROR',boots.compras.token);
   if(scenario!=='sin-pam'){
    for(let i=0;i<30&&(!boots.ventas||!boots.pam);i++)await new Promise(r=>setTimeout(r,20));
    modules.ventas.ctx.registrarCargaPortal('LISTO',boots.ventas.token);await tick();assert(await page.locator('#rim-portal-preload').isVisible(),'No se libera antes de la confirmación real de PAM');
    modules.pam.ctx.registrarCargaPortal('LISTO',boots.pam.token);await tick();
    assert.equal(await page.locator('#rim-portal-preload').isVisible(),false,'PAM listo permite continuar aunque Compras siga pendiente');
    assert(await page.locator('.rim-app[data-app=compras] .rim-app-state').textContent().then(t=>t.includes('Confirmación pendiente')));
    await page.locator('.rim-app[data-app=compras]').click();assert.equal(await cf.locator('input').inputValue(),'No reiniciar Compras');
    await page.clock.fastForward(200000);await tick();assert.equal(page.frames().find(f=>f.url().startsWith(urls.compras)),cf,'No se reinicia la interfaz que ya tiene datos');
    assert.equal(await cf.locator('input').inputValue(),'No reiniciar Compras');assert(await page.getByRole('button',{name:'Aplicaciones',exact:true}).isEnabled());
    const cr=JSON.parse(hub.props.get(hub.ctx.PORTAL_CARGA_PREFIJO_+opened.compras.carga_id));assert.notEqual(cr.estado,'LISTO','No se inventa la confirmación de Compras');
    modules.compras.ctx.registrarCargaPortal('LISTO',boots.compras.token);await page.clock.runFor(6000);await tick();assert(await page.locator('.rim-app[data-app=compras] .rim-app-state').textContent().then(t=>!t.includes('pendiente')),'Una confirmación tardía se reconoce sin reiniciar Compras');
   }else{
    assert(await page.locator('#rim-portal-preload').isVisible(),'Sin permiso PAM no se inventa su confirmación');modules.compras.ctx.registrarCargaPortal('LISTO',boots.compras.token);await tick();assert.equal(await page.locator('#rim-portal-preload').isVisible(),false);
   }
   assert.deepEqual(errors,[]);await ctx.close();hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps=original;console.log('Salida por PAM: '+scenario+' OK.');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
