import json, os, pathlib, shutil, tempfile, threading, functools, http.server
from playwright.sync_api import expect, sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
def chromium_executable():
    configured=os.environ.get('CHROMIUM_PATH')
    if configured:return configured
    if os.name=='nt':
        root=pathlib.Path(os.environ.get('LOCALAPPDATA',pathlib.Path.home()/'AppData'/'Local'))/'ms-playwright'
        candidates=[*root.glob('chromium-*/chrome-win/chrome.exe'),*root.glob('chromium-*/chrome-win64/chrome.exe')]
        if candidates:return str(sorted(candidates,key=lambda p:p.parent.parent.name)[-1])
    return None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),functools.partial(Quiet,directory=str(ROOT/'fixtures')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p, tempfile.TemporaryDirectory() as profile:
        ext=str(pathlib.Path(profile)/'extension')
        shutil.copytree(ROOT/'extension',ext)
        manifest_path=pathlib.Path(ext)/'manifest.json'
        manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
        manifest['host_permissions']=['http://localhost/*','http://127.0.0.1/*']
        manifest.pop('optional_host_permissions',None)
        manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
        ctx=p.chromium.launch_persistent_context(profile, executable_path=chromium_executable(), headless=True, ignore_default_args=['--disable-extensions'], args=['--no-sandbox','--disable-extensions-except='+ext,'--load-extension='+ext])
        try:
            worker=ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker',timeout=15000)
            eid=worker.url.split('/')[2]; print('Extension loaded:',eid,flush=True)
            source=ctx.new_page();source.goto('http://localhost:8765/photo-source.html');dest=ctx.new_page();dest.goto('http://127.0.0.1:8765/photo-destination.html');panel=ctx.new_page();panel.goto('chrome-extension://'+eid+'/studio.html')
            panel.on('dialog',lambda d:d.accept());panel.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
            panel.locator('#workflow').fill((ROOT/'fixtures/photo-workflow.json').read_text(encoding='utf-8'));panel.locator('#inputs').fill(json.dumps({'code':'TEST-001'}));panel.locator('#prepare').click();panel.locator('#grant').click(timeout=5000)
            expect(panel.locator('#status')).to_contain_text('دریافت شدند',timeout=10000)
            print('Optional permissions granted',flush=True)
            panel.locator('#run').click();expect(panel.locator('#status')).to_contain_text('پایان؛',timeout=20000)
            assert dest.locator('#saved').inner_text()=='TEST-001';assert dest.locator('#photo').evaluate('(e)=>e.files[0].size')==(ROOT/'fixtures/sample.png').stat().st_size
            print('PASS: cross-origin-tab image transfer with delayed DOM and exact identity',flush=True)
            panel.locator('#scan').click();expect(panel.locator('#recordTabs input')).to_have_count(2);panel.locator('#recordTabs input[data-origin="http://localhost:8765"]').check();panel.locator('#recordStart').click();expect(panel.locator('#status')).to_contain_text('ضبط فعال',timeout=10000);source.locator('#search').fill('TEST-002');source.locator('#search').press('Tab');source.locator('#submit').click();panel.locator('#recordStop').click();expect(panel.locator('#status')).to_contain_text('ضبط پایان',timeout=10000);w=json.loads(panel.locator('#workflow').input_value());assert [x['kind'] for x in w['steps']]==['fill','click'];assert 'TEST-002' not in json.dumps(w);print('PASS: recorder captures click and parameter only',flush=True)
        finally:
            ctx.close()
finally: server.shutdown()
