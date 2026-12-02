const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {hub,owner,board,calls,l1,l2,cid}=require('./trello.test.js');
board.cards[0].name='<img src=x onerror=window.trelloXss=1>';board.cards[0].labels=[{name:'<svg onload=window.trelloXss=1>',color:'purple'}];
const html=hub.ctx.doGet({parameter:{}}).getContent(),clean=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await b.newPage({viewport:{width:1365,height:900}}),errors=[],rpcs=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('trelloTest',({name,args})=>{rpcs.push(name);try{
  if(name==='restaurarSesionPortal')return {result:{token:owner,usuario:clean(hub.ctx.obtenerSesionPortal(owner))}};
  if(name==='obtenerPortal'){const res=clean(hub.ctx.obtenerPortal(args[0]));res.apps=res.apps.filter(a=>a.id==='trello');return {result:res};}
  return {result:clean(hub.ctx[name](...args))};
 }catch(e){return {error:e.message}}});
 await page.addInitScript(()=>{window.google={script:{run:new Proxy({},{get(_t,key){let success,failure;const r=new Proxy({},{get(_o,k){if(k==='withSuccessHandler')return f=>{success=f;return r};if(k==='withFailureHandler')return f=>{failure=f;return r};return (...args)=>window.trelloTest({name:k,args}).then(a=>a.error?failure({message:a.error}):success(a.result));}});return r[key];}})}};});
 await page.route('https://trello-rim.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));await page.goto('https://trello-rim.test/');
 await page.getByRole('button',{name:/Trello/}).filter({has:page.locator('.rim-app-icon')}).click();
 await page.locator('[data-tarjeta="'+cid+'"]').waitFor();assert.equal(await page.locator('#rim-portal-frames iframe').count(),0,'Trello es un panel nativo');assert(!rpcs.includes('abrirAplicacionPortal'),'No usa un pase Apps Script ni bloquea la precarga');
 await page.getByRole('button',{name:'+ Nueva tarjeta',exact:true}).click();const form=page.locator('.rim-trello-dialog[open] form');await form.locator('[name=nombre]').fill('Validación desde Portal');await form.locator('[name=descripcion]').fill('Comparar precios sin salir de RIM');await form.locator('[name=lista]').selectOption(l1);await form.getByRole('button',{name:'Crear tarjeta',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
 assert.equal(await page.evaluate(()=>window.trelloXss),undefined,'Los títulos y etiquetas son texto');
 const created=board.cards.find(c=>c.name==='Validación desde Portal');assert(created);await page.locator('[data-tarjeta="'+created.id+'"]').waitFor();
 await page.locator('[data-tarjeta="'+created.id+'"]').click();await page.getByRole('combobox',{name:'Lista de destino'}).selectOption(l2);await page.getByRole('button',{name:'Mover tarjeta',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));assert.equal(created.idList,l2);
 await page.getByRole('searchbox',{name:'Buscar tarjetas'}).fill('NO EXISTE');assert.equal(await page.locator('.rim-trello-card').count(),0);await page.getByRole('searchbox',{name:'Buscar tarjetas'}).fill('');
 await page.locator('[data-tarjeta="'+created.id+'"]').waitFor();await page.screenshot({path:'/tmp/portal-rim-trello.png',fullPage:true});
 for(const width of [390,320]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'El desplazamiento del tablero queda dentro del panel');}
 await page.locator('.rim-brand').click();await page.getByRole('button',{name:/Trello/}).filter({has:page.locator('.rim-app-icon')}).click();await page.locator('[data-tarjeta="'+created.id+'"]').waitFor();assert.equal(calls.filter(c=>c.opts.method==='post'&&JSON.parse(c.opts.payload).name==='Validación desde Portal').length,1);
 await page.locator('[data-tarjeta="'+created.id+'"]').click();await page.getByRole('combobox',{name:'Lista de destino'}).selectOption(l1);
 const before=board.cards.length;hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps=hub.ctx.PORTAL_PERFILES_['alzurokelvin17@gmail.com'].apps.filter(a=>a!=='trello');await page.getByRole('button',{name:'Mover tarjeta',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.rim-trello-card').length===0);assert.equal(await page.locator('.rim-trello-description').count(),0,'La revocación elimina también los detalles del diálogo');assert.equal(board.cards.length,before,'Revocar el permiso limpia la vista sin modificar Trello');
 assert.deepEqual(errors,[]);console.log('Trello navegador: panel nativo, crear, mover, búsqueda, estado conservado, móvil y revocación: OK.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
