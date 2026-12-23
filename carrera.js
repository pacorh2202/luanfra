(()=>{
 const track=document.querySelector('.carrera'),hero=track.querySelector('.hero');
 const scene=hero.querySelector('.trazado'),profile=scene.querySelector('#perfil');
 const query=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:570px)');
 const ns='http://www.w3.org/2000/svg';
 function draw(tag,props){
  const node=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(props))node.setAttribute(k,v);
  profile.append(node);
 }
 for(const [cx,cy,rx] of [[1250,385,40],[714,536,39],[1742,622,39],[620,951,41],[1719,1050,40],[1139,1238,43],[1509,1128,91]])
  draw('ellipse',{cx,cy,rx,ry:rx*.71});
 for(const [x,y,width,height,a=0] of [[835,415,428,116],[969,565,435,118],[837,724,450,125],[1384,720,445,121],[696,885,463,131],[1260,886,455,130],[838,1061,473,133],[504,654,350,137,-50],[1313,494,327,134,48]])
  draw('rect',{x,y,width,height,rx:height/2,transform:'rotate('+a+' '+(x+width/2)+' '+(y+height/2)+')'});
 const strokes=[...profile.children];
 for(const line of strokes){line.setAttribute('pathLength','1');line.style.strokeDasharray='1'}
 let frame=0,range=0,offset=0,last=-1;
 const clamp=x=>Math.min(1,Math.max(x,0));
 function paint(){
  frame=0;
  const p=range?clamp((-track.getBoundingClientRect().top-offset)/range):0;
  if(last===p)return;
  last=p;
  const t=clamp(p/.23);
  scene.style.setProperty('--entrada',t*t*(3-2*t));
  scene.style.setProperty('--avance',100*clamp((p-.39)/.53)+'%');
  strokes.forEach((s,i)=>s.style.strokeDashoffset=1-clamp((p-.09-i*.009)/.22));
  hero.querySelector('.hero-in').style.translate='0 '+(-40*t)+'px';
  scene.inert=p<.22;
  hero.querySelector('.hero-in').inert=p>=.22;
 }
 function measure(){
  track.classList.toggle('activa',query.matches);
  offset=Math.max(0,hero.offsetHeight-innerHeight);
  hero.style.top=query.matches?-offset+'px':'';
  range=query.matches?track.offsetHeight-hero.offsetHeight:0;
  last=-1;paint();
 }
 query.addEventListener('change',measure);
 addEventListener('resize',measure);
 addEventListener('scroll',()=>{if(range&&!frame)frame=requestAnimationFrame(paint)},{passive:true});
 new ResizeObserver(measure).observe(hero);
 measure();
})();
