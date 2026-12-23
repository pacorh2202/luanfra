/* altura estable de la pantalla: no cambia cuando el navegador del móvil esconde su barra */
const altoFijo=(()=>{
 const regla=document.createElement('div');
 regla.setAttribute('aria-hidden','true');
 regla.style.cssText='position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
 document.body.append(regla);
 return ()=>regla.offsetHeight||innerHeight;
})();
(()=>{
 const $=s=>document.querySelector(s);
 const motion=matchMedia('(prefers-reduced-motion:no-preference)');
 const fits={get matches(){return altoFijo()>=540}};
 const clamp=n=>Math.min(1,Math.max(0,n));
 const smooth=n=>{const t=clamp(n);return t*t*(3-2*t)};
 const prop=(node,key,value)=>node.style.setProperty('--'+key,value);
 const list=$('#maquinaria .expositor');
 if(!list)return;
 const zone=document.createElement('div');
 zone.className='pase-parque';
 list.before(zone);
 zone.innerHTML='<div class="pase-panel"><div class="pase-cabecera"><span><b>05</b> / Fresadoras CNC</span><button type="button" class="pase-comparar">Comparar las tres</button></div><div class="pase-cuerpo" aria-live="polite"></div><div class="pase-regla" aria-hidden="true"><span>Eje X</span><i></i><strong></strong></div><div class="pase-pie" role="group" aria-label="Elegir fresadora"></div></div><button type="button" class="pase-volver pase-comparar">Volver al recorrido</button>';
 zone.append(list);
 const panel=$('.pase-panel'),body=$('.pase-cuerpo'),nav=$('.pase-pie'),axis=$('.pase-regla strong');
 const slides=[...list.children].map((article,i)=>{
  const slide=article.cloneNode(true),button=document.createElement('button');
  const img=slide.querySelector('img');
  img.sizes='(max-width:760px) 94vw, 60vw';
  button.type='button';
  const label=slide.querySelector('h3').textContent;
  button.innerHTML='<span>0'+(i+1)+'</span>'+label;
  button.addEventListener('click',()=>go(i));
  nav.append(button);body.append(slide);
  const x=slide.querySelector('dd').textContent.trim();
  return {slide,button,x,length:Number(x.replace(/\D/g,''))};
 });
 const longest=Math.max(...slides.map(s=>s.length));
 let comparison=false,current=-1,frame=0,previous=0;
 function travel(){return zone.offsetHeight-panel.offsetHeight}
 function go(index){
  scrollTo({top:scrollY+zone.getBoundingClientRect().top-parseFloat(getComputedStyle(panel).top)+travel()*[.035,.5,.965][index],behavior:'smooth'});
 }
 function setup(){
  zone.classList.toggle('pase-activo',motion.matches&&fits.matches&&!comparison);
  zone.classList.toggle('comparando',comparison&&motion.matches&&fits.matches);
  if(!motion.matches)ruler.style.removeProperty('--x');
  paint();
 }
 $('.pase-cabecera button').onclick=()=>{
  previous=Math.max(0,current);comparison=true;setup();
  $('.pase-volver').focus({preventScroll:true});
  scrollTo({top:scrollY+zone.getBoundingClientRect().top-92,behavior:'instant'});
 };
 $('.pase-volver').onclick=()=>{
  comparison=false;setup();go(previous);
  $('.pase-cabecera button').focus({preventScroll:true});
 };
 function machines(rect){
  if(!zone.classList.contains('pase-activo'))return;
  const p=clamp((parseFloat(getComputedStyle(panel).top)-rect.top)/Math.max(1,travel()));
  const index=Math.min(2,Math.floor(p*3));
  slides.forEach(({button},i)=>prop(button,'progreso',clamp(p*3-i+.07)));
  if(index===current)return;
  current=index;
  slides.forEach(({slide,button},i)=>{
   slide.classList.toggle('actual',i===index);
   slide.setAttribute('aria-hidden',String(i!==index));
   prop(slide,'lado',i<index?'-7%':'7%');
   button.setAttribute('aria-pressed',String(i===index));
  });
  const selected=slides[index];
  axis.textContent=selected.x;
  prop(panel,'eje',100*selected.length/longest+'%');
 }
 const ruler=document.createElement('div');
 ruler.className='escala-x';
 ruler.innerHTML='<span>RECORRIDO MÁX. · EJE X</span><b>10.000 mm</b><i aria-hidden="true"></i>';
 $('#granformato .gf-fotos').prepend(ruler);
 const effects=[];
 function watch(sel,fn){
  document.querySelectorAll(sel).forEach((node,i)=>effects.push({node,fn,i}));
 }
 watch('.escala-x',(n,r,h)=>prop(n,'x',smooth((h-r.top)/Math.min(h*.55,460))));
 watch('.pase-parque',(node,r)=>machines(r));
 watch('#torneado',(node,r,h)=>{
  const p=clamp((h-r.top)/(h+r.height));
  prop(node,'acercar',1+.135*(1-p));
  const enter=smooth((p-.11)/.34);
  prop(node,'subir',(1-enter)*48+'px');
  prop(node,'mostrar',.12+.88*enter);
 });
 watch('#empresa .stat',(n,r,h,i)=>prop(n,'longitud',smooth((h-r.top)/Math.min(h*.42,290)-i*.09)));
 for(const selector of ['.piezas .foto','.gf-fotos .foto']){
  watch(selector,(n,r,h,i)=>{
   const p=smooth((h-r.top+parseFloat(n.style.getPropertyValue('--subir')||0))/Math.min(h*.53,r.height*.95)-i*.06);
   prop(n,'subir',34*(1-p)+'px');
   prop(n,'recorte',36*(1-p)+'%');
   prop(n,'acercar',1+.14*(1-p));
  });
 }
 watch('#catalogo .cat-pila',(n,r,h)=>{
  const p=clamp((h-r.top)/Math.min(h*.87,r.height*1.35));
  n.querySelectorAll('.cat-pag').forEach((page,i)=>{
   const f=1-smooth((p-i*.09)/.73);
   prop(page,'libroX',[-23,-11,0][i]*f+'%');
   prop(page,'libroY',[37,20,0][i]*f+'%');
   prop(page,'giro',[-5,2.5,0][i]*f+'deg');
  });
  prop(n,'sello',smooth((p-.66)/.26));
 });
 function paint(){
  frame=0;
  if(!motion.matches)return;
  const h=innerHeight;
  const visible=effects.map(e=>({...e,r:e.node.getBoundingClientRect()})).filter(e=>e.r.bottom>-100&&e.r.top<h+100);
  for(const {node,r,fn,i} of visible)fn(node,r,h,i);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('pageshow',schedule);
 motion.addEventListener('change',setup);
 let fitted=fits.matches;
 addEventListener('resize',()=>{if(fitted!==fits.matches){fitted=fits.matches;setup()}});
 document.fonts.ready.then(schedule);
 setup();
})();
(()=>{
 const root=document.querySelector('#taller.visita');
 if(!root)return;
 const panel=root.querySelector('.visita-panel');
 const photos=[...panel.querySelectorAll('.visita-foto')];
 const buttons=[...panel.querySelectorAll('.visita-pasos button')];
 const nav=document.getElementById('nav');
 const motion=matchMedia('(prefers-reduced-motion:no-preference)');
 let at=0,top=0,travel=0,frame=0,start=null;
 const edge=document.createElement('i');
 edge.className='visita-filo';edge.setAttribute('aria-hidden','true');panel.append(edge);
 // Un solo filo con posición propia (0 = primera foto, 3 = última; 1,4 = la tercera entrando al 40 %).
 // Persigue a la foto que toca y sigue siempre desde donde está: por rápido que se deslice, nunca salta.
 const last=photos.length-1,soft=n=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t)};
 let pos=0,speed=0,clock=0,run=0;
 function place(){
  const under=Math.min(last,Math.floor(pos)),part=pos-under;
  photos.forEach((photo,i)=>{
   const shown=i===under||(part>0&&i===under+1),s=photo.style;
   s.visibility=shown?'visible':'hidden';
   s.clipPath=shown&&i>under?`inset(0 0 0 ${(100*(1-part)).toFixed(2)}%)`:'none';
   s.setProperty('--entra',i>under?soft((part-.3)/.65).toFixed(3):'1');
  });
  edge.style.opacity=part>0?'1':'0';
  edge.style.transform=`translateX(${(panel.clientWidth*(1-part)).toFixed(1)}px)`;
 }
 function step(now){
  const dt=Math.min(.05,Math.max(0,(now-clock)/1000)),w=10;clock=now;
  const x=pos-at,c=speed+w*x,e=Math.exp(-w*dt);
  pos=Math.min(last,Math.max(0,at+(x+c*dt)*e));speed=(speed-w*c*dt)*e;
  if(Math.abs(pos-at)<.004&&Math.abs(speed)<.08){pos=at;speed=0;run=0}
  else run=requestAnimationFrame(step);
  place();
 }
 function chase(){
  if(!motion.matches){cancelAnimationFrame(run);run=0;pos=at;speed=0;place();return}
  if(!run&&pos!==at){clock=performance.now();run=requestAnimationFrame(step)}
 }
 // centro de la pieza en cada foto (proporción de ancho y alto): el encuadre la deja siempre centrada
 const focus=[[.5,.5],[.481,.535],[.5,.52],[.558,.5]];
 function frameUp(){
  photos.forEach((photo,i)=>{
   const img=photo.querySelector('img'),w=img.clientWidth,h=img.clientHeight,nw=img.naturalWidth,nh=img.naturalHeight;
   if(!w||!h||!nw)return;
   const k=Math.max(w/nw,h/nh);
   const centre=(box,size,f)=>Math.min(0,Math.max(box-size,box/2-size*f));
   // en ordenador el lado izquierdo se funde con el texto: el centro visible queda algo a la derecha
   const side=w<panel.clientWidth-2?w*.05:0;
   const x=Math.min(0,Math.max(w-nw*k,centre(w,nw*k,focus[i][0])+side)),y=centre(h,nh*k,focus[i][1]);
   img.style.objectPosition=`${x.toFixed(1)}px ${y.toFixed(1)}px`;
  });
 }
 photos.forEach(photo=>photo.querySelector('img').addEventListener('load',frameUp));
 // las cuatro fotos se descargan y preparan antes de llegar: ninguna se abre a mitad de un corte
 new IntersectionObserver((entries,watcher)=>{
  if(!entries.some(e=>e.isIntersecting))return;
  watcher.disconnect();
  photos.forEach(photo=>{const img=photo.querySelector('img');img.loading='eager';img.decode?.().catch(()=>{})});
 },{rootMargin:'150% 0px'}).observe(root);
 function show(index,p){
  at=index;chase();
  photos.forEach((photo,i)=>{
   const hide=String(i!==index);
   if(photo.getAttribute('aria-hidden')!==hide)photo.setAttribute('aria-hidden',hide);
   const button=buttons[i];
   if(button.getAttribute('aria-pressed')!==String(i===index))button.setAttribute('aria-pressed',String(i===index));
   const part=i<index?1:i>index?0:Math.min(1,.12+.88*(p*photos.length-i));
   button.style.setProperty('--leido',part);
   photo.style.setProperty('--avance',Math.min(1,Math.max(0,p*photos.length-i)).toFixed(3));
  });
 }
 function paint(){
  frame=0;
  if(!travel)return;
  const r=root.getBoundingClientRect();
  if(r.top>innerHeight||r.bottom<0)return;
  const p=Math.max(0,Math.min(1,(top-r.top)/travel));
  // un pequeño margen en cada frontera evita que la foto vaya y venga con el dedo quieto
  const raw=p*photos.length;
  show(Math.abs(raw-at-.5)<.55?at:Math.min(last,Math.floor(raw)),p);
 }
 function measure(){
  top=Math.round(nav.getBoundingClientRect().height);
  root.style.setProperty('--nav-taller',top+'px');
  root.classList.toggle('fijada',motion.matches&&altoFijo()-top>=(innerWidth>altoFijo()?250:470));
  travel=root.classList.contains('fijada')?root.offsetHeight-panel.offsetHeight:0;
  if(travel)paint();else show(at,(at+1)/photos.length);
  frameUp();place();
 }
 function select(i){
  const next=Math.max(0,Math.min(photos.length-1,i));
  if(!travel){show(next,(next+1)/photos.length);return}
  const target=scrollY+root.getBoundingClientRect().top-top+travel*((next+.5)/photos.length);
  scrollTo({top:target,behavior:'smooth'});
 }
 buttons.forEach((b,i)=>{
  b.addEventListener('click',()=>select(i));
  b.addEventListener('keydown',e=>{
   const next={Home:0,End:buttons.length-1,ArrowRight:i+1,ArrowLeft:i-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();select(next);buttons[next]?.focus({preventScroll:true});
  });
 });
 panel.addEventListener('pointerdown',e=>{start=e.isPrimary&&e.pointerType!=='mouse'&&!e.target.closest('button')?e:null});
 panel.addEventListener('pointercancel',()=>start=null);
 panel.addEventListener('pointerup',e=>{
  if(start&&start.pointerId===e.pointerId){
   const dx=e.clientX-start.clientX;
   if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(e.clientY-start.clientY)*1.6)select(at-Math.sign(dx));
  }
  start=null;
 });
 addEventListener('scroll',()=>{if(travel&&!frame)frame=requestAnimationFrame(paint)},{passive:true});
 addEventListener('pageshow',measure);
 addEventListener('resize',measure);
 motion.addEventListener('change',()=>{measure();chase()});
 new ResizeObserver(measure).observe(nav,{box:'border-box'});
 new ResizeObserver(measure).observe(panel);
 measure();
})();
(()=>{
 // Mapa de alcance: se para y las líneas salen desde Murcia según se desplaza la página
 const map=document.querySelector('#alcance.atlas'),nav=document.getElementById('nav');
 if(!map)return;
 const motion=matchMedia('(prefers-reduced-motion:no-preference)');
 const clamp=n=>Math.min(1,Math.max(0,n)),num=(e,a)=>+e.getAttribute(a);
 const paths=[...map.querySelectorAll('.rutas path')],dots=[...map.querySelectorAll('circle.punto')];
 if(!paths.length||paths.length!==dots.length)return;
 const home=map.querySelector('.sede'),far=(a,x,y)=>Math.hypot(num(a,'cx')-x,num(a,'cy')-y);
 const routes=dots.map((dot,i)=>({dot,path:paths[i],d:far(dot,num(home,'cx'),num(home,'cy')),labels:[]})).sort((a,b)=>a.d-b.d);
 // cada país aparece cuando llega la línea más cercana a su nombre
 for(const label of map.querySelectorAll('.country')){
  const near=r=>far(r.dot,num(label,'x'),num(label,'y'));
  routes.reduce((a,b)=>near(b)<near(a)?b:a).labels.push(label);
 }
 const zone=document.createElement('div');
 zone.className='mapa-guia';map.before(zone);zone.append(map);
 let top=0,travel=0,frame=0,last=-1;
 function paint(){
  frame=0;
  if(!travel)return;
  // la última línea llega al 86 % del recorrido: queda un momento para ver el mapa completo
  const p=clamp((top-zone.getBoundingClientRect().top)/travel/.86);
  if(p===last)return;
  last=p;
  routes.forEach((r,i)=>{
   const t=clamp((p-.62*i/(routes.length-1))/.38),out=t*(2-t),on=clamp((out-.9)/.1);
   r.path.style.setProperty('--sale',out.toFixed(4));
   r.dot.style.setProperty('--llega',on);
   r.labels.forEach(l=>l.style.setProperty('--llega',on));
  });
 }
 function measure(){
  const on=motion.matches;
  zone.classList.toggle('fijada',on);map.classList.toggle('guiado',on);
  // si la sección es más alta que la pantalla, se para con el mapa a la vista
  const abierto=map.querySelector('details')?.open; // con la lista abierta no se mueve lo que se está leyendo
  top=Math.round(abierto?nav.offsetHeight:Math.min(nav.offsetHeight,altoFijo()-map.offsetHeight));
  zone.style.setProperty('--tope',top+'px');
  travel=on?zone.offsetHeight-map.offsetHeight:0;
  last=-1;paint();
 }
 // al abrir o cerrar la lista de destinos, el enlace se queda donde estaba
 const list=map.querySelector('details'),summary=list?.querySelector('summary');
 let before=null;
 summary?.addEventListener('click',()=>before=summary.getBoundingClientRect().top);
 list?.addEventListener('toggle',()=>{
  if(before===null)return;
  const y=before;before=null;measure();
  const fix=()=>{const d=summary.getBoundingClientRect().top-y;if(Math.abs(d)>1)scrollBy({top:d,behavior:'instant'})};
  fix();requestAnimationFrame(()=>requestAnimationFrame(fix));
 });
 // desde el menú se llega con las líneas ya dibujadas
 document.addEventListener('click',e=>{
  if(!travel||e.button||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.closest?.('a[href="#alcance"]'))return;
  setTimeout(()=>scrollTo({top:scrollY+zone.getBoundingClientRect().top-top+travel*.93,behavior:'smooth'}),80);
 });
 addEventListener('scroll',()=>{if(travel&&!frame)frame=requestAnimationFrame(paint)},{passive:true});
 addEventListener('resize',measure);addEventListener('pageshow',measure);
 motion.addEventListener('change',measure);
 new ResizeObserver(measure).observe(map);new ResizeObserver(measure).observe(nav,{box:'border-box'});
 measure();
})();
