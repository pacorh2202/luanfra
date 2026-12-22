(()=>{
 const root=document.documentElement, fine=matchMedia('(hover:hover) and (pointer:fine)');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const red=([r,g,b,a=1])=>a>.45&&r>135&&r>g*1.6&&r>b*1.55;
 const rgb=v=>v.match(/[\d.]+/g)?.map(Number)||[];
 let x,y,down=false,frame,settle;
 function refresh(){
  frame=0;
  if(!fine.matches||x==null)return;
  const target=document.elementFromPoint(x,y);
  if(!target)return;
  let accent=false,light=false,background=false;
  for(let el=target;el;el=el.parentElement){
   const style=getComputedStyle(el),bg=rgb(style.backgroundColor);
   if(el===target)accent=red(rgb(style.color))||red(rgb(style.fill))||red(rgb(style.stroke));
   if(bg.length&&(bg[3]??1)>.55){
    background=red(bg);light=bg[0]*.3+bg[1]*.6+bg[2]*.1>155;break;
   }
  }
  const tone=background?'claro':accent?(light?'oscuro':'claro'):'rojo';
  const link=target.closest('a,button,summary,label,input,textarea,select,[role=button],.punto');

  const letters=target.closest('h1,h2,h3,h4,p,li,figcaption,.marca-sec,.dato,dt,dd,strong,summary');
  const onText=letters&&hits(target);
  animateDot(tone,reduced.matches?7:down?5:link?10:onText?9:7);
 }
 function hits(target){
  const pos=document.caretPositionFromPoint?.(x,y);
  const old=pos?null:document.caretRangeFromPoint?.(x,y);
  const node=pos?.offsetNode||old?.startContainer, offset=pos?.offset??old?.startOffset;
  if(node?.nodeType!==3||!target.contains(node))return false;
  const r=document.createRange();
  r.setStart(node,Math.max(0,offset-1));r.setEnd(node,Math.min(node.length,offset+1));
  return [...r.getClientRects()].some(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
 }
 let radius=7,goal=7,color='rojo',motion;
 function paint(){
  const state=color+Math.round(radius);
  if(root.dataset.puntero!==state)root.dataset.puntero=state;
 }
 function animateDot(tone,n){
  color=tone;paint();
  if(n===goal)return;
  goal=n;cancelAnimationFrame(motion);
  const initial=radius,begin=performance.now();
  function tick(now){
   const t=reduced.matches?1:Math.min(1,Math.max(0,(now-begin)/235));
   radius=initial+(n-initial)*(1-Math.pow(1-t,3))+(n>initial?1.8*Math.sin(t*Math.PI):0);
   radius=Math.max(5,Math.min(11,radius));paint();
   if(t<1)motion=requestAnimationFrame(tick);
  }
  motion=requestAnimationFrame(tick);
 }
 function queue(){if(!frame)frame=requestAnimationFrame(refresh)}
 function move(e){if(e.pointerType!=='mouse'||!fine.matches)return;x=e.clientX;y=e.clientY;down=!!e.buttons;queue()}
 function reset(){cancelAnimationFrame(motion);goal=radius=7;x=null;down=false;delete root.dataset.puntero;clearTimeout(settle)}
 for(const type of ['pointermove','pointerdown','pointerup','pointerover'])document.addEventListener(type,move,true);
 document.addEventListener('pointerover',()=>{clearTimeout(settle);settle=setTimeout(queue,300)});
 document.addEventListener('transitionend',e=>{if(['background-color','color'].includes(e.propertyName))queue()});
 document.addEventListener('dragstart',e=>{if(e.target.closest('img,picture,svg'))e.preventDefault()});
 window.addEventListener('scroll',queue,{passive:true,capture:true});
 root.addEventListener('pointerleave',reset);window.addEventListener('blur',reset);
})();
