"""Real Chromium DOM integration with mocked extension message transport. Not a full extension test."""
import pathlib, os, base64
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
    source=browser.new_page();dest=browser.new_page()
    source.set_content((ROOT/'fixtures/photo-source.html').read_text().replace('sample.png','data:image/png;base64,'+base64.b64encode((ROOT/'fixtures/sample.png').read_bytes()).decode()));dest.set_content((ROOT/'fixtures/photo-destination.html').read_text())
    for page in [source,dest]:
      page.evaluate('''()=>{if(!crypto.randomUUID)crypto.randomUUID=()=>String(Math.random()).slice(2);window.chrome={runtime:{id:'test',getURL:file=>'chrome-extension://test/'+file,onMessage:{addListener:f=>window.listener=f}}};window.command=(command,id=crypto.randomUUID(),source='studio.html')=>new Promise(resolve=>window.listener({type:'autoYarV2',requestId:id,origin:location.origin,command:{timeout:3000,...command}},{id:'test',url:'chrome-extension://test/'+source},resolve));}''')
      page.add_script_tag(content=(ROOT/'extension/content-v2.js').read_text())
    def cmd(page,kind,**kw):
      r=page.evaluate('(c)=>window.command(c)',dict(kind=kind,**kw));assert r.get('ok'),r;return r
    cmd(source,'select',selector='#category',value='north');cmd(source,'check',selector='#verified',checked=True)
    assert source.evaluate("window.command({kind:'probe',condition:{selector:'#verified',state:'checkedEquals',value:true}},crypto.randomUUID(),'worker.mjs')")['ok']
    rejected=source.evaluate("""()=>{let replied=false;window.listener({type:'autoYarV2',requestId:'blocked',origin:location.origin,command:{kind:'probe',condition:{selector:'#verified',state:'checkedEquals',value:true}}},{id:'test',url:'chrome-extension://test/panel.html'},()=>{replied=true});return replied}""");assert not rejected
    assert cmd(source,'probe',condition={'selector':'#verified','state':'checkedEquals','value':True})['matched']
    source.evaluate("document.querySelector('#category').addEventListener('change',()=>window.categoryChanges=(window.categoryChanges||0)+1);document.querySelector('#verified').addEventListener('change',()=>window.checkChanges=(window.checkChanges||0)+1)")
    cmd(source,'select',selector='#category',value='north');cmd(source,'check',selector='#verified',checked=True)
    assert source.evaluate('window.categoryChanges') is None and source.evaluate('window.checkChanges') is None
    assert not source.evaluate("window.command({kind:'select',selector:'#category',value:'disabled',timeout:3000})")['ok']
    assert not source.evaluate("window.command({kind:'select',selector:'#multiple',value:'north',timeout:3000})")['ok']
    assert not source.evaluate("window.command({kind:'check',selector:'#verified',checked:'true',timeout:3000})")['ok']
    cmd(source,'fill',selector='#search',value='TEST-001');cmd(source,'fill',selector='#contact',value='synthetic@example.test');cmd(source,'fill',selector='#day',value='2026-03-17')
    assert source.locator('#contact').input_value()=='synthetic@example.test' and source.locator('#day').input_value()=='2026-03-17'
    cmd(source,'click',selector='#offscreen');assert source.evaluate('window.offscreenClicked&&window.scrollY>0')
    cmd(source,'click',selector='#submit');cmd(source,'wait',condition={'selector':'#result','state':'textEquals','value':'TEST-001'});f=cmd(source,'captureImage',selector='#photo')['file'];assert f['mime']=='image/png'
    assert cmd(dest,'probe',condition={'selector':'#identity','state':'textEquals','value':'TEST-001'})['matched'];cmd(dest,'uploadImage',selector='#photo',file=f);cmd(dest,'wait',condition={'selector':'#status','state':'textEquals','value':'ready'});cmd(dest,'click',selector='#save');cmd(dest,'wait',condition={'selector':'#saved','state':'textEquals','value':'TEST-001'});assert dest.locator('#photo').evaluate('(e)=>e.files[0].size')==(ROOT/'fixtures/sample.png').stat().st_size
    print('PASS delayed DOM, image fetch/signature and file input upload in two synthetic DOM documents')
    r=dest.evaluate('''async()=>{let p=window.command({kind:'click',selector:'#later'},'cancel');window.listener({type:'autoYarCancel',requestId:'cancel'},{id:'test',url:'chrome-extension://test/worker.mjs'},()=>{});let button=document.createElement('button');button.id='later';button.onclick=()=>window.clicked=true;document.body.append(button);let result=await p;return {result,clicked:!!window.clicked}}''');assert not r['result']['ok'] and not r['clicked'],r;print('PASS cancellation prevents pending click')
    r=dest.evaluate('''async()=>{document.body.append(document.createElement('button'),document.createElement('button'));return command({kind:'click',selector:'button'});}''');assert not r['ok'] and 'Ambiguous' in r['error'];print('PASS ambiguous selector blocked')
    browser.close()
finally: pass
