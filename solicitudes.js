(()=>{
 const pdf='/catalogo/Talleres-Luanfra-Catalogo-2026.pdf';
 for(const form of document.querySelectorAll('#formulario,#form-catalogo')){
  const catalog=form.id==='form-catalogo';
  const note=document.getElementById(catalog?'aviso-cat':'aviso');
  const btn=form.querySelector('button[type=submit]');
  const fields=form.elements;
  const say=(text,ok=false)=>{note.textContent=text;note.className='aviso ver'+(ok?' bien':'')};
  function pdfLink(){
   const link=document.createElement('a');link.href=pdf;link.download='Talleres-Luanfra-Catalogo-2026.pdf';
   link.textContent='Descargar el catálogo en PDF';link.style.textDecoration='underline';
   note.append(' ',link);return link;
  }
  for(const [key,n] of Object.entries({empresa:180,email:254,telefono:50,mensaje:6000}))if(fields[key])fields[key].maxLength=n;
  function refresh(){
   if(!catalog)return;
   const enabled=fields.email.validity.valid&&document.getElementById('c-ok').checked;
   btn.classList.toggle('bloq',!enabled);btn.setAttribute('aria-disabled',String(!enabled));
  }
  form.addEventListener('input',refresh);refresh();
  let last,id,busy=false;
  form.addEventListener('submit',async e=>{
   e.preventDefault();
   if(busy||!form.reportValidity())return;
   const payload={tipo:catalog?'catalogo':'consulta',empresa:fields.empresa.value.trim(),email:fields.email.value.trim(),origen:location.pathname,_gotcha:fields._gotcha.value};
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)){say('Revisa el correo electrónico.');fields.email.focus();return}
   if(catalog)payload.privacidad=document.getElementById('c-ok').checked;
   else{
    payload.telefono=fields.telefono.value.trim();payload.mensaje=fields.mensaje.value.trim();
    if(!payload.empresa||!payload.mensaje){say('Indica tu nombre o empresa y describe la pieza.');return}
   }
   const fingerprint=JSON.stringify(payload);
   if(last!==fingerprint){id=crypto.randomUUID();last=fingerprint}
   const label=btn.innerHTML;
   busy=true;btn.disabled=true;btn.textContent='Guardando…';
   const locked=[...fields].filter(x=>x!==btn&&!x.disabled);
   locked.forEach(x=>x.disabled=true);
   say('Registrando tu solicitud…');
   let confirmed=false,invalid=false;
   try{
    for(let i=0;i<3;i++){
     if(i)await new Promise(r=>setTimeout(r,600*i));
     const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
     try{
      const r=await fetch('/api/solicitudes/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,id}),signal:ctl.signal});
      if(r.status===400||r.status===413){invalid=true;break}
      const ack=await r.json();
      if(r.ok&&ack.ok===true&&ack.id===id){confirmed=true;break}
      if(r.status===409)break;
     }catch{}finally{clearTimeout(timer)}
    }
    if(confirmed){
     say('Solicitud registrada. Referencia '+id.slice(0,8).toUpperCase()+'.',true);
     form.reset();last=null;
     if(catalog)pdfLink().click();
    }else{
     say(invalid?'Revisa los campos e inténtalo de nuevo.':'No hemos podido confirmar la recepción. Conservamos los datos en esta pantalla. Reintenta o escribe a operaciones@luanfra.com indicando la referencia '+id.slice(0,8).toUpperCase()+'.');
     if(catalog)pdfLink();
    }
   }finally{
    locked.forEach(x=>x.disabled=false);btn.disabled=false;btn.innerHTML=label;busy=false;refresh();
   }
  });
 }
})();
