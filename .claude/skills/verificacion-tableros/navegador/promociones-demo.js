const RAIZ = require('path').resolve(__dirname, '../../../..');
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1200,height:900}});
const T=[];const ok=(n,c)=>{T.push(!!c);console.log(c?'OK  ':'FALLA',n)};
const store=new Map(),log=[];const cors={'access-control-allow-origin':'*','access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, PUT, DELETE, OPTIONS','content-type':'application/json'};
await ctx.route(/^https?:\/\/(?!file)/,async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.host!=='demanda-api.appalex47.workers.dev')return r.abort();if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
 const parts=u.pathname.split('/').filter(Boolean).slice(1),body=r.request().postData()?JSON.parse(r.request().postData()):{};log.push(m+' '+parts.join('/'));const j=(o,st=200)=>r.fulfill({status:st,headers:cors,body:JSON.stringify(o)});
 if(!parts[0]&&m==='GET')return j({promos:[...store.values()].map(x=>({...x,img:'',tieneArchivo:false}))});
 if(m==='PUT'){store.set(parts[0],{id:parts[0],...body,act:'t'+Math.random()});return j({ok:true,act:store.get(parts[0]).act})}
 if(m==='DELETE'){store.delete(parts[0]);return j({ok:true})}return j({error:'x'},404)});
await ctx.addInitScript(()=>{const q=new Proxy({},{get:(t,k)=>k==='then'?res=>res({data:[],error:null}):()=>q});window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'jwt'}}}),signInAnonymously:async()=>({})},rpc:async n=>({data:n==='tablero_es_dispositivo_autorizado'?true:{dias:[]},error:null}),from:()=>q})}});
// dos promociones REALES ya en la nube y en el navegador
const real=[{id:'r1',nombre:'Real uno',tipo:'Carrusel',espacio:'Home',canal:'Web',desde:'2026-11-01',hasta:'2026-11-10',objetivo:'Venta',oferta:'',alcance:'',ga4Nombre:'',responsable:'Ana',lectura:'',ga4:null},{id:'r2',nombre:'Real dos',tipo:'Barra de aviso',espacio:'Header',canal:'App',desde:'2026-12-01',hasta:'2026-12-30',objetivo:'Venta',oferta:'',alcance:'',ga4Nombre:'',responsable:'Luis',lectura:'',ga4:null}];
real.forEach(p=>store.set(p.id,{...p,act:'t0'}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(([real])=>{if(!localStorage.getItem('promociones_cache_v1')){localStorage.setItem('promociones_cache_v1',JSON.stringify(real));localStorage.setItem('promos_en_turso','1')}},[real]);
await pg.goto('file://' + RAIZ + '/herramientas/Promociones.html');await pg.waitForTimeout(1200);
ok('arranca con las 2 reales',await pg.evaluate(()=>S.promos.length)===2);
const cacheAntes=await pg.evaluate(()=>localStorage.getItem('promociones_cache_v1'));log.length=0;
await pg.click('#btn-demo');await pg.waitForTimeout(300);
ok('el ejemplo carga 7 promociones',await pg.evaluate(()=>S.promos.length)===7&&await pg.evaluate(()=>S.demo));
ok('todas con imagen válida',await pg.evaluate(()=>S.promos.every(p=>imgValida(p.img))));
// recorrer todo y editar dentro del ejemplo
await pg.evaluate(()=>{irVista('registro');editarPromo('demo-a')});await pg.fill('#f-nombre','Hot Sale editado');await pg.click('button:has-text("Guardar cambios")');await pg.waitForTimeout(1500);
await pg.evaluate(()=>{S.promos=S.promos.filter(p=>p.id!=='demo-e');persistir()});await pg.waitForTimeout(1500);
ok('en ejemplo NO se llama al Worker (ni guardar, ni borrar)',log.length===0);
ok('el caché local real no cambió',await pg.evaluate(()=>localStorage.getItem('promociones_cache_v1'))===cacheAntes);
ok('la nube conserva las 2 reales intactas',store.size===2&&store.has('r1')&&store.has('r2'));
await pg.evaluate(()=>{limpiarFiltros();irVista('resultados')});
const veredictos=await pg.evaluate(()=>S.promos.filter(p=>p.desde<=hoyISO()).map(p=>p.nombre.slice(0,18)+': '+resultado(p).veredicto+(resultado(p).pct!=null?' '+(resultado(p).pct*100).toFixed(1)+'%':'')));console.log(veredictos.join('\n'));
const tipos=await pg.evaluate(()=>new Set(S.promos.filter(p=>p.desde<=hoyISO()).map(p=>resultado(p).veredicto.replace(' (parcial)',''))).size);ok('muestra al menos 3 veredictos distintos',tipos>=3);
ok('dos secciones separadas: Resumen, Banners y espacios, Ofertas de producto',await pg.evaluate(()=>[...document.querySelectorAll('#tabs [role=tab]')].map(b=>b.textContent).join('|'))==='Resumen|Banners y espacios|Ofertas de producto');
ok('Banners y espacios trae sus 4 vistas y una nota de cómo se mide',await pg.evaluate(()=>{irVista('hoy');const st=document.getElementById('subtabs');return !st.classList.contains('hidden')&&[...st.querySelectorAll('[role=tab]')].map(b=>b.textContent).join('|')==='Hoy|Resultados|Por mes|Registro'&&/28 días previos/.test(document.getElementById('seccion-nota').textContent);}));
ok('Ofertas de producto no muestra las vistas de banners y su nota dice que no mide banners',await pg.evaluate(()=>{irVista('ofertas');return document.getElementById('subtabs').classList.contains('hidden')&&/No mide banners/.test(document.getElementById('seccion-nota').textContent)&&document.getElementById('main').getAttribute('aria-labelledby')==='tab-ofertas';}));
ok('volver a Banners regresa a la última vista de banners',await pg.evaluate(()=>{irVista('mes');irVista('ofertas');irSeccion('banners');return S.vista==='mes';}));
ok('hay alerta de traslape',await pg.evaluate(()=>PromoCalculo.traslapes(S.promos).length)>=1);
ok('traslape: mismo espacio en Web y en App NO se estorba; en el mismo canal o en «Web y App» sí',await pg.evaluate(()=>{const p=(canal)=>({nombre:'x',espacio:'Home 4',canal,desde:'2026-12-01',hasta:'2026-12-10'});const T=PromoCalculo.traslapes;return T([p('Web'),p('App')]).length===0&&T([p('Web'),p('Web')]).length===1&&T([p('Web'),p('Web y App')]).length===1&&T([p('App'),p('Web y App')]).length===1;}));
await pg.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true)});await pg.screenshot({path:require('path').join(require('os').tmpdir(), 'demo_res.png'),fullPage:true});
await pg.evaluate(()=>irVista('hoy'));await pg.screenshot({path:require('path').join(require('os').tmpdir(), 'demo_hoy.png'),fullPage:true});
await pg.evaluate(()=>irVista('mes'));await pg.screenshot({path:require('path').join(require('os').tmpdir(), 'demo_mes.png')});
// CSV de ejemplo de GA4 -> importarlo en el ejemplo
const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('button:has-text("Descargar CSV de GA4 de ejemplo")')]);const ruta=require('path').join(require('os').tmpdir(), 'ej.csv');await dl.saveAs(ruta);console.log(fs.readFileSync(ruta,'utf8').split('\n').slice(0,2).join(' | '));
await pg.evaluate(()=>irVista('resultados'));await pg.setInputFiles('input[type=file]',ruta);await pg.waitForSelector('[role=alertdialog]');const rep=await pg.textContent('[role=alertdialog]');console.log('REPORTE:',rep.trim().slice(0,400));
ok('el CSV de ejemplo importa a Regreso a clases y rechaza el rango distinto y el inexistente',await pg.evaluate(()=>!!S.promos.find(p=>p.id==='demo-g').ga4)&&rep.includes('Rango distinto')&&rep.includes('Sin coincidencia'));
await pg.click('[role=alertdialog] button');
log.length=0;await pg.waitForTimeout(1200);ok('importar en ejemplo tampoco llama al Worker',log.length===0);
// salir
await pg.click('#btn-demo');await pg.waitForTimeout(500);
ok('salir restaura las 2 reales',await pg.evaluate(()=>!S.demo&&S.promos.length===2&&S.promos.every(p=>p.id.startsWith('r'))));
ok('tras salir el caché sigue igual',await pg.evaluate(()=>localStorage.getItem('promociones_cache_v1'))===cacheAntes);
await pg.waitForTimeout(1500);ok('la nube sigue con las 2 reales y sin llamadas de escritura',store.size===2&&!log.some(l=>l.startsWith('PUT')||l.startsWith('DELETE')));
// móvil
await pg.setViewportSize({width:390,height:800});await pg.click('#btn-demo');await pg.waitForTimeout(300);ok('móvil sin desplazamiento horizontal',!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth)));
await pg.screenshot({path:require('path').join(require('os').tmpdir(), 'demo_mov.png')});
console.log('errores',errs);console.log(T.every(Boolean)?'TODO OK':'HAY FALLAS');await b.close();})();
