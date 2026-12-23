import hashlib,json,os,sys,time,urllib.request,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
base='https://www.luanfra.com'
folder=Path.cwd()
errors=[]
def issue(what):
 errors.append(what)
 print('::error::'+what,flush=True)
def require(value):
 if not value:raise ValueError()
def remote():
 target=base+'/api/vigilancia/'
 url=os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']+'&audience='+urllib.parse.quote(target,safe='')
 def query(path,token):
  with urllib.request.urlopen(urllib.request.Request(path,headers={'Authorization':'Bearer '+token}),timeout=45) as r:
   return json.load(r)
 oidc=query(url,os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN'])['value']
 return query(target,oidc)
def check_browser(tests):
 with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome',headless=True)
  for kind,selector,w in [('consulta','#formulario',390),('catalogo','#form-catalogo',1440)]:
   page=b.new_page(viewport={'width':w,'height':860},service_workers='block')
   try:
    ref=tests.get(kind)
    # Solo se permite repetir una referencia de prueba con acuse previo.
    def guard(route):
     r=route.request
     if r.method in ('GET','HEAD'):return route.continue_()
     if r.method=='POST' and r.url==base+'/api/solicitudes/' and ref:
      d=r.post_data_json
      if d.get('tipo')==kind and d.get('id')==ref and d.get('email')=='operaciones@luanfra.com' and d.get('empresa')=='PRUEBA INTERNA WEB - IGNORAR':
       return route.continue_()
     route.abort()
    page.route('**/*',guard)
    if ref:page.add_init_script('crypto.randomUUID=()=>'+json.dumps(ref))
    require(page.goto(base+'/',wait_until='domcontentloaded').status==200)
    f=page.locator(selector)
    require(f.get_attribute('action')=='/api/solicitudes/' and f.is_visible())
    require(ref)
    f.locator('[name=empresa]').fill('PRUEBA INTERNA WEB - IGNORAR')
    f.locator('[name=email]').fill('operaciones@luanfra.com')
    if kind=='consulta':f.locator('textarea').fill('Prueba interna de recepción. No tramitar. Áéñ.')
    else:f.locator('#c-ok').check(force=True)
    button=f.locator('button[type=submit]')
    if kind=='catalogo':
     with page.expect_download(timeout=35000) as dl:button.click(force=True)
     original=folder/'catalogo/Talleres-Luanfra-Catalogo-2026.pdf'
     require(hashlib.sha256(dl.value.path().read_bytes()).digest()==hashlib.sha256(original.read_bytes()).digest())
    else:button.click(force=True)
    f.locator('.aviso.bien').filter(has_text=ref[:8].upper()).wait_for(timeout=33000)
    print('OK',kind,'referencia interna verificada')
   except Exception as e:issue(kind+' sin confirmar en portada '+type(e).__name__)
   finally:page.close()
  b.close()
if __name__=='__main__':
 for attempt in range(2):
  errors.clear()
  try:
   state=remote()
   for fault in state['issues']:issue(fault)
   check_browser(state['tests'])
  except Exception as e:issue('Comprobación incompleta '+type(e).__name__+' '+str(getattr(e,'code','')))
  if not errors:break
  if attempt==0:time.sleep(60)
 sys.exit(bool(errors))

