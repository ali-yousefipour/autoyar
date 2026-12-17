import json, os, pathlib, shutil, tempfile, threading, functools, http.server, sys
from playwright.sync_api import expect, sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
def chromium_executable():
    configured=os.environ.get('CHROMIUM_PATH')
    if configured:return configured
    configured_root=os.environ.get('PLAYWRIGHT_BROWSERS_PATH')
    if os.name=='nt':
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path(os.environ.get('LOCALAPPDATA',pathlib.Path.home()/'AppData'/'Local'))/'ms-playwright'
        candidates=[*root.glob('chromium-*/chrome-win/chrome.exe'),*root.glob('chromium-*/chrome-win64/chrome.exe')]
    elif sys.platform.startswith('linux'):
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path.home()/'.cache'/'ms-playwright'
        candidates=[*root.glob('chromium-*/chrome-linux/chrome'),*root.glob('chromium-*/chrome-linux64/chrome')]
    elif sys.platform=='darwin':
        root=pathlib.Path(configured_root) if configured_root else pathlib.Path.home()/'Library'/'Caches'/'ms-playwright'
        candidates=list(root.glob('chromium-*/chrome-mac/Chromium.app/Contents/MacOS/Chromium'))
    else:
        candidates=[]
    if candidates:
        def revision(path):
            for part in path.parts:
                if part.startswith('chromium-'):
                    try:return int(part.split('-')[-1])
                    except ValueError:return 0
            return 0
        return str(max(candidates,key=revision))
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
            canvas=panel.locator('#steps > .canvas-list > .canvas-step')
            panel.evaluate("""()=>{const source=document.querySelector('[data-palette-kind=\"fill\"]'),target=document.querySelector('#steps > .canvas-list'),transfer=new DataTransfer();source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));source.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}))}""")
            expect(canvas).to_have_count(2)
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['wait','fill']
            panel.locator('#undo').click();expect(canvas).to_have_count(1)
            panel.locator('#redo').click();expect(canvas).to_have_count(2)
            panel.locator('#undo').click();expect(canvas).to_have_count(1)
            panel.locator('[data-palette-kind=\"click\"]').click();expect(canvas).to_have_count(2)
            panel.evaluate("""()=>{const source=document.querySelectorAll('#steps > .canvas-list > .canvas-step')[1].querySelector('.drag-handle'),target=document.querySelectorAll('#steps > .canvas-list > .canvas-step')[0],transfer=new DataTransfer();source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));source.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}))}""")
            expect(canvas.nth(0)).to_have_attribute('data-kind','click')
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['click','wait']
            panel.locator('#undo').click()
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['wait','click']
            panel.locator('#redo').click()
            assert [x['kind'] for x in json.loads(panel.locator('#workflow').input_value())['steps']]==['click','wait']
            panel.locator('#undo').click()
            panel.locator('.json-editor > summary').click()
            panel.locator('#workflow').fill((ROOT/'fixtures/photo-workflow.json').read_text(encoding='utf-8'));panel.locator('#workflow').dispatch_event('change')
            panel.locator('#inputs').fill(json.dumps({'code':'TEST-001'}));panel.locator('#prepare').click();panel.locator('#grant').click(timeout=5000)
            expect(panel.locator('#status')).to_contain_text('دریافت شدند',timeout=10000)
            print('Optional permissions granted',flush=True)
            panel.locator('#run').click();expect(panel.locator('#status')).to_contain_text('پایان؛',timeout=20000)
            assert dest.locator('#saved').inner_text()=='TEST-001';assert dest.locator('#photo').evaluate('(e)=>e.files[0].size')==(ROOT/'fixtures/sample.png').stat().st_size
            print('PASS: cross-origin-tab image transfer with delayed DOM and exact identity',flush=True)
            panel.locator('#scan').click();expect(panel.locator('#recordTabs input')).to_have_count(2);panel.locator('#recordTabs input[data-origin="http://localhost:8765"]').check();panel.locator('#recordStart').click();expect(panel.locator('#status')).to_contain_text('ضبط فعال',timeout=10000);source.locator('#search').fill('TEST-002');source.locator('#search').press('Tab');source.locator('#submit').click();panel.locator('#recordStop').click();expect(panel.locator('#status')).to_contain_text('ضبط پایان',timeout=10000);w=json.loads(panel.locator('#workflow').input_value());assert [x['kind'] for x in w['steps']]==['fill','click'];assert 'TEST-002' not in json.dumps(w)
            click_card=panel.locator('#steps > .canvas-list > .canvas-step[data-kind="click"]');click_card.locator('.canvas-condition input').fill('#result');panel.locator('#prepare').click();expect(panel.locator('#status')).to_contain_text('ساختار معتبر',timeout=5000);w=json.loads(panel.locator('#workflow').input_value());assert w['steps'][1]['post']['selector']=='#result';assert 'TEST-002' not in json.dumps(w);print('PASS: recorder captures click and parameter only; Canvas completes the required postcondition',flush=True)
        finally:
            ctx.close()
finally: server.shutdown()
