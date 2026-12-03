// Regresión: la precarga debe moverse incluso si CSS desactiva animaciones.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {hub,root}=require('./sso.test.js');
const html=fs.readFileSync(path.join(root,'Portal RIM/Portal.html'),'utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const reducedMotion of ['no-preference','reduce']){
   hub.setActive('alzurokelvin17@gmail.com');
   const ctx=await browser.newContext({viewport:{width:1365,height:900},reducedMotion}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.install();
   await page.exposeFunction('motionRpc',({name,args})=>{try{return {result:JSON.parse(JSON.stringify(hub.ctx[name](...args)))}}catch(e){return {error:e.message}}});
   await ctx.addInitScript(()=>{window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const runner=new Proxy({},{get(_o,k){if(k==='withSuccessHandler')return fn=>{success=fn;return runner};if(k==='withFailureHandler')return fn=>{failure=fn;return runner};return (...args)=>window.motionRpc({name:k,args}).then(r=>r.error?failure({message:r.error}):success(r.result));}});return runner[key];}})}};});
   await ctx.route('**/*',r=>r.fulfill({contentType:'text/html',body:r.request().url()==='https://motion-rim.test/'?html:'<!doctype html><html><body>Datos pendientes</body></html>'}));
   await page.goto('https://motion-rim.test/');await page.waitForSelector('#rim-portal-preload:not([hidden])');
   await page.addStyleTag({content:'*{animation:none!important;transition:none!important}'});
   await page.clock.runFor(120);const rotor=page.locator('.rim-preload-rotor'),luz=page.locator('.rim-preload-light').first();
   const antes=await rotor.evaluate(e=>[e.getCTM().a,e.getCTM().b,e.getCTM().c,e.getCTM().d]);await page.clock.runFor(450);assert.notDeepEqual(await rotor.evaluate(e=>[e.getCTM().a,e.getCTM().b,e.getCTM().c,e.getCTM().d]),antes,'La matriz visible del piñón gira sin depender de CSS');
   const centro=()=>rotor.locator('circle').evaluate(e=>{const p=new DOMPoint(64,64).matrixTransform(e.getScreenCTM());return {x:p.x,y:p.y};});const fijo=await centro();for(let n=0;n<4;n++){await page.clock.runFor(600);const c=await centro();assert(Math.hypot(c.x-fijo.x,c.y-fijo.y)<1,'El piñón rota sin orbitar fuera de su centro');}
   const colores=[await luz.evaluate(e=>getComputedStyle(e).backgroundColor)];
   const progreso=await page.locator('#rim-preload-percent').textContent();
   for(let i=0;i<2;i++){await page.clock.runFor(4000);colores.push(await luz.evaluate(e=>getComputedStyle(e).backgroundColor));}
   assert.equal(new Set(colores).size,3,'El fondo alterna violeta, turquesa y verde');assert.equal(await page.locator('#rim-preload-percent').textContent(),progreso,'El reloj visual no inventa progreso');
   assert(await luz.evaluate(e=>!!e.style.transform),'Las luces se desplazan');
   if(reducedMotion==='reduce'){
    assert(await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches));
    await page.screenshot({path:'/tmp/portal-rim-movimiento-activo.png'});
    await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await page.locator('.rim-preload-exit').click();await page.waitForSelector('#rim-portal-preload[hidden]',{state:'attached'});
   const detenido=await rotor.getAttribute('transform');await page.clock.runFor(500);assert.equal(await rotor.getAttribute('transform'),detenido,'Se detiene al salir de la precarga');
   assert.deepEqual(errors,[]);await ctx.close();
  }
  console.log('Precarga real: giro y luces con movimiento reducido y CSS desactivado; tres colores, progreso independiente, móvil y limpieza al salir: OK.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
